import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { seedCareerTemplates } from "@/lib/careers-data";

const createCycleSchema = z.object({
  careerSlug: z.string().min(1),
  title: z.string().trim().min(3).max(120).optional(),
  banca: z.string().trim().max(60).optional(),
  blockMinutesBase: z.number().int().min(30).max(180).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const cycles = await prisma.studyCycle.findMany({
    where: { userId: user.id },
    include: {
      subjects: { orderBy: { orderIndex: "asc" } },
      revisions: { orderBy: { scheduledDate: "asc" } },
      studyLogs: { orderBy: { studiedAt: "desc" }, take: 15 },
    },
    orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({ cycles });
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

    await seedCareerTemplates();
    const career = await prisma.careerTemplate.findUnique({
      where: { slug: parsed.data.careerSlug },
      include: { subjects: { orderBy: { priority: "asc" } } },
    });

    if (!career) {
      return NextResponse.json(
        { error: "Carreira não encontrada." },
        { status: 404 }
      );
    }

    // Deactivate previous active cycles so the new one becomes active
    await prisma.studyCycle.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false },
    });

    const baseMinutes = parsed.data.blockMinutesBase ?? 60;
    const bancas = JSON.parse(career.referenceBancas) as string[];

    const cycle = await prisma.studyCycle.create({
      data: {
        userId: user.id,
        title: parsed.data.title || `Ciclo Base — ${career.name}`,
        careerSlug: career.slug,
        mode: "PRE_EDITAL",
        targetCargo: career.name,
        banca: parsed.data.banca || bancas[0] || "Cebraspe",
        isActive: true,
        currentStepIndex: 0,
        subjects: {
          create: career.subjects.map((s, idx) => {
            const topicList = (JSON.parse(s.topics) as string[]).map((t) => ({
              title: t,
              studied: false,
            }));
            const blockMinutes = Math.round(
              baseMinutes * (s.weight >= 2.5 ? 1.5 : s.weight >= 2.0 ? 1.25 : 1)
            );
            return {
              name: s.name,
              weight: s.weight,
              blockMinutes,
              orderIndex: idx,
              topics: JSON.stringify(topicList),
              isFromEdital: false,
              priorityScore: s.weight,
            };
          }),
        },
      },
      include: {
        subjects: { orderBy: { orderIndex: "asc" } },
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
