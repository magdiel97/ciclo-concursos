import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const advanceSchema = z.object({
  subjectId: z.string().min(1),
  minutesStudied: z.number().int().min(5).max(480),
  questionsDone: z.number().int().min(0).max(500).default(0),
  questionsRight: z.number().int().min(0).max(500).default(0),
  notes: z.string().max(500).optional(),
  markTopicIndex: z.number().int().min(0).optional(),
  activateOnly: z.boolean().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const cycle = await prisma.studyCycle.findFirst({
    where: { id, userId: user.id },
    include: { subjects: { orderBy: { orderIndex: "asc" } } },
  });

  if (!cycle) {
    return NextResponse.json(
      { error: "Ciclo não encontrado." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();

    if (body?.activateOnly) {
      await prisma.studyCycle.updateMany({
        where: { userId: user.id, isActive: true },
        data: { isActive: false },
      });
      const updated = await prisma.studyCycle.update({
        where: { id: cycle.id },
        data: { isActive: true },
        include: {
          subjects: { orderBy: { orderIndex: "asc" } },
          revisions: { orderBy: { scheduledDate: "asc" } },
          studyLogs: { orderBy: { studiedAt: "desc" }, take: 15 },
        },
      });
      return NextResponse.json({ cycle: updated });
    }

    const parsed = advanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para registro de estudo." },
        { status: 400 }
      );
    }

    const {
      subjectId,
      minutesStudied,
      questionsDone,
      questionsRight,
      notes,
      markTopicIndex,
    } = parsed.data;

    const subject = cycle.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return NextResponse.json(
        { error: "Matéria não pertence a este ciclo." },
        { status: 404 }
      );
    }

    const safeRight = Math.min(questionsRight, questionsDone);

    // Update topic studied flag if requested
    let topicsArray = JSON.parse(subject.topics) as {
      title: string;
      studied: boolean;
    }[];
    if (
      typeof markTopicIndex === "number" &&
      topicsArray[markTopicIndex] !== undefined
    ) {
      topicsArray[markTopicIndex] = {
        ...topicsArray[markTopicIndex],
        studied: true,
      };
    }

    const newTotalQ = subject.questionsTotal + questionsDone;
    const newCorrectQ = subject.questionsCorrect + safeRight;
    const accuracy = newTotalQ > 0 ? newCorrectQ / newTotalQ : 1;
    const newPriority = Number(
      (subject.weight * (accuracy < 0.7 ? 1.4 : 1.0)).toFixed(2)
    );

    await prisma.cycleSubject.update({
      where: { id: subject.id },
      data: {
        completedBlocks: subject.completedBlocks + 1,
        questionsTotal: newTotalQ,
        questionsCorrect: newCorrectQ,
        topics: JSON.stringify(topicsArray),
        priorityScore: newPriority,
      },
    });

    await prisma.studyLog.create({
      data: {
        userId: user.id,
        cycleId: cycle.id,
        subjectId: subject.id,
        subjectName: subject.name,
        minutesStudied,
        questionsDone,
        questionsRight: safeRight,
        notes: notes ?? null,
      },
    });

    const nextIndex =
      cycle.subjects.length > 0
        ? (cycle.currentStepIndex + 1) % cycle.subjects.length
        : 0;

    const updatedCycle = await prisma.studyCycle.update({
      where: { id: cycle.id },
      data: {
        currentStepIndex: nextIndex,
        totalHoursStudied: Number(
          (cycle.totalHoursStudied + minutesStudied / 60).toFixed(2)
        ),
      },
      include: {
        subjects: { orderBy: { orderIndex: "asc" } },
        revisions: { orderBy: { scheduledDate: "asc" } },
        studyLogs: { orderBy: { studiedAt: "desc" }, take: 15 },
      },
    });

    return NextResponse.json({ cycle: updatedCycle });
  } catch (err) {
    console.error("Advance cycle error:", err);
    return NextResponse.json(
      { error: "Erro ao registrar bloco de estudo." },
      { status: 500 }
    );
  }
}
