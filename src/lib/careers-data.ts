import { prisma } from "./prisma";

export interface CareerSeedSubject {
  name: string;
  weight: number;
  estimatedHours: number;
  priority: number;
  topics: string[];
}

export interface CareerSeed {
  slug: string;
  name: string;
  category: string;
  description: string;
  referenceBancas: string[];
  lastEditalSummary: string;
  subjects: CareerSeedSubject[];
}

export const CAREER_SEEDS: CareerSeed[] = [
  {
    slug: "auditor-fiscal",
    name: "Auditor Fiscal",
    category: "Fiscal & Tributária",
    description:
      "Ciclo base estruturado nos últimos editais da Receita Federal (RFB) e SEFAZ estaduais (SP, RJ, MG, BA, PR).",
    referenceBancas: ["FGV", "Cebraspe", "FCC", "Vunesp"],
    lastEditalSummary: "RFB 2023 (FGV) • SEFAZ-MG 2023 • SEFAZ-RJ 2025",
    subjects: [
      {
        name: "Direito Tributário",
        weight: 2.5,
        estimatedHours: 70,
        priority: 1,
        topics: [
          "Sistema Tributário Nacional e Princípios",
          "Competência Tributária e Limitações Constitucionais",
          "Obrigação e Crédito Tributário",
          "Lançamento, Suspensão, Extinção e Exclusão",
          "Impostos da União, Estados e Municípios",
        ],
      },
      {
        name: "Contabilidade Geral e Avançada",
        weight: 2.5,
        estimatedHours: 75,
        priority: 1,
        topics: [
          "Patrimônio, Balanço Patrimonial e DRE",
          "Pronunciamentos Contábeis (CPCs)",
          "DFC, DVA e DMPL",
          "Consolidação das Demonstrações Contábeis",
          "Custos e Análise de Balanços",
        ],
      },
      {
        name: "Legislação Tributária",
        weight: 2.5,
        estimatedHours: 65,
        priority: 1,
        topics: [
          "ICMS, ISS e IPVA — Fato Gerador e Base de Cálculo",
          "Substituição Tributária e Alíquotas",
          "Benefícios Fiscais e Reforma Tributária (IBS/CBS)",
          "Processo Administrativo Fiscal",
        ],
      },
      {
        name: "Auditoria Fiscal",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Normas Brasileiras de Auditoria (NBC TA)",
          "Planejamento, Amostragem e Evidências",
          "Auditoria Contábil e Cruzamento SPED/NF-e",
        ],
      },
      {
        name: "Língua Portuguesa",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "Interpretação e Tipologia Textual (FGV)",
          "Sintaxe, Concordância e Regência",
          "Coesão, Coerência e Reescrita",
        ],
      },
      {
        name: "Tecnologia da Informação",
        weight: 2.0,
        estimatedHours: 55,
        priority: 2,
        topics: [
          "Banco de Dados Relacional e SQL",
          "Business Intelligence, Data Warehouse e ETL",
          "Segurança da Informação e Governança (COBIT/ITIL)",
        ],
      },
      {
        name: "Direito Constitucional",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Direitos e Garantias Fundamentais",
          "Organização do Estado e Administração Pública",
          "Controle de Constitucionalidade",
        ],
      },
      {
        name: "Direito Administrativo",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Atos e Poderes Administrativos",
          "Nova Lei de Licitações (Lei 14.133/2021)",
          "Responsabilidade Civil e Improbidade",
        ],
      },
      {
        name: "Raciocínio Lógico-Matemático",
        weight: 1.0,
        estimatedHours: 35,
        priority: 3,
        topics: [
          "Lógica Proposicional e Quantificadores",
          "Matemática Financeira (Juros, Taxas, Séries)",
          "Estatística Descritiva e Probabilidade",
        ],
      },
    ],
  },
  {
    slug: "auditor-controle",
    name: "Auditor de Controle",
    category: "Controle & Gestão",
    description:
      "Ciclo baseado nos últimos editais do TCU, CGU e Tribunais de Contas Estaduais (TCEs).",
    referenceBancas: ["Cebraspe", "FGV", "FCC"],
    lastEditalSummary: "TCU 2022/2025 (FGV) • CGU 2022 • TCE-SP/PR",
    subjects: [
      {
        name: "Controle Externo",
        weight: 2.5,
        estimatedHours: 60,
        priority: 1,
        topics: [
          "Competências Constitucionais dos Tribunais de Contas",
          "Tomada e Prestação de Contas",
          "Fiscalização de Atos, Contratos e Editais",
          "Lei Orgânica e Regimento Interno",
        ],
      },
      {
        name: "Administração Financeira e Orçamentária (AFO)",
        weight: 2.5,
        estimatedHours: 60,
        priority: 1,
        topics: [
          "PPA, LDO e LOA — Ciclo Orçamentário",
          "Receita e Despesa Pública (Estágios)",
          "Lei de Responsabilidade Fiscal (LRF)",
          "Créditos Adicionais e Restos a Pagar",
        ],
      },
      {
        name: "Auditoria Governamental",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Normas de Auditoria do Setor Público (NBASP / ISSAI)",
          "Auditoria de Conformidade e Operacional",
          "Matriz de Planejamento e Achados",
        ],
      },
      {
        name: "Contabilidade Pública (CASP)",
        weight: 2.0,
        estimatedHours: 55,
        priority: 2,
        topics: [
          "MCASP e Plano de Contas Aplicado (PCASP)",
          "Demonstrações Contábeis do Setor Público",
          "Variações Patrimoniais e Dívida Pública",
        ],
      },
      {
        name: "Direito Administrativo",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Licitações e Contratos (Lei 14.133/2021)",
          "Controle da Administração Pública",
          "Improbidade Administrativa e Agentes Públicos",
        ],
      },
      {
        name: "Direito Constitucional",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Fiscalização Contábil, Financeira e Orçamentária",
          "Poder Legislativo e Executivo",
          "Ordem Econômica e Financeira",
        ],
      },
      {
        name: "Análise de Dados e TI",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "SQL, Python para Análise de Dados",
          "Mineração de Dados e Aprendizado de Máquina",
          "LGPD e Segurança da Informação",
        ],
      },
      {
        name: "Língua Portuguesa",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Compreensão e Interpretação de Textos",
          "Redação Oficial e Discursiva Técnica",
        ],
      },
    ],
  },
  {
    slug: "policial-federal",
    name: "Policial Federal (Agente/Escrivão)",
    category: "Policial & Segurança",
    description:
      "Ciclo estratégico moldado pelo edital da Polícia Federal (Cebraspe), com alto peso em TI, Contabilidade e Português.",
    referenceBancas: ["Cebraspe"],
    lastEditalSummary: "PF Agente/Escrivão 2021/2025 (Cebraspe)",
    subjects: [
      {
        name: "Informática e Tecnologia",
        weight: 3.0,
        estimatedHours: 80,
        priority: 1,
        topics: [
          "Redes de Computadores e Protocolos TCP/IP",
          "Segurança da Informação, Criptografia e Malwares",
          "Banco de Dados, SQL e Big Data",
          "Programação Python e R",
          "Teoria Geral de Sistemas e Cloud",
        ],
      },
      {
        name: "Língua Portuguesa",
        weight: 2.5,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Interpretação de Textos Cebraspe",
          "Morfossintaxe e Pontuação",
          "Redação Oficial e Prova Discursiva",
        ],
      },
      {
        name: "Contabilidade Geral",
        weight: 2.5,
        estimatedHours: 65,
        priority: 1,
        topics: [
          "Conceitos, Objeto e Patrimônio",
          "Fatos Contábeis e Lançamentos",
          "Balanço Patrimonial e DRE",
          "Depreciação, Provisões e Reservas",
        ],
      },
      {
        name: "Estatística",
        weight: 2.0,
        estimatedHours: 50,
        priority: 2,
        topics: [
          "Estatística Descritiva e Medidas de Dispersão",
          "Probabilidade e Distribuições (Normal, Binomial)",
          "Inferência Estatística e Testes de Hipóteses",
        ],
      },
      {
        name: "Raciocínio Lógico",
        weight: 1.5,
        estimatedHours: 35,
        priority: 2,
        topics: [
          "Estruturas Lógicas e Diagramas",
          "Análise Combinatória e Problemas Lógicos",
        ],
      },
      {
        name: "Direito Penal e Processual Penal",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "Inquérito Policial e Provas",
          "Prisão em Flagrante, Preventiva e Temporária",
          "Crimes contra a Pessoa, Patrimônio e Administração",
        ],
      },
      {
        name: "Direito Constitucional e Administrativo",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Segurança Pública (Art. 144 CF)",
          "Direitos Fundamentais e Remédios Constitucionais",
          "Poderes Administrativos e Improbidade",
        ],
      },
      {
        name: "Legislação Penal Especial",
        weight: 1.0,
        estimatedHours: 30,
        priority: 3,
        topics: [
          "Lei de Drogas (11.343/06) e Organizações Criminosas",
          "Lavagem de Dinheiro e Estatuto do Desarmamento",
        ],
      },
    ],
  },
  {
    slug: "prf",
    name: "Polícia Rodoviária Federal (PRF)",
    category: "Policial & Segurança",
    description:
      "Ciclo focado nos últimos editais da PRF (Cebraspe), priorizando Legislação de Trânsito, Português e Física.",
    referenceBancas: ["Cebraspe"],
    lastEditalSummary: "PRF 2021 / Previsão 2025-2026 (Cebraspe)",
    subjects: [
      {
        name: "Legislação de Trânsito (CTB)",
        weight: 3.0,
        estimatedHours: 80,
        priority: 1,
        topics: [
          "Código de Trânsito Brasileiro (CTB) Integral",
          "Normas de Circulação e Conduta",
          "Infrações, Penalidades e Medidas Administrativas",
          "Crimes de Trânsito e Resoluções do CONTRAN",
        ],
      },
      {
        name: "Língua Portuguesa",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Interpretação e Análise Textual",
          "Coesão, Coerência e Reescrita de Frases",
          "Discursiva Temas de Segurança/Cidadania",
        ],
      },
      {
        name: "Física Aplicada",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Cinemática (MRU, MRUV, Colisões)",
          "Leis de Newton, Trabalho e Energia",
          "Impulso e Quantidade de Movimento",
        ],
      },
      {
        name: "Raciocínio Lógico-Matemático",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Modelagem Matemática, Funções e Porcentagem",
          "Geometria Básica e Análise Combinatória",
        ],
      },
      {
        name: "Direito Penal e Processual Penal",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Aplicação da Lei Penal e Teoria do Crime",
          "Inquérito Policial e Prisões",
        ],
      },
      {
        name: "Direito Constitucional e Direitos Humanos",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Art. 5º e Art. 144 da CF/88",
          "Declaração Universal e Pacto de San José",
        ],
      },
      {
        name: "Informática, Ética e Geopolítica",
        weight: 1.0,
        estimatedHours: 35,
        priority: 3,
        topics: [
          "Segurança Digital e Redes",
          "Ética no Serviço Público (Dec. 1.171/94)",
          "Geopolítica Brasileira e Infraestrutura Rodoviária",
        ],
      },
    ],
  },
  {
    slug: "policia-civil",
    name: "Polícia Civil (Agente / Investigador / Escrivão)",
    category: "Policial & Segurança",
    description:
      "Ciclo unificado para concursos de Polícia Civil estaduais (PC-SP, PC-RJ, PC-MG, PC-DF, PC-PR).",
    referenceBancas: ["Vunesp", "FGV", "Cebraspe", "IBFC"],
    lastEditalSummary: "PC-SP 2023 (Vunesp) • PC-RJ (FGV) • PC-DF (Cebraspe)",
    subjects: [
      {
        name: "Língua Portuguesa",
        weight: 2.5,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Leitura e Interpretação de Textos",
          "Concordância, Regência e Crase",
          "Pontuação e Semântica",
        ],
      },
      {
        name: "Direito Penal",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Teoria Geral do Crime e Ilicitude",
          "Crimes contra a Pessoa e o Patrimônio",
          "Crimes contra a Administração Pública",
        ],
      },
      {
        name: "Direito Processual Penal",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Inquérito Policial e Cadeia de Custódia",
          "Prisão em Flagrante, Temporária e Preventiva",
          "Provas e Busca e Apreensão",
        ],
      },
      {
        name: "Legislação Penal Especial",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Lei Maria da Penha e Estatuto do Desarmamento",
          "Lei de Drogas e Abuso de Autoridade",
          "Interceptação Telefônica e Tortura",
        ],
      },
      {
        name: "Direito Constitucional e Administrativo",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Direitos Individuais e Inviolabilidades",
          "Poder de Polícia e Atos Administrativos",
        ],
      },
      {
        name: "Informática e Raciocínio Lógico",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Sistemas Operacionais, Navegadores e Segurança",
          "Proposições Lógicas e Equivalências",
        ],
      },
      {
        name: "Criminologia e Medicina Legal",
        weight: 1.0,
        estimatedHours: 30,
        priority: 3,
        topics: [
          "Tanatologia e Traumatologia Forense",
          "Escolas Criminológicas e Vitimologia",
        ],
      },
    ],
  },
  {
    slug: "delegado-policia",
    name: "Delegado de Polícia (PC / PF)",
    category: "Policial & Jurídica",
    description:
      "Ciclo jurídico avançado baseado nos editais de Delegado de Polícia Federal e Civil estaduais.",
    referenceBancas: ["Cebraspe", "FGV", "Vunesp", "FCC"],
    lastEditalSummary: "Delegado PF 2021 • PC-SP 2023 • PC-MG/GO/SC",
    subjects: [
      {
        name: "Direito Penal (Parte Geral e Especial)",
        weight: 2.5,
        estimatedHours: 75,
        priority: 1,
        topics: [
          "Teoria do Delito, Tipicidade e Concurso de Pessoas",
          "Dosimetria da Pena e Prescrição",
          "Crimes em Espécie e Jurisprudência STF/STJ",
        ],
      },
      {
        name: "Direito Processual Penal",
        weight: 2.5,
        estimatedHours: 75,
        priority: 1,
        topics: [
          "Investigação Criminal e Atribuições do Delegado",
          "Medidas Cautelares, Prisões e Interceptações",
          "Nulidades, Provas Ilícitas e Tribunal do Júri",
        ],
      },
      {
        name: "Direito Constitucional",
        weight: 2.0,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Teoria da Constituição e Direitos Fundamentais",
          "Controle de Constitucionalidade",
          "Segurança Pública e Funções Essenciais à Justiça",
        ],
      },
      {
        name: "Direito Administrativo",
        weight: 2.0,
        estimatedHours: 50,
        priority: 2,
        topics: [
          "Regime Jurídico Administrativo e Poderes",
          "Improbidade Administrativa e PAD",
          "Responsabilidade Civil do Estado",
        ],
      },
      {
        name: "Legislação Penal Extravagante",
        weight: 2.0,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Organizações Criminosas e Colaboração Premiada",
          "Lavagem de Capitais e Crimes Hediondos",
          "Lei de Drogas e Interceptação Telefônica",
        ],
      },
      {
        name: "Medicina Legal e Criminologia",
        weight: 1.5,
        estimatedHours: 40,
        priority: 2,
        topics: [
          "Perícias, Lesões Corporais e Asfixiologia",
          "Teorias Sociológicas da Criminalidade",
        ],
      },
      {
        name: "Direito Civil, Empresarial e Tributário",
        weight: 1.0,
        estimatedHours: 35,
        priority: 3,
        topics: [
          "Obrigações, Contratos e Responsabilidade Civil",
          "Crimes contra a Ordem Tributária e Falimentares",
        ],
      },
    ],
  },
  {
    slug: "policia-militar",
    name: "Polícia Militar (Soldado / Oficial)",
    category: "Policial & Segurança",
    description:
      "Ciclo direcionado para concursos de Soldado e Oficial (CFO) das Polícias Militares estaduais.",
    referenceBancas: ["Vunesp", "FGV", "IBFC", "AOCP"],
    lastEditalSummary: "PM-SP 2024/2025 (Vunesp) • PMERJ (IBADE/FGV) • PM-MG",
    subjects: [
      {
        name: "Língua Portuguesa",
        weight: 2.5,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Interpretação de Texto e Vocabulário",
          "Ortografia, Acentuação e Classes Gramaticais",
          "Concordância Verbal/Nominal e Redação",
        ],
      },
      {
        name: "Matemática e Raciocínio Lógico",
        weight: 2.0,
        estimatedHours: 50,
        priority: 1,
        topics: [
          "Porcentagem, Razão, Proporção e Regra de Três",
          "Equações de 1º e 2º Grau e Geometria Plana",
          "Tabelas, Gráficos e Lógica Proposicional",
        ],
      },
      {
        name: "Conhecimentos Gerais (História e Geografia)",
        weight: 1.5,
        estimatedHours: 35,
        priority: 2,
        topics: [
          "História do Brasil Contemporâneo",
          "Geografia Geral e do Brasil",
          "Atualidades Nacionais e Internacionais",
        ],
      },
      {
        name: "Direito Constitucional e Direitos Humanos",
        weight: 1.5,
        estimatedHours: 35,
        priority: 2,
        topics: [
          "Direitos e Deveres Individuais (Art. 5º)",
          "Forças Armadas e Segurança Pública (Art. 144)",
          "Declaração Universal dos Direitos Humanos",
        ],
      },
      {
        name: "Direito Penal Militar e Administração Pública",
        weight: 1.5,
        estimatedHours: 35,
        priority: 2,
        topics: [
          "Crimes Militares em Tempo de Paz",
          "Princípios da Administração Pública (Art. 37)",
        ],
      },
      {
        name: "Noções de Informática",
        weight: 1.0,
        estimatedHours: 25,
        priority: 3,
        topics: [
          "Windows, Word, Excel e Navegadores",
          "Correio Eletrônico e Segurança Básica",
        ],
      },
    ],
  },
  {
    slug: "analista-tj",
    name: "Analista de Tribunais de Justiça (TJ)",
    category: "Tribunais & Jurídica",
    description:
      "Ciclo completo para Analista Judiciário (Área Judiciária e Administrativa) dos Tribunais de Justiça estaduais.",
    referenceBancas: ["Vunesp", "FGV", "FCC", "Cebraspe"],
    lastEditalSummary: "TJ-SP 2024 (Vunesp) • TJ-RJ (FGV) • TJDFT (FGV)",
    subjects: [
      {
        name: "Língua Portuguesa",
        weight: 2.5,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "Interpretação Textual e Reescrita",
          "Regência, Crase, Concordância e Pontuação",
          "Coesão e Coerência",
        ],
      },
      {
        name: "Direito Processual Civil",
        weight: 2.5,
        estimatedHours: 65,
        priority: 1,
        topics: [
          "Jurisdição, Competência e Sujeitos do Processo",
          "Prazos, Atos Processuais e Tutelas Provisórias",
          "Procedimento Comum, Recursos e Cumprimento de Sentença",
        ],
      },
      {
        name: "Direito Civil",
        weight: 2.0,
        estimatedHours: 55,
        priority: 1,
        topics: [
          "LINDB, Pessoas Naturais/Jurídicas e Bens",
          "Negócio Jurídico, Prescrição e Decadência",
          "Obrigações, Contratos e Responsabilidade Civil",
        ],
      },
      {
        name: "Direito Constitucional",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "Direitos Fundamentais e Garantias",
          "Poder Judiciário e Funções Essenciais",
        ],
      },
      {
        name: "Direito Administrativo",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "Atos Administrativos e Poderes",
          "Servidores Públicos e Licitações (14.133/21)",
        ],
      },
      {
        name: "Direito Penal e Processual Penal",
        weight: 1.5,
        estimatedHours: 45,
        priority: 2,
        topics: [
          "Crimes contra a Administração e Fé Pública",
          "Citação, Intimação, Prazos e Recursos no CPP",
        ],
      },
      {
        name: "Normas da Corregedoria e Regimento Interno",
        weight: 1.5,
        estimatedHours: 35,
        priority: 2,
        topics: [
          "Ofícios de Justiça e Processo Eletrônico",
          "Atos dos Servidores e Prazos Regimentais",
        ],
      },
      {
        name: "Raciocínio Lógico e Informática",
        weight: 1.0,
        estimatedHours: 30,
        priority: 3,
        topics: [
          "Lógica Argumentativa e Sequências",
          "Sistemas Judiciais e Pacote Office",
        ],
      },
    ],
  },
];

export async function seedCareerTemplates() {
  for (const seed of CAREER_SEEDS) {
    const existing = await prisma.careerTemplate.findUnique({
      where: { slug: seed.slug },
    });

    if (!existing) {
      await prisma.careerTemplate.create({
        data: {
          slug: seed.slug,
          name: seed.name,
          category: seed.category,
          description: seed.description,
          referenceBancas: JSON.stringify(seed.referenceBancas),
          lastEditalSummary: seed.lastEditalSummary,
          subjects: {
            create: seed.subjects.map((s) => ({
              name: s.name,
              weight: s.weight,
              estimatedHours: s.estimatedHours,
              priority: s.priority,
              topics: JSON.stringify(s.topics),
            })),
          },
        },
      });
    }
  }
}
