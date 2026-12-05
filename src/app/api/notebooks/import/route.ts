import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, logSecurityEvent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseQuestionNotebookFile } from "@/lib/notebook-parser";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const notebooks = await prisma.questionNotebook.findMany({
    where: { userId: user.id },
    include: {
      questions: { take: 50 },
    },
    orderBy: { importedAt: "desc" },
  });

  return NextResponse.json({ notebooks });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawText = (formData.get("rawText") as string | null) || "";
    const title =
      (formData.get("title") as string | null)?.trim() ||
      "Caderno Importado";
    const sourcePlatform =
      (formData.get("sourcePlatform") as string | null)?.trim() ||
      "Tec Concursos";

    let buffer: Buffer | undefined;
    let fileName = "";

    if (file && file.size > 0) {
      if (file.size > 15 * 1024 * 1024) {
        return NextResponse.json(
          { error: "O arquivo do caderno deve ter no máximo 15 MB." },
          { status: 400 }
        );
      }
      fileName = file.name;
      buffer = Buffer.from(await file.arrayBuffer());
    }

    if (!buffer && (!rawText || rawText.trim().length < 5)) {
      return NextResponse.json(
        {
          error:
            "Envie um arquivo (PDF, CSV, Excel, JSON) ou cole o conteúdo do caderno.",
        },
        { status: 400 }
      );
    }

    const parsed = await parseQuestionNotebookFile({
      fileName,
      buffer,
      rawText,
      sourcePlatform,
    });

    if (parsed.questions.length === 0) {
      return NextResponse.json(
        {
          error:
            "Não foi possível identificar questões no arquivo ou texto enviado.",
        },
        { status: 400 }
      );
    }

    const correctCount = parsed.questions.filter(
      (q) => q.status === "CORRECT"
    ).length;
    const wrongCount = parsed.questions.filter(
      (q) => q.status === "WRONG"
    ).length;
    const unansweredCount = parsed.questions.filter(
      (q) => q.status === "UNANSWERED"
    ).length;

    const notebook = await prisma.questionNotebook.create({
      data: {
        userId: user.id,
        title,
        sourcePlatform: parsed.sourcePlatform,
        banca: parsed.banca ?? null,
        isResolved: parsed.isResolved,
        totalQuestions: parsed.questions.length,
        correctCount,
        wrongCount,
        unansweredCount,
        questions: {
          create: parsed.questions.map((q) => ({
            externalCode: q.externalCode ?? null,
            subjectName: q.subjectName,
            topicName: q.topicName ?? null,
            banca: q.banca ?? null,
            year: q.year ?? null,
            statement: q.statement,
            optionsJson: q.options ? JSON.stringify(q.options) : null,
            correctAnswer: q.correctAnswer ?? null,
            userAnswer: q.userAnswer ?? null,
            status: q.status,
          })),
        },
      },
      include: { questions: { take: 50 } },
    });

    // Sync performance with user's active StudyCycle
    const activeCycle = await prisma.studyCycle.findFirst({
      where: { userId: user.id, isActive: true },
      include: { subjects: true },
    });

    const recommendations: string[] = [];

    if (activeCycle) {
      // Group imported questions by normalized subject
      const bySubject = new Map<
        string,
        { total: number; correct: number; wrong: number }
      >();

      for (const q of parsed.questions) {
        if (q.status === "UNANSWERED") continue;
        const key = q.subjectName.toLowerCase();
        const curr = bySubject.get(key) || { total: 0, correct: 0, wrong: 0 };
        curr.total += 1;
        if (q.status === "CORRECT") curr.correct += 1;
        if (q.status === "WRONG") curr.wrong += 1;
        bySubject.set(key, curr);
      }

      for (const subj of activeCycle.subjects) {
        const subjLower = subj.name.toLowerCase();
        let matchedStats = bySubject.get(subjLower);
        if (!matchedStats) {
          for (const [key, val] of bySubject.entries()) {
            if (subjLower.includes(key) || key.includes(subjLower.split(" ")[0])) {
              matchedStats = val;
              break;
            }
          }
        }

        if (matchedStats && matchedStats.total > 0) {
          const updatedTotal = subj.questionsTotal + matchedStats.total;
          const updatedCorrect = subj.questionsCorrect + matchedStats.correct;
          const accuracy = updatedCorrect / updatedTotal;
          const boostedPriority = Number(
            (subj.weight * (accuracy < 0.65 ? 1.6 : accuracy < 0.8 ? 1.25 : 1.0)).toFixed(2)
          );

          await prisma.cycleSubject.update({
            where: { id: subj.id },
            data: {
              questionsTotal: updatedTotal,
              questionsCorrect: updatedCorrect,
              priorityScore: boostedPriority,
            },
          });

          const pct = Math.round(accuracy * 100);
          if (pct < 70) {
            recommendations.push(
              `Reforçar "${subj.name}" (${pct}% de acerto): prioridade elevada automaticamente no ciclo.`
            );
          } else {
            recommendations.push(
              `Manter ritmo em "${subj.name}" (${pct}% de acerto): avançar para revisão espaçada.`
            );
          }
        }
      }
    }

    if (unansweredCount > 0) {
      recommendations.push(
        `Você possui ${unansweredCount} questões não resolvidas neste caderno — inclua-as no próximo bloco de revisão.`
      );
    }

    await logSecurityEvent({
      userId: user.id,
      event: "NOTEBOOK_IMPORT",
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "unknown",
      details: `Caderno "${title}" (${parsed.sourcePlatform}) importado: ${parsed.questions.length} questões`,
    });

    return NextResponse.json(
      { notebook, recommendations },
      { status: 201 }
    );
  } catch (err) {
    console.error("Notebook import error:", err);
    return NextResponse.json(
      { error: "Erro ao importar caderno de questões." },
      { status: 500 }
    );
  }
}
