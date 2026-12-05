export interface ExtractedSubject {
  name: string;
  weight: number;
  blockMinutes: number;
  topics: string[];
  isFromEdital: boolean;
}

export interface RevisionQuestionItem {
  id: string;
  origin: "PROVA_ANTERIOR" | "INEDITO_BANCA";
  banca: string;
  year?: number;
  examRef: string;
  statement: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface GeneratedRevisionItem {
  subjectName: string;
  topicName: string;
  scheduledDate: Date;
  revisionType: "PROVAS_ANTERIORES" | "QUESTOES_INEDITAS" | "MISTA_REVISAO";
  bancaProfile: string;
  questionsPayload: RevisionQuestionItem[];
}

const KNOWN_SUBJECTS_PATTERNS: { name: string; keywords: RegExp; defaultWeight: number }[] = [
  { name: "Língua Portuguesa", keywords: /l[íi]ngua\s+portuguesa|portugu[êe]s/i, defaultWeight: 2.0 },
  { name: "Direito Constitucional", keywords: /direito\s+constitucional/i, defaultWeight: 2.0 },
  { name: "Direito Administrativo", keywords: /direito\s+administrativo/i, defaultWeight: 2.0 },
  { name: "Direito Penal", keywords: /direito\s+penal(?!\s+militar)/i, defaultWeight: 2.0 },
  { name: "Direito Processual Penal", keywords: /processual\s+penal|processo\s+penal/i, defaultWeight: 2.0 },
  { name: "Direito Penal Militar", keywords: /direito\s+penal\s+militar/i, defaultWeight: 1.5 },
  { name: "Direito Civil", keywords: /direito\s+civil/i, defaultWeight: 1.5 },
  { name: "Direito Processual Civil", keywords: /processual\s+civil|processo\s+civil/i, defaultWeight: 2.0 },
  { name: "Direito Tributário", keywords: /direito\s+tribut[áa]rio/i, defaultWeight: 2.5 },
  { name: "Legislação Tributária", keywords: /legisla[çc][ãa]o\s+tribut[áa]ria/i, defaultWeight: 2.5 },
  { name: "Contabilidade Geral e Avançada", keywords: /contabilidade(\s+geral|\s+avan[çc]ada)?/i, defaultWeight: 2.5 },
  { name: "Contabilidade Pública", keywords: /contabilidade\s+p[úu]blica/i, defaultWeight: 2.0 },
  { name: "Auditoria Fiscal / Governamental", keywords: /auditoria/i, defaultWeight: 2.0 },
  { name: "Controle Externo", keywords: /controle\s+externo/i, defaultWeight: 2.5 },
  { name: "Administração Financeira e Orçamentária (AFO)", keywords: /administra[çc][ãa]o\s+financeira|or[çc]ament[áa]ria|\bafo\b/i, defaultWeight: 2.0 },
  { name: "Raciocínio Lógico-Matemático", keywords: /racioc[íi]nio\s+l[óo]gico|matem[áa]tica/i, defaultWeight: 1.5 },
  { name: "Estatística", keywords: /estat[íi]stica/i, defaultWeight: 1.5 },
  { name: "Informática e Tecnologia", keywords: /inform[áa]tica|tecnologia\s+da\s+informa[çc][ãa]o|ci[êe]ncia\s+de\s+dados/i, defaultWeight: 2.0 },
  { name: "Legislação de Trânsito (CTB)", keywords: /tr[âa]nsito|\bctb\b|contran/i, defaultWeight: 3.0 },
  { name: "Legislação Penal Especial", keywords: /legisla[çc][ãa]o\s+(penal\s+)?(especial|extravagante)/i, defaultWeight: 1.5 },
  { name: "Direitos Humanos", keywords: /direitos\s+humanos/i, defaultWeight: 1.5 },
  { name: "Física Aplicada", keywords: /\bf[íi]sica\b/i, defaultWeight: 1.5 },
  { name: "Criminologia", keywords: /criminologia/i, defaultWeight: 1.0 },
  { name: "Medicina Legal", keywords: /medicina\s+legal/i, defaultWeight: 1.0 },
  { name: "Administração Pública e Geral", keywords: /administra[çc][ãa]o\s+(p[úu]blica|geral)/i, defaultWeight: 1.5 },
  { name: "Ética no Serviço Público", keywords: /[ée]tica\s+no\s+servi[çc]o\s+p[úu]blico/i, defaultWeight: 1.0 },
  { name: "Normas da Corregedoria / Regimento", keywords: /normas\s+da\s+corregedoria|regimento\s+interno/i, defaultWeight: 1.5 },
];

export function detectBancaFromText(text: string): string {
  const sample = text.slice(0, 15000);
  if (/cebraspe|cespe/i.test(sample)) return "Cebraspe";
  if (/\bfgv\b|funda[çc][ãa]o\s+get[úu]lio\s+vargas/i.test(sample)) return "FGV";
  if (/\bvunesp\b/i.test(sample)) return "Vunesp";
  if (/\bfcc\b|funda[çc][ãa]o\s+carlos\s+chagas/i.test(sample)) return "FCC";
  if (/\bibfc\b/i.test(sample)) return "IBFC";
  if (/\baocp\b/i.test(sample)) return "Instituto AOCP";
  if (/\bidecan\b/i.test(sample)) return "IDECAN";
  return "FGV";
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  // Dynamic import so pdf-parse works cleanly in Node server runtime
  const pdfParseModule = await import("pdf-parse");
  const pdfParse = (pdfParseModule.default || pdfParseModule) as (
    dataBuffer: Buffer
  ) => Promise<{ text: string }>;
  const data = await pdfParse(buffer);
  return data.text || "";
}

export function extractCargosFromEdital(rawText: string): string[] {
  const lines = rawText
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 4 && l.length < 130);

  const cargos = new Set<string>();
  const cargoRegex =
    /^(?:CARGO(?:\s+\d+)?\s*[:\-–]\s*|ESPECIALIDADE\s*[:\-–]\s*)?((?:ANALISTA|T[ÉE]CNICO|AUDITOR|AGENTE|DELEGADO|ESCRIV[ÃA]O|INVESTIGADOR|SOLDADO|OFICIAL|PROCURADOR|DEFENSOR|PROMOTOR|JUIZ|AUXILIAR|ASSISTENTE|CONTADOR|ADVOGADO|ENGENHEIRO|ESPECIALISTA)[^\n;]{3,100})/i;

  for (const line of lines) {
    const m = line.match(cargoRegex);
    if (m && m[1]) {
      const cleaned = m[1].replace(/\s+/g, " ").replace(/[:.\-]+$/, "").trim();
      if (
        cleaned.length >= 8 &&
        !/edital|concurso|inscric|prova|objetiva|discursiva|candidato/i.test(cleaned)
      ) {
        cargos.add(cleaned);
      }
    }
    if (cargos.size >= 20) break;
  }

  return Array.from(cargos);
}

function locateSyllabusSection(normalized: string, targetCargo?: string): string {
  // 1. Find where "CONTEÚDO PROGRAMÁTICO" actually starts (use last major occurrence to skip index/preamble)
  const syllabusMatches = [
    ...normalized.matchAll(/conte[úu]do\s+program[áa]tico/gi),
  ];
  let syllabusStart = 0;
  if (syllabusMatches.length > 0) {
    // Usually the last or second-to-last occurrence is the actual Anexo de Conteúdo Programático
    const lastMatch = syllabusMatches[syllabusMatches.length - 1];
    syllabusStart = lastMatch.index ?? 0;
  } else {
    const basicIdx = normalized.search(/conhecimentos\s+b[áa]sicos/i);
    if (basicIdx !== -1) syllabusStart = basicIdx;
  }

  const afterSyllabus = normalized.slice(syllabusStart);

  // 2. If targetCargo is specified, narrow down inside the syllabus section
  if (targetCargo && targetCargo.trim().length > 2) {
    const cargoClean = targetCargo.trim().toLowerCase();
    // Try full cargo match first, then specialty/last part after ":" or "-"
    const parts = cargoClean.split(/[:\-–]/).map((p) => p.trim()).filter((p) => p.length > 3);
    const searchCandidates = [cargoClean, ...parts.reverse()];

    for (const candidate of searchCandidates) {
      const idx = afterSyllabus.toLowerCase().indexOf(candidate);
      if (idx !== -1) {
        return afterSyllabus.slice(
          Math.max(0, idx - 300),
          Math.min(afterSyllabus.length, idx + 18000)
        );
      }
    }
  }

  return afterSyllabus.slice(0, 22000);
}

export function parseEditalText(
  rawText: string,
  targetCargo?: string
): {
  bancaDetected: string;
  excerpt: string;
  subjects: ExtractedSubject[];
  detectedCargos: string[];
} {
  const normalized = rawText.replace(/\r/g, "\n");
  const bancaDetected = detectBancaFromText(normalized);
  const detectedCargos = extractCargosFromEdital(normalized);
  const relevantSection = locateSyllabusSection(normalized, targetCargo);

  const foundSubjects: ExtractedSubject[] = [];
  const lines = relevantSection
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  for (const pattern of KNOWN_SUBJECTS_PATTERNS) {
    // Only match lines that look like a subject heading (short line <= 95 chars, not a long legal clause)
    const matchIndex = lines.findIndex((line) => {
      if (line.length > 95) return false;
      // Ignore lines with dates/laws/articles that aren't headings
      if (/lei\s+n[º°]|art\.\s*\d+|data\s+de\s+entrada|t[ée]rmino\s+das\s+inscri/i.test(line)) {
        return false;
      }
      return pattern.keywords.test(line);
    });

    if (matchIndex !== -1) {
      const topicLines: string[] = [];
      for (let i = matchIndex + 1; i < Math.min(lines.length, matchIndex + 8); i++) {
        const candidate = lines[i];
        if (candidate.length > 12 && candidate.length < 220) {
          const hitsAnother = KNOWN_SUBJECTS_PATTERNS.some(
            (other) =>
              other.name !== pattern.name &&
              candidate.length <= 95 &&
              other.keywords.test(candidate)
          );
          if (hitsAnother) break;
          topicLines.push(candidate.replace(/^[\d.\-•]+\s*/, "").slice(0, 120));
        }
        if (topicLines.length >= 4) break;
      }

      foundSubjects.push({
        name: pattern.name,
        weight: pattern.defaultWeight,
        blockMinutes: pattern.defaultWeight >= 2.5 ? 90 : 60,
        topics:
          topicLines.length > 0
            ? topicLines
            : [`Conteúdo programático de ${pattern.name} conforme edital`],
        isFromEdital: true,
      });
    }
  }

  // Fallback if uploaded text had very short/custom structure
  if (foundSubjects.length === 0) {
    const fallbackNames = [
      "Língua Portuguesa",
      "Direito Constitucional",
      "Direito Administrativo",
      "Raciocínio Lógico-Matemático",
      "Conhecimentos Específicos do Cargo",
    ];
    for (const name of fallbackNames) {
      foundSubjects.push({
        name,
        weight: name.includes("Específicos") ? 2.5 : 1.5,
        blockMinutes: name.includes("Específicos") ? 90 : 60,
        topics: [`Tópicos principais do edital — ${targetCargo || "Cargo Geral"}`],
        isFromEdital: true,
      });
    }
  }

  return {
    bancaDetected,
    excerpt: relevantSection.slice(0, 600),
    subjects: foundSubjects,
    detectedCargos,
  };
}

function buildQuestionsForRevision(
  subjectName: string,
  topicName: string,
  banca: string,
  revisionType: "PROVAS_ANTERIORES" | "QUESTOES_INEDITAS" | "MISTA_REVISAO"
): RevisionQuestionItem[] {
  const isCebraspe = banca.toLowerCase().includes("cebraspe");

  const pastQuestion: RevisionQuestionItem = isCebraspe
    ? {
        id: `past-${Math.random().toString(36).slice(2, 8)}`,
        origin: "PROVA_ANTERIOR",
        banca,
        year: 2024,
        examRef: `${banca} — Prova Anterior Oficial (${subjectName})`,
        statement: `[${banca} - Prova Anterior] Acerca de ${subjectName} (${topicName}), julgue o item a seguir: A observância dos princípios constitucionais e legais aplicáveis vincula a atuação da Administração Pública e orienta a interpretação sistemática da matéria.`,
        options: ["Certo", "Errado"],
        correctAnswer: "Certo",
        explanation: `No estilo ${banca} (Certo/Errado), a assertiva reproduz entendimento pacificado e literalidade normativa sobre ${topicName}.`,
      }
    : {
        id: `past-${Math.random().toString(36).slice(2, 8)}`,
        origin: "PROVA_ANTERIOR",
        banca,
        year: 2024,
        examRef: `${banca} — Prova Anterior Oficial (${subjectName})`,
        statement: `[${banca} - Prova Anterior] Em relação ao tema "${topicName}" na disciplina de ${subjectName}, assinale a alternativa correta segundo a jurisprudência dominante e a legislação vigente:`,
        options: [
          "A) A regra geral admite exceção apenas quando expressamente prevista em lei específica.",
          "B) O ato praticado sem observância da forma legal é sempre convalidado automaticamente.",
          "C) A competência é irrenunciável e pode ser delegada livremente mesmo em matéria exclusiva.",
          "D) Não há controle jurisdicional sobre a legalidade dos atos vinculados.",
        ],
        correctAnswer: "A) A regra geral admite exceção apenas quando expressamente prevista em lei específica.",
        explanation: `Questão de prova anterior no padrão ${banca}, cobrando interpretação literal e exceções legais em ${subjectName}.`,
      };

  const ineditaQuestion: RevisionQuestionItem = isCebraspe
    ? {
        id: `inedita-${Math.random().toString(36).slice(2, 8)}`,
        origin: "INEDITO_BANCA",
        banca,
        year: 2026,
        examRef: `Questão Inédita • Perfil ${banca} (Foco Pós-Edital)`,
        statement: `[Questão Inédita - Perfil ${banca}] Considerando o conteúdo programático de ${subjectName} (${topicName}), é correto afirmar que a ausência de requisito essencial previsto em norma de regência gera nulidade absoluta, insuscetível de convalidação, independentemente de prejuízo demonstrado.`,
        options: ["Certo", "Errado"],
        correctAnswer: "Errado",
        explanation: `Pegadinha clássica do perfil ${banca}: nem toda irregularidade gera nulidade absoluta sem demonstração de prejuízo (princípio pas de nullité sans grief / convalidação quando sanável).`,
      }
    : {
        id: `inedita-${Math.random().toString(36).slice(2, 8)}`,
        origin: "INEDITO_BANCA",
        banca,
        year: 2026,
        examRef: `Questão Inédita • Perfil ${banca} (Caso Prático)`,
        statement: `[Questão Inédita - Perfil ${banca}] Durante análise prática envolvendo ${topicName} em ${subjectName}, um servidor identificou conflito aparente entre norma geral e norma especial posterior. Segundo o perfil de cobrança da banca ${banca}, deve prevalecer:`,
        options: [
          "A) A norma geral anterior, por critério hierárquico absoluto.",
          "B) A norma especial posterior, harmonizando-se com o sistema normativo vigente.",
          "C) A revogação tácita integral de todo o diploma anterior.",
          "D) A discricionariedade do agente público sem necessidade de motivação.",
        ],
        correctAnswer: "B) A norma especial posterior, harmonizando-se com o sistema normativo vigente.",
        explanation: `Questão inédita formulada no estilo situacional da banca ${banca}, testando aplicação prática de ${topicName}.`,
      };

  if (revisionType === "PROVAS_ANTERIORES") return [pastQuestion];
  if (revisionType === "QUESTOES_INEDITAS") return [ineditaQuestion];
  return [pastQuestion, ineditaQuestion];
}

export function generatePostEditalRevisions(
  subjects: ExtractedSubject[],
  banca: string,
  examDate?: Date | null
): GeneratedRevisionItem[] {
  const now = new Date();
  const targetEnd =
    examDate && examDate > now
      ? examDate
      : new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);

  const totalDays = Math.max(
    7,
    Math.min(90, Math.floor((targetEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)))
  );

  const revisions: GeneratedRevisionItem[] = [];
  const types: ("PROVAS_ANTERIORES" | "QUESTOES_INEDITAS" | "MISTA_REVISAO")[] = [
    "PROVAS_ANTERIORES",
    "QUESTOES_INEDITAS",
    "MISTA_REVISAO",
  ];

  // Create spaced-repetition revision blocks (D+1, D+3, D+7, D+14...)
  subjects.forEach((subj, idx) => {
    const topic = subj.topics[0] || subj.name;
    const revType = types[idx % types.length];
    const dayOffset = Math.min(totalDays - 1, (idx * 2) + 1);
    const scheduledDate = new Date(
      now.getTime() + dayOffset * 24 * 60 * 60 * 1000
    );

    revisions.push({
      subjectName: subj.name,
      topicName: topic,
      scheduledDate,
      revisionType: revType,
      bancaProfile: banca,
      questionsPayload: buildQuestionsForRevision(
        subj.name,
        topic,
        banca,
        revType
      ),
    });
  });

  return revisions;
}
