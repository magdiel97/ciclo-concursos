import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const completeRevisionSchema = z.object({
  answers: z.record(z.string(), z.string()),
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
  const revision = await prisma.revisionSchedule.findUnique({
    where: { id },
    include: { cycle: true },
  });

  if (!revision || revision.cycle.userId !== user.id) {
    return NextResponse.json(
      { error: "Sessão de revisão não encontrada." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = completeRevisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Respostas inválidas." }, { status: 400 });
    }

    const questions = JSON.parse(revision.questionsPayload) as {
      id: string;
      correctAnswer: string;
    }[];

    let correct = 0;
    for (const q of questions) {
      if (parsed.data.answers[q.id] === q.correctAnswer) {
        correct += 1;
      }
    }

    const scorePercent =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) : 100;

    const updated = await prisma.revisionSchedule.update({
      where: { id: revision.id },
      data: {
        status: "COMPLETED",
        scorePercent,
        completedAt: new Date(),
      },
    });

    // Also update matching subject stats in the cycle
    const matchingSubject = await prisma.cycleSubject.findFirst({
      where: {
        cycleId: revision.cycleId,
        name: revision.subjectName,
      },
    });

    if (matchingSubject && questions.length > 0) {
      await prisma.cycleSubject.update({
        where: { id: matchingSubject.id },
        data: {
          questionsTotal: matchingSubject.questionsTotal + questions.length,
          questionsCorrect: matchingSubject.questionsCorrect + correct,
        },
      });
    }

    return NextResponse.json({
      revision: updated,
      correct,
      total: questions.length,
      scorePercent,
    });
  } catch (err) {
    console.error("Complete revision error:", err);
    return NextResponse.json(
      { error: "Erro ao concluir revisão." },
      { status: 500 }
    );
  }
}
