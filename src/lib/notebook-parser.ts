import Papa from "papaparse";
import * as XLSX from "xlsx";
import { extractTextFromPdfBuffer } from "./edital-parser";

export interface ParsedQuestionItem {
  externalCode?: string;
  subjectName: string;
  topicName?: string;
  banca?: string;
  year?: number;
  statement: string;
  options?: string[];
  correctAnswer?: string;
  userAnswer?: string;
  status: "CORRECT" | "WRONG" | "UNANSWERED";
}

export interface ParsedNotebookResult {
  sourcePlatform: string;
  banca?: string;
  isResolved: boolean;
  questions: ParsedQuestionItem[];
}

function normalizeStatus(rawStatus?: string, userAnswer?: string, correctAnswer?: string): "CORRECT" | "WRONG" | "UNANSWERED" {
  if (rawStatus) {
    const s = rawStatus.toLowerCase().trim();
    if (["acertou", "acerto", "correta", "correto", "certo", "correct", "c", "1", "true", "sim"].includes(s)) {
      return "CORRECT";
    }
    if (["errou", "erro", "errada", "errado", "wrong", "e", "0", "false", "não", "nao"].includes(s)) {
      return "WRONG";
    }
  }
  if (userAnswer && correctAnswer) {
    return userAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase()
      ? "CORRECT"
      : "WRONG";
  }
  return "UNANSWERED";
}

function detectPlatformFromContent(text: string, fallbackPlatform?: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("tecconcursos") || lower.includes("tec concursos")) return "Tec Concursos";
  if (lower.includes("qconcursos") || /q\d{6,8}/i.test(text)) return "QConcursos";
  return fallbackPlatform || "Manual";
}

function parseFromStructuredRows(
  rows: Record<string, unknown>[],
  fallbackPlatform: string
): ParsedNotebookResult {
  const questions: ParsedQuestionItem[] = [];

  for (const row of rows) {
    const keys = Object.keys(row);
    const findVal = (candidates: string[]) => {
      const k = keys.find((key) =>
        candidates.some((c) => key.toLowerCase().includes(c))
      );
      return k ? String(row[k] ?? "").trim() : "";
    };

    const subjectName =
      findVal(["materia", "matéria", "disciplina", "subject"]) ||
      "Matéria Geral";
    const topicName = findVal(["assunto", "topico", "tópico", "topic"]) || undefined;
    const banca = findVal(["banca", "organizadora"]) || undefined;
    const yearRaw = findVal(["ano", "year"]);
    const year = yearRaw && /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : undefined;
    const externalCode = findVal(["codigo", "código", "id", "questao", "questão", "code"]) || undefined;
    const statement =
      findVal(["enunciado", "statement", "pergunta", "texto", "questao"]) ||
      `Questão ${externalCode || questions.length + 1} (${subjectName})`;
    const correctAnswer = findVal(["gabarito", "correta", "correct", "resposta_correta"]) || undefined;
    const userAnswer = findVal(["sua_resposta", "marcada", "resposta_usuario", "user_answer"]) || undefined;
    const rawStatus = findVal(["status", "resultado", "acerto", "acertou"]);

    const status = normalizeStatus(rawStatus, userAnswer, correctAnswer);

    questions.push({
      externalCode,
      subjectName,
      topicName,
      banca,
      year,
      statement,
      correctAnswer,
      userAnswer,
      status,
    });
  }

  const resolvedCount = questions.filter((q) => q.status !== "UNANSWERED").length;
  return {
    sourcePlatform: fallbackPlatform,
    banca: questions.find((q) => q.banca)?.banca,
    isResolved: resolvedCount > 0,
    questions,
  };
}

export function parsePlainTextNotebook(
  text: string,
  hintPlatform?: string
): ParsedNotebookResult {
  const platform = detectPlatformFromContent(text, hintPlatform);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const questions: ParsedQuestionItem[] = [];
  let currentSubject = "Conhecimentos Gerais";
  let currentBanca: string | undefined;

  // Detect patterns common in Tec Concursos / QConcursos PDFs or copied text
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Subject header hint
    const subjectMatch = line.match(
      /^(?:Matéria|Disciplina)\s*:\s*(.+)$/i
    );
    if (subjectMatch) {
      currentSubject = subjectMatch[1].trim();
      continue;
    }

    // QConcursos / Tec question line pattern: e.g. "Q1234567 - Direito Penal - Cebraspe - 2024 - Acertou"
    const codeMatch = line.match(/\b(Q\d{5,9}|#\d{4,8})\b/i);
    const statusMatch = line.match(/\b(acertou|acerto|correta|errou|erro|errada|não resolvida|nao resolvida)\b/i);
    const bancaMatch = line.match(/\b(Cebraspe|CESPE|FGV|FCC|Vunesp|IBFC|AOCP|IDECAN)\b/i);
    const yearMatch = line.match(/\b(201\d|202\d)\b/);

    if (bancaMatch) {
      currentBanca = bancaMatch[1];
    }

    if (codeMatch || /^\d+[\)\.\-]\s+/.test(line)) {
      const status = statusMatch
        ? normalizeStatus(statusMatch[1])
        : "UNANSWERED";

      // Try to extract subject from dash-separated header if present
      const parts = line.split(/\s+[-–|]\s+/);
      let detectedSubject = currentSubject;
      if (parts.length >= 2 && !parts[1].match(/^(20\d\d|Cebraspe|FGV|FCC|Vunesp)/i)) {
        detectedSubject = parts[1].slice(0, 60).trim();
      }

      const nextLine = lines[i + 1] && !lines[i + 1].match(/\b(Q\d{5,9}|#\d{4,8})\b/i)
        ? lines[i + 1]
        : "";

      questions.push({
        externalCode: codeMatch ? codeMatch[1] : `Q-${questions.length + 1}`,
        subjectName: detectedSubject,
        banca: bancaMatch ? bancaMatch[1] : currentBanca,
        year: yearMatch ? Number(yearMatch[1]) : undefined,
        statement: nextLine ? `${line} — ${nextLine}`.slice(0, 400) : line.slice(0, 400),
        status,
      });
    }
  }

  // Fallback if user pasted a simple summary or unstructured list of questions
  if (questions.length === 0 && lines.length > 0) {
    lines.slice(0, 50).forEach((line, idx) => {
      if (line.length < 6) return;
      const status = /\b(acerto|acertou|correta|ok|certo)\b/i.test(line)
        ? "CORRECT"
        : /\b(erro|errou|errada|errado)\b/i.test(line)
        ? "WRONG"
        : "UNANSWERED";
      questions.push({
        externalCode: `IMP-${idx + 1}`,
        subjectName: currentSubject,
        banca: currentBanca,
        statement: line.slice(0, 350),
        status,
      });
    });
  }

  const resolvedCount = questions.filter((q) => q.status !== "UNANSWERED").length;
  return {
    sourcePlatform: platform,
    banca: currentBanca,
    isResolved: resolvedCount > 0,
    questions,
  };
}

export async function parseQuestionNotebookFile(params: {
  fileName?: string;
  buffer?: Buffer;
  rawText?: string;
  sourcePlatform?: string;
}): Promise<ParsedNotebookResult> {
  const { fileName = "", buffer, rawText, sourcePlatform = "Tec Concursos" } = params;
  const lowerName = fileName.toLowerCase();

  if (buffer && lowerName.endsWith(".pdf")) {
    const pdfText = await extractTextFromPdfBuffer(buffer);
    return parsePlainTextNotebook(pdfText, sourcePlatform === "Manual" ? "PDF" : sourcePlatform);
  }

  if (buffer && (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls"))) {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheet = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheet]
    );
    return parseFromStructuredRows(rows, sourcePlatform);
  }

  if (buffer && lowerName.endsWith(".csv")) {
    const csvString = buffer.toString("utf-8");
    const parsed = Papa.parse<Record<string, unknown>>(csvString, {
      header: true,
      skipEmptyLines: true,
    });
    return parseFromStructuredRows(parsed.data, sourcePlatform);
  }

  if (buffer && lowerName.endsWith(".json")) {
    const jsonRaw = JSON.parse(buffer.toString("utf-8"));
    const rows = Array.isArray(jsonRaw) ? jsonRaw : jsonRaw.questions || [jsonRaw];
    return parseFromStructuredRows(rows, sourcePlatform);
  }

  const textInput = rawText || (buffer ? buffer.toString("utf-8") : "");
  // Check if pasted text is JSON
  if (textInput.trim().startsWith("[") || textInput.trim().startsWith("{")) {
    try {
      const jsonRaw = JSON.parse(textInput);
      const rows = Array.isArray(jsonRaw) ? jsonRaw : jsonRaw.questions || [jsonRaw];
      return parseFromStructuredRows(rows, sourcePlatform);
    } catch {
      // fall through to plain text parser
    }
  }

  // Check if pasted text looks like CSV
  if (textInput.includes(",") && textInput.split("\n").length >= 2 && /materia|disciplina|status|banca/i.test(textInput.split("\n")[0])) {
    const parsed = Papa.parse<Record<string, unknown>>(textInput, {
      header: true,
      skipEmptyLines: true,
    });
    if (parsed.data.length > 0) {
      return parseFromStructuredRows(parsed.data, sourcePlatform);
    }
  }

  return parsePlainTextNotebook(textInput, sourcePlatform);
}
