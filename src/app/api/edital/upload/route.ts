import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, logSecurityEvent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  extractTextFromPdfBuffer,
  generatePostEditalRevisions,
  parseEditalText,
} from "@/lib/edital-parser";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const pastedText = (formData.get("editalText") as string | null) || "";
    const targetCargo = (formData.get("targetCargo") as string | null) || "";
    const customTitle = (formData.get("title") as string | null) || "";
    const customBanca = (formData.get("banca") as string | null) || "";
    const examDateRaw = (formData.get("examDate") as string | null) || "";

    let rawText = pastedText;
    let fileName = "Texto Programático";

    if (file && file.size > 0) {
      if (file.size > 15 * 1024 * 1024) {
        return NextResponse.json(
          { error: "O arquivo do edital deve ter no máximo 15 MB." },
          { status: 400 }
        );
      }
      fileName = file.name;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (file.name.toLowerCase().endsWith(".pdf")) {
        rawText = await extractTextFromPdfBuffer(buffer);
      } else {
        rawText = buffer.toString("utf-8");
      }
    }

    if (!rawText || rawText.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            "Envie um arquivo PDF/TXT do edital ou cole o conteúdo programático do cargo.",
        },
        { status: 400 }
      );
    }

    const parsedEdital = parseEditalText(rawText, targetCargo);
    const banca = customBanca.trim() || parsedEdital.bancaDetected;
    const examDate = examDateRaw ? new Date(examDateRaw) : null;

    const revisions = generatePostEditalRevisions(
      parsedEdital.subjects,
      banca,
      examDate
    );

    await prisma.studyCycle.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false },
    });

    const cycle = await prisma.studyCycle.create({
      data: {
        userId: user.id,
        title:
          customTitle.trim() ||
          `Pós-Edital: ${targetCargo.trim() || "Cargo do Edital"} (${banca})`,
        mode: "POST_EDITAL",
        targetCargo: targetCargo.trim() || "Cargo Específico",
        banca,
        examDate,
        editalFileName: fileName,
        editalRawExcerpt: parsedEdital.excerpt,
        isActive: true,
        currentStepIndex: 0,
        subjects: {
          create: parsedEdital.subjects.map((s, idx) => ({
            name: s.name,
            weight: s.weight,
            blockMinutes: s.blockMinutes,
            orderIndex: idx,
            topics: JSON.stringify(
              s.topics.map((t) => ({ title: t, studied: false }))
            ),
            isFromEdital: true,
            priorityScore: s.weight,
          })),
        },
        revisions: {
          create: revisions.map((r) => ({
            subjectName: r.subjectName,
            topicName: r.topicName,
            scheduledDate: r.scheduledDate,
            revisionType: r.revisionType,
            bancaProfile: r.bancaProfile,
            questionsPayload: JSON.stringify(r.questionsPayload),
            status: "PENDING",
          })),
        },
      },
      include: {
        subjects: { orderBy: { orderIndex: "asc" } },
        revisions: { orderBy: { scheduledDate: "asc" } },
        studyLogs: true,
      },
    });

    await logSecurityEvent({
      userId: user.id,
      event: "EDITAL_UPLOAD",
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "unknown",
      details: `Edital pós-edital processado: ${fileName} (${cycle.subjects.length} matérias, ${cycle.revisions.length} revisões)`,
    });

    return NextResponse.json({ cycle }, { status: 201 });
  } catch (err) {
    console.error("Edital upload error:", err);
    return NextResponse.json(
      { error: "Erro ao processar o edital enviado." },
      { status: 500 }
    );
  }
}
