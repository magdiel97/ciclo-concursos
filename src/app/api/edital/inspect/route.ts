import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  detectBancaFromText,
  extractCargosFromEdital,
  extractTextFromPdfBuffer,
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

    let rawText = pastedText;
    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      rawText = file.name.toLowerCase().endsWith(".pdf")
        ? await extractTextFromPdfBuffer(buffer)
        : buffer.toString("utf-8");
    }

    if (!rawText || rawText.trim().length < 20) {
      return NextResponse.json(
        { error: "Envie um edital válido para leitura dos cargos." },
        { status: 400 }
      );
    }

    const bancaDetected = detectBancaFromText(rawText);
    const detectedCargos = extractCargosFromEdital(rawText);

    return NextResponse.json({
      bancaDetected,
      detectedCargos,
    });
  } catch (err) {
    console.error("Edital inspect error:", err);
    return NextResponse.json(
      { error: "Erro ao inspecionar cargos do edital." },
      { status: 500 }
    );
  }
}
