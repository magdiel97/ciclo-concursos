import * as cheerio from "cheerio";

export interface BancaEditalResult {
  title: string;
  banca: string;
  year: string;
  url: string;
  status: string;
  source: "live_scrape" | "curated_reference";
  highlightSubjects: string[];
}

const CURATED_EDITAIS_BY_CAREER: Record<string, BancaEditalResult[]> = {
  "auditor-fiscal": [
    {
      title: "Receita Federal do Brasil (RFB) — Auditor-Fiscal",
      banca: "FGV",
      year: "2023/2025",
      url: "https://conhecimento.fgv.br/concursos",
      status: "Último Edital de Referência",
      source: "curated_reference",
      highlightSubjects: ["Direito Tributário", "Contabilidade", "Auditoria Fiscal", "Legislação Aduaneira"],
    },
    {
      title: "SEFAZ-RJ — Auditor Fiscal da Receita Estadual",
      banca: "Cebraspe",
      year: "2025",
      url: "https://www.cebraspe.org.br/concursos/",
      status: "Edital Recente",
      source: "curated_reference",
      highlightSubjects: ["Legislação Tributária Estadual", "TI & Dados", "Contabilidade Avançada"],
    },
    {
      title: "SEFAZ-SP / SEFAZ-MG — Auditor Fiscal",
      banca: "FCC / FGV",
      year: "2023/2024",
      url: "https://www.concursosfcc.com.br/",
      status: "Referência Estadual",
      source: "curated_reference",
      highlightSubjects: ["Direito Tributário", "Direito Constitucional", "Auditoria"],
    },
  ],
  "auditor-controle": [
    {
      title: "TCU — Auditor Federal de Controle Externo",
      banca: "FGV",
      year: "2022/2025",
      url: "https://conhecimento.fgv.br/concursos",
      status: "Referência Nacional",
      source: "curated_reference",
      highlightSubjects: ["Controle Externo", "AFO", "Auditoria Governamental", "Análise de Dados"],
    },
    {
      title: "CGU — Auditor Federal de Finanças e Controle",
      banca: "FGV",
      year: "2022",
      url: "https://conhecimento.fgv.br/concursos",
      status: "Último Edital",
      source: "curated_reference",
      highlightSubjects: ["Auditoria Governamental", "AFO", "Contabilidade Pública"],
    },
    {
      title: "TCE-SP / TCE-PR — Auditor de Controle Externo",
      banca: "Vunesp / Cebraspe",
      year: "2024/2025",
      url: "https://www.vunesp.com.br/",
      status: "Referência Estadual",
      source: "curated_reference",
      highlightSubjects: ["Controle Externo", "Direito Administrativo", "CASP"],
    },
  ],
  "policial-federal": [
    {
      title: "Polícia Federal — Agente e Escrivão de Polícia Federal",
      banca: "Cebraspe",
      year: "2021/2025",
      url: "https://www.cebraspe.org.br/concursos/",
      status: "Edital de Referência",
      source: "curated_reference",
      highlightSubjects: ["Informática (36 itens)", "Português", "Contabilidade", "Estatística"],
    },
  ],
  prf: [
    {
      title: "Polícia Rodoviária Federal — Policial Rodoviário Federal",
      banca: "Cebraspe",
      year: "2021/2025",
      url: "https://www.cebraspe.org.br/concursos/",
      status: "Edital de Referência",
      source: "curated_reference",
      highlightSubjects: ["Legislação de Trânsito (CTB)", "Português", "Física", "Direito Penal"],
    },
  ],
  "policia-civil": [
    {
      title: "PC-SP — Investigador e Escrivão de Polícia",
      banca: "Vunesp",
      year: "2023/2024",
      url: "https://www.vunesp.com.br/",
      status: "Último Edital",
      source: "curated_reference",
      highlightSubjects: ["Português", "Direito Penal", "Processo Penal", "Criminologia"],
    },
    {
      title: "PC-DF / PC-RJ — Agente e Inspetor",
      banca: "Cebraspe / FGV",
      year: "2022/2024",
      url: "https://www.cebraspe.org.br/concursos/",
      status: "Referência Nacional",
      source: "curated_reference",
      highlightSubjects: ["Legislação Penal Especial", "Informática", "Direito Constitucional"],
    },
  ],
  "delegado-policia": [
    {
      title: "Delegado de Polícia Federal / PC-SP",
      banca: "Cebraspe / Vunesp",
      year: "2021/2024",
      url: "https://www.cebraspe.org.br/concursos/",
      status: "Referência Jurídica",
      source: "curated_reference",
      highlightSubjects: ["Direito Penal", "Processo Penal", "Legislação Extravagante", "Medicina Legal"],
    },
  ],
  "policia-militar": [
    {
      title: "PM-SP — Soldado PM 2ª Classe / Oficial (CFO)",
      banca: "Vunesp",
      year: "2024/2025",
      url: "https://www.vunesp.com.br/",
      status: "Edital Recente",
      source: "curated_reference",
      highlightSubjects: ["Língua Portuguesa", "Matemática", "Conhecimentos Gerais", "Administração Pública"],
    },
    {
      title: "PMERJ / PM-MG — Soldado e Oficial",
      banca: "FGV / IBFC",
      year: "2024",
      url: "https://conhecimento.fgv.br/concursos",
      status: "Referência Estadual",
      source: "curated_reference",
      highlightSubjects: ["Português", "Direito Penal Militar", "Direitos Humanos"],
    },
  ],
  "analista-tj": [
    {
      title: "TJ-SP / TJ-RJ / TJDFT — Analista Judiciário",
      banca: "Vunesp / FGV",
      year: "2024/2025",
      url: "https://www.vunesp.com.br/",
      status: "Editais Recentes",
      source: "curated_reference",
      highlightSubjects: ["Processo Civil", "Direito Civil", "Português", "Normas da Corregedoria"],
    },
  ],
};

async function tryFetchPortal(
  url: string,
  bancaName: string,
  queryTerms: string[]
): Promise<BancaEditalResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; CicloGovBot/1.0; +https://github.com/magdiel97/ciclo-concursos)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const matches: BancaEditalResult[] = [];

    $("a").each((_, el) => {
      const text = $(el).text().replace(/\s+/g, " ").trim();
      const href = $(el).attr("href") || "";
      if (text.length < 10 || text.length > 140) return;

      const lower = text.toLowerCase();
      if (queryTerms.some((term) => lower.includes(term))) {
        const fullUrl = href.startsWith("http")
          ? href
          : new URL(href, url).toString();
        matches.push({
          title: text,
          banca: bancaName,
          year: "2025/2026",
          url: fullUrl,
          status: "Encontrado no portal",
          source: "live_scrape",
          highlightSubjects: [],
        });
      }
    });

    return matches.slice(0, 4);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchBancasForCareer(
  careerSlug: string,
  careerName: string
): Promise<{
  results: BancaEditalResult[];
  portalsChecked: string[];
  liveCount: number;
}> {
  const queryTerms = careerName
    .toLowerCase()
    .split(/[\s/()]+/)
    .filter((t) => t.length > 3);

  const portals = [
    { name: "Cebraspe", url: "https://www.cebraspe.org.br/concursos/" },
    { name: "FGV Conhecimento", url: "https://conhecimento.fgv.br/concursos" },
    { name: "Vunesp", url: "https://www.vunesp.com.br/" },
    { name: "PCI Concursos", url: "https://www.pciconcursos.com.br/concursos/" },
  ];

  const liveBatches = await Promise.all(
    portals.map((p) => tryFetchPortal(p.url, p.name, queryTerms))
  );

  const liveResults = liveBatches.flat();
  const curated = CURATED_EDITAIS_BY_CAREER[careerSlug] ?? [];

  return {
    results: [...liveResults, ...curated],
    portalsChecked: portals.map((p) => p.name),
    liveCount: liveResults.length,
  };
}
