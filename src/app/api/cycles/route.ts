import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  mergeCareersSubjects,
  seedCareerTemplates,
} from "@/lib/careers-data";

const createCycleSchema = z.object({
  careerSlug: z.string().optional(),
  careerSlugs: z.array(z.string()).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  banca: z.string().trim().max(60).optional(),
  blockMinutesBase: z.number().int().min(30).max(180).optional(),
  proficiencies: z.record(z.string(), z.number().int().min(1).max(5)).optional(),
  customPriorities: z
    .record(z.string(), z.number().int().min(-1).max(1))
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  await seedCareerTemplates();

  const [cycles, allCareers] = await Promise.all([
    prisma.studyCycle.findMany({
      where: { userId: user.id },
      include: {
        subjects: { orderBy: [{ priorityScore: "desc" }, { orderIndex: "asc" }] },
        revisions: { orderBy: { scheduledDate: "asc" } },
        studyLogs: { orderBy: { studiedAt: "desc" }, take: 20 },
      },
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.careerTemplate.findMany({
      include: { subjects: true },
    }),
  ]);

  // Calculate career adherence based on user's studied subjects & accuracy
  const activeCycle = cycles.find((c) => c.isActive) || cycles[0];
  let careerAdherence: {
    slug: string;
    name: string;
    adherencePercent: number;
    matchedSubjects: number;
    totalSubjects: number;
  }[] = [];

  if (activeCycle && activeCycle.subjects.length > 0) {
    const userSubjectMap = new Map<
      string,
      { blocks: number; accuracy: number; proficiency: number }
    >();
    for (const s of activeCycle.subjects) {
      const acc =
        s.questionsTotal > 0 ? s.questionsCorrect / s.questionsTotal : 0.5;
      userSubjectMap.set(s.name.toLowerCase(), {
        blocks: s.completedBlocks,
        accuracy: acc,
        proficiency: s.proficiencyLevel,
      });
    }

    careerAdherence = allCareers
      .map((career) => {
        let scoreSum = 0;
        let maxScore = 0;
        let matched = 0;

        for (const cs of career.subjects) {
          maxScore += cs.weight;
          const cLower = cs.name.toLowerCase();
          const firstWord = cLower.split(" ")[0];
          for (const [uKey, uVal] of userSubjectMap.entries()) {
            if (uKey.includes(firstWord) || cLower.includes(uKey.split(" ")[0])) {
              matched += 1;
              const readiness =
                uVal.accuracy * 0.6 + (uVal.proficiency / 5) * 0.4;
              scoreSum += cs.weight * readiness;
              break;
            }
          }
        }

        const adherencePercent =
          maxScore > 0 ? Math.min(100, Math.round((scoreSum / maxScore) * 100)) : 0;

        return {
          slug: career.slug,
          name: career.name,
          adherencePercent,
          matchedSubjects: matched,
          totalSubjects: career.subjects.length,
        };
      })
      .sort((a, b) => b.adherencePercent - a.adherencePercent)
      .slice(0, 5);
  }

  return NextResponse.json({ cycles, careerAdherence });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createCycleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para criação do ciclo." },
        { status: 400 }
      );
    }

    const slugs =
      parsed.data.careerSlugs && parsed.data.careerSlugs.length > 0
        ? parsed.data.careerSlugs
        : parsed.data.careerSlug
        ? [parsed.data.careerSlug]
        : [];

    if (slugs.length === 0) {
      return NextResponse.json(
        { error: "Selecione pelo menos uma carreira." },
        { status: 400 }
      );
    }

    await seedCareerTemplates();
    const selectedCareers = await prisma.careerTemplate.findMany({
      where: { slug: { in: slugs } },
      include: { subjects: { orderBy: { priority: "asc" } } },
    });

    if (selectedCareers.length === 0) {
      return NextResponse.json(
        { error: "Nenhuma carreira válida encontrada." },
        { status: 404 }
      );
    }

    await prisma.studyCycle.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false },
    });

    const baseMinutes = parsed.data.blockMinutesBase ?? 60;
    const mergedSubjects = mergeCareersSubjects(selectedCareers);
    const firstBancas = JSON.parse(selectedCareers[0].referenceBancas) as string[];

    const defaultTitle =
      selectedCareers.length > 1
        ? `Ciclo Unificado — ${selectedCareers.map((c) => c.name.split(" (")[0]).join(" + ")}`
        : `Ciclo Base — ${selectedCareers[0].name}`;

    const proficiencies = parsed.data.proficiencies ?? {};
    const customPriorities = parsed.data.customPriorities ?? {};

    const cycle = await prisma.studyCycle.create({
      data: {
        userId: user.id,
        title: parsed.data.title || defaultTitle.slice(0, 120),
        careerSlug: selectedCareers[0].slug,
        careerSlugs: JSON.stringify(selectedCareers.map((c) => c.slug)),
        mode: "PRE_EDITAL",
        targetCargo: selectedCareers.map((c) => c.name).join(" / "),
        banca: parsed.data.banca || firstBancas[0] || "Cebraspe",
        isActive: true,
        currentStepIndex: 0,
        subjects: {
          create: mergedSubjects.map((s, idx) => {
            const prof = proficiencies[s.name] ?? 3; // 1 = low, 5 = high
            const cust = customPriorities[s.name] ?? 0; // -1, 0, 1
            // Lower proficiency increases priority; customPriority boosts/reduces
            const profFactor = 1 + (3 - prof) * 0.15;
            const custFactor = cust === 1 ? 1.35 : cust === -1 ? 0.7 : 1.0;
            const priorityScore = Number(
              (s.weight * profFactor * custFactor).toFixed(2)
            );
            const blockMinutes = Math.round(
              baseMinutes * (s.weight >= 2.5 ? 1.5 : s.weight >= 2.0 ? 1.25 : 1)
            );

            return {
              name: s.name,
              weight: s.weight,
              blockMinutes,
              orderIndex: idx,
              topics: JSON.stringify(
                s.topics.map((t) => ({ title: t, studied: false }))
              ),
              isFromEdital: false,
              proficiencyLevel: prof,
              customPriority: cust,
              priorityScore,
            };
          }),
        },
      },
      include: {
        subjects: { orderBy: [{ priorityScore: "desc" }, { orderIndex: "asc" }] },
        revisions: true,
        studyLogs: true,
      },
    });

    return NextResponse.json({ cycle }, { status: 201 });
  } catch (err) {
    console.error("Create cycle error:", err);
    return NextResponse.json(
      { error: "Erro interno ao criar ciclo." },
      { status: 500 }
    );
  }
}
