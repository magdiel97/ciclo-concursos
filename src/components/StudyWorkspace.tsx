"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Compass,
  FileUp,
  Layers,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Search,
  ExternalLink,
  LogOut,
  Clock,
  Target,
  AlertTriangle,
  Sparkles,
  FileText,
  X,
} from "lucide-react";
import type { AuthUser } from "./AuthGate";

interface CycleSubject {
  id: string;
  name: string;
  weight: number;
  blockMinutes: number;
  orderIndex: number;
  topics: string;
  completedBlocks: number;
  questionsTotal: number;
  questionsCorrect: number;
  isFromEdital: boolean;
  priorityScore: number;
}

interface RevisionQuestion {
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

interface RevisionItem {
  id: string;
  subjectName: string;
  topicName: string;
  scheduledDate: string;
  revisionType: "PROVAS_ANTERIORES" | "QUESTOES_INEDITAS" | "MISTA_REVISAO";
  bancaProfile: string;
  questionsPayload: string;
  status: "PENDING" | "COMPLETED";
  scorePercent: number | null;
}

interface StudyLogItem {
  id: string;
  subjectName: string;
  minutesStudied: number;
  questionsDone: number;
  questionsRight: number;
  notes: string | null;
  studiedAt: string;
}

interface StudyCycle {
  id: string;
  title: string;
  careerSlug: string | null;
  mode: "PRE_EDITAL" | "POST_EDITAL";
  targetCargo: string | null;
  banca: string | null;
  examDate: string | null;
  editalFileName: string | null;
  isActive: boolean;
  currentStepIndex: number;
  totalHoursStudied: number;
  subjects: CycleSubject[];
  revisions: RevisionItem[];
  studyLogs: StudyLogItem[];
}

interface CareerTemplate {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  referenceBancas: string;
  lastEditalSummary: string;
  subjects: {
    id: string;
    name: string;
    weight: number;
    estimatedHours: number;
    topics: string;
  }[];
}

interface BancaSearchResult {
  title: string;
  banca: string;
  year: string;
  url: string;
  status: string;
  source: "live_scrape" | "curated_reference";
  highlightSubjects: string[];
}

interface NotebookItem {
  id: string;
  title: string;
  sourcePlatform: string;
  banca: string | null;
  isResolved: boolean;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  importedAt: string;
}

interface SecurityLogItem {
  id: string;
  event: string;
  ipAddress: string | null;
  details: string | null;
  createdAt: string;
}

type TabId = "cycle" | "careers" | "postedital" | "notebooks" | "security";

interface StudyWorkspaceProps {
  user: AuthUser;
  onLogout: () => void;
}

export default function StudyWorkspace({
  user,
  onLogout,
}: StudyWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabId>("cycle");
  const [cycles, setCycles] = useState<StudyCycle[]>([]);
  const [careers, setCareers] = useState<CareerTemplate[]>([]);
  const [notebooks, setNotebooks] = useState<NotebookItem[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLogItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // Study timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Advance block form
  const [logMinutes, setLogMinutes] = useState("60");
  const [logQDone, setLogQDone] = useState("15");
  const [logQRight, setLogQRight] = useState("12");
  const [logNotes, setLogNotes] = useState("");
  const [submittingBlock, setSubmittingBlock] = useState(false);

  // Banca search state
  const [bancaResults, setBancaResults] = useState<{
    careerSlug: string;
    portalsChecked: string[];
    liveCount: number;
    results: BancaSearchResult[];
  } | null>(null);
  const [searchingBancaSlug, setSearchingBancaSlug] = useState<string | null>(
    null
  );
  const [creatingCycleSlug, setCreatingCycleSlug] = useState<string | null>(
    null
  );

  // Post-edital form
  const [editalFile, setEditalFile] = useState<File | null>(null);
  const [editalText, setEditalText] = useState("");
  const [targetCargo, setTargetCargo] = useState("");
  const [editalTitle, setEditalTitle] = useState("");
  const [editalBanca, setEditalBanca] = useState("");
  const [examDate, setExamDate] = useState("");
  const [uploadingEdital, setUploadingEdital] = useState(false);

  // Revision modal state
  const [activeRevision, setActiveRevision] = useState<RevisionItem | null>(
    null
  );
  const [revisionAnswers, setRevisionAnswers] = useState<
    Record<string, string>
  >({});
  const [revisionResult, setRevisionResult] = useState<{
    correct: number;
    total: number;
    scorePercent: number;
  } | null>(null);

  // Notebook import form
  const [nbFile, setNbFile] = useState<File | null>(null);
  const [nbTitle, setNbTitle] = useState("");
  const [nbPlatform, setNbPlatform] = useState("Tec Concursos");
  const [nbRawText, setNbRawText] = useState("");
  const [importingNb, setImportingNb] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);

  async function loadAll() {
    setLoadingData(true);
    try {
      const [cyclesRes, careersRes, nbRes, meRes] = await Promise.all([
        fetch("/api/cycles"),
        fetch("/api/careers"),
        fetch("/api/notebooks/import"),
        fetch("/api/auth/me"),
      ]);

      if (cyclesRes.ok) {
        const d = await cyclesRes.json();
        setCycles(d.cycles || []);
      }
      if (careersRes.ok) {
        const d = await careersRes.json();
        setCareers(d.careers || []);
      }
      if (nbRes.ok) {
        const d = await nbRes.json();
        setNotebooks(d.notebooks || []);
      }
      if (meRes.ok) {
        const d = await meRes.json();
        setSecurityLogs(d.securityLogs || []);
      }
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const activeCycle = cycles.find((c) => c.isActive) || cycles[0] || null;
  const currentSubject =
    activeCycle && activeCycle.subjects.length > 0
      ? activeCycle.subjects[
          activeCycle.currentStepIndex % activeCycle.subjects.length
        ]
      : null;

  const totalQuestionsAll = activeCycle
    ? activeCycle.subjects.reduce((acc, s) => acc + s.questionsTotal, 0)
    : 0;
  const totalCorrectAll = activeCycle
    ? activeCycle.subjects.reduce((acc, s) => acc + s.questionsCorrect, 0)
    : 0;
  const overallAccuracy =
    totalQuestionsAll > 0
      ? Math.round((totalCorrectAll / totalQuestionsAll) * 100)
      : 0;

  function formatTimer(secs: number) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  }

  async function handleAdvanceBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCycle || !currentSubject) return;
    setSubmittingBlock(true);
    setFeedback(null);

    try {
      const minutes =
        timerSeconds >= 60 ? Math.round(timerSeconds / 60) : Number(logMinutes);
      const res = await fetch(`/api/cycles/${activeCycle.id}/advance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: currentSubject.id,
          minutesStudied: Math.max(5, minutes || 60),
          questionsDone: Number(logQDone) || 0,
          questionsRight: Number(logQRight) || 0,
          notes: logNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error });
        return;
      }

      setCycles((prev) =>
        prev.map((c) => (c.id === data.cycle.id ? data.cycle : c))
      );
      setTimerRunning(false);
      setTimerSeconds(0);
      setLogNotes("");
      setFeedback({
        type: "success",
        text: `Bloco de ${currentSubject.name} registrado! Ciclo avançado para a próxima matéria.`,
      });
    } finally {
      setSubmittingBlock(false);
    }
  }

  async function handleSwitchCycle(cycleId: string) {
    const res = await fetch(`/api/cycles/${cycleId}/advance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activateOnly: true }),
    });
    if (res.ok) {
      await loadAll();
      setActiveTab("cycle");
    }
  }

  async function handleSearchBancas(careerSlug: string) {
    setSearchingBancaSlug(careerSlug);
    setFeedback(null);
    try {
      const res = await fetch(`/api/careers?searchBanca=${careerSlug}`);
      const data = await res.json();
      if (res.ok && data.bancaSearch) {
        setBancaResults({
          careerSlug,
          ...data.bancaSearch,
        });
      }
    } finally {
      setSearchingBancaSlug(null);
    }
  }

  async function handleCreateCareerCycle(careerSlug: string) {
    setCreatingCycleSlug(careerSlug);
    setFeedback(null);
    try {
      const res = await fetch("/api/cycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ careerSlug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error });
        return;
      }
      await loadAll();
      setActiveTab("cycle");
      setFeedback({
        type: "success",
        text: `Ciclo "${data.cycle.title}" criado com base nos últimos editais da carreira!`,
      });
    } finally {
      setCreatingCycleSlug(null);
    }
  }

  async function handleUploadEdital(e: React.FormEvent) {
    e.preventDefault();
    setUploadingEdital(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      if (editalFile) fd.append("file", editalFile);
      if (editalText) fd.append("editalText", editalText);
      if (targetCargo) fd.append("targetCargo", targetCargo);
      if (editalTitle) fd.append("title", editalTitle);
      if (editalBanca) fd.append("banca", editalBanca);
      if (examDate) fd.append("examDate", examDate);

      const res = await fetch("/api/edital/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error });
        return;
      }

      await loadAll();
      setEditalFile(null);
      setEditalText("");
      setFeedback({
        type: "success",
        text: `Ciclo Pós-Edital criado (${data.cycle.subjects.length} matérias extraídas) e ${data.cycle.revisions.length} sessões de revisão geradas!`,
      });
    } finally {
      setUploadingEdital(false);
    }
  }

  async function handleSubmitRevision(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRevision) return;
    const res = await fetch(`/api/revisions/${activeRevision.id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: revisionAnswers }),
    });
    const data = await res.json();
    if (res.ok) {
      setRevisionResult({
        correct: data.correct,
        total: data.total,
        scorePercent: data.scorePercent,
      });
      await loadAll();
    }
  }

  async function handleImportNotebook(e: React.FormEvent) {
    e.preventDefault();
    setImportingNb(true);
    setFeedback(null);
    setRecommendations([]);

    try {
      const fd = new FormData();
      if (nbFile) fd.append("file", nbFile);
      if (nbTitle) fd.append("title", nbTitle);
      if (nbPlatform) fd.append("sourcePlatform", nbPlatform);
      if (nbRawText) fd.append("rawText", nbRawText);

      const res = await fetch("/api/notebooks/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error });
        return;
      }

      setRecommendations(data.recommendations || []);
      setNbFile(null);
      setNbTitle("");
      setNbRawText("");
      await loadAll();
      setFeedback({
        type: "success",
        text: `Caderno "${data.notebook.title}" importado com ${data.notebook.totalQuestions} questões (${data.notebook.sourcePlatform})!`,
      });
    } finally {
      setImportingNb(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <BookOpenCheck size={18} />
            </div>
            <span>CicloGov</span>
          </div>

          <nav className="nav-tabs" aria-label="Navegação principal">
            <button
              id="nav-cycle"
              className={`nav-tab ${activeTab === "cycle" ? "active" : ""}`}
              onClick={() => setActiveTab("cycle")}
            >
              <Target size={16} />
              Meu Ciclo
            </button>
            <button
              id="nav-careers"
              className={`nav-tab ${activeTab === "careers" ? "active" : ""}`}
              onClick={() => setActiveTab("careers")}
            >
              <Compass size={16} />
              Carreiras & Bancas
            </button>
            <button
              id="nav-postedital"
              className={`nav-tab ${activeTab === "postedital" ? "active" : ""}`}
              onClick={() => setActiveTab("postedital")}
            >
              <FileUp size={16} />
              Pós-Edital & Revisão
            </button>
            <button
              id="nav-notebooks"
              className={`nav-tab ${activeTab === "notebooks" ? "active" : ""}`}
              onClick={() => setActiveTab("notebooks")}
            >
              <Layers size={16} />
              Cadernos (Tec/QC)
            </button>
            <button
              id="nav-security"
              className={`nav-tab ${activeTab === "security" ? "active" : ""}`}
              onClick={() => setActiveTab("security")}
            >
              <ShieldCheck size={16} />
              Segurança
            </button>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                {user.name}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Meta: {user.dailyStudyHours}h/dia
              </div>
            </div>
            <button
              id="btn-logout"
              className="btn btn-outline btn-sm"
              onClick={onLogout}
              title="Sair com segurança"
            >
              <LogOut size={14} />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {feedback && (
          <div className={`alert alert-${feedback.type}`}>
            <span>{feedback.text}</span>
          </div>
        )}

        {loadingData ? (
          <div className="surface" style={{ textAlign: "center", padding: 48 }}>
            Carregando seu ambiente de estudos...
          </div>
        ) : (
          <>
            {/* TAB 1: MEU CICLO */}
            {activeTab === "cycle" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">
                      {activeCycle ? activeCycle.title : "Seu Ciclo de Estudos"}
                    </h1>
                    <p className="page-subtitle">
                      {activeCycle
                        ? `Banca foco: ${activeCycle.banca || "Mista"} • Modo: ${
                            activeCycle.mode === "POST_EDITAL"
                              ? "Pós-Edital Intensivo"
                              : "Pré-Edital (Ciclo Base)"
                          }`
                        : "Escolha uma carreira ou faça upload de um edital para iniciar seu ciclo."}
                    </p>
                  </div>

                  {cycles.length > 1 && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                        Trocar ciclo:
                      </span>
                      <select
                        className="select"
                        style={{ width: "auto" }}
                        value={activeCycle?.id || ""}
                        onChange={(e) => handleSwitchCycle(e.target.value)}
                      >
                        {cycles.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {!activeCycle ? (
                  <div className="surface" style={{ textAlign: "center", padding: "48px 24px" }}>
                    <Compass size={40} color="var(--accent-primary)" style={{ marginBottom: 14 }} />
                    <h2 style={{ fontSize: "1.25rem", marginBottom: 8 }}>
                      Nenhum ciclo ativo ainda
                    </h2>
                    <p
                      style={{
                        color: "var(--text-secondary)",
                        maxWidth: 480,
                        margin: "0 auto 20px",
                      }}
                    >
                      Selecione sua carreira alvo em{" "}
                      <strong>Carreiras & Bancas</strong> para gerar um ciclo
                      base com os últimos editais, ou suba seu edital no{" "}
                      <strong>Modo Pós-Edital</strong>.
                    </p>
                    <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => setActiveTab("careers")}
                      >
                        Explorar Carreiras
                      </button>
                      <button
                        className="btn btn-outline"
                        onClick={() => setActiveTab("postedital")}
                      >
                        Subir Edital (Pós-Edital)
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid-stats">
                      <div className="surface">
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          Horas Acumuladas
                        </div>
                        <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: 4 }}>
                          {activeCycle.totalHoursStudied.toFixed(1)}h
                        </div>
                      </div>
                      <div className="surface">
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          Questões Resolvidas
                        </div>
                        <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: 4 }}>
                          {totalQuestionsAll}
                        </div>
                      </div>
                      <div className="surface">
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          Taxa de Acerto Geral
                        </div>
                        <div
                          className="mono"
                          style={{
                            fontSize: "1.6rem",
                            fontWeight: 700,
                            marginTop: 4,
                            color:
                              overallAccuracy >= 75
                                ? "var(--success)"
                                : overallAccuracy > 0
                                ? "var(--warning)"
                                : "var(--text-primary)",
                          }}
                        >
                          {overallAccuracy}%
                        </div>
                      </div>
                      <div className="surface">
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          Posição Atual no Ciclo
                        </div>
                        <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: 4 }}>
                          {(activeCycle.currentStepIndex % activeCycle.subjects.length) + 1}/
                          {activeCycle.subjects.length}
                        </div>
                      </div>
                    </div>

                    <div className="cycle-layout">
                      {/* Left: Sequence of subjects */}
                      <div className="surface">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 16,
                          }}
                        >
                          <h2 style={{ fontSize: "1.1rem", fontWeight: 700 }}>
                            Fila Contínua do Ciclo
                          </h2>
                          <span className="badge badge-blue">
                            Salvo automaticamente
                          </span>
                        </div>

                        <div style={{ display: "grid", gap: 10 }}>
                          {activeCycle.subjects.map((subj, idx) => {
                            const isCurrent =
                              idx ===
                              activeCycle.currentStepIndex %
                                activeCycle.subjects.length;
                            const acc =
                              subj.questionsTotal > 0
                                ? Math.round(
                                    (subj.questionsCorrect / subj.questionsTotal) *
                                      100
                                  )
                                : null;

                            return (
                              <div
                                key={subj.id}
                                className={`cycle-step ${
                                  isCurrent ? "is-current" : ""
                                }`}
                              >
                                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                  <div className="step-index">{idx + 1}</div>
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                                      {subj.name}{" "}
                                      {isCurrent && (
                                        <span className="badge badge-blue" style={{ marginLeft: 6 }}>
                                          Próximo Bloco
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: "0.8rem",
                                        color: "var(--text-secondary)",
                                        marginTop: 2,
                                      }}
                                    >
                                      Bloco: {subj.blockMinutes} min • Peso{" "}
                                      {subj.weight} • Concluídos:{" "}
                                      {subj.completedBlocks}x
                                    </div>
                                  </div>
                                </div>

                                <div style={{ textAlign: "right", minWidth: 110 }}>
                                  {acc !== null ? (
                                    <>
                                      <div
                                        className="mono"
                                        style={{
                                          fontSize: "0.85rem",
                                          fontWeight: 600,
                                          color:
                                            acc >= 75
                                              ? "var(--success)"
                                              : acc >= 60
                                              ? "var(--warning)"
                                              : "var(--danger)",
                                        }}
                                      >
                                        {acc}% ({subj.questionsCorrect}/{subj.questionsTotal})
                                      </div>
                                      <div className="progress-track" style={{ marginTop: 4 }}>
                                        <div
                                          className={`progress-fill ${
                                            acc >= 75 ? "success" : acc >= 60 ? "warning" : ""
                                          }`}
                                          style={{ width: `${acc}%` }}
                                        />
                                      </div>
                                    </>
                                  ) : (
                                    <span className="badge badge-slate">
                                      Sem questões
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right: Current Study Block & Timer */}
                      <div style={{ display: "grid", gap: 18 }}>
                        {currentSubject && (
                          <div className="surface">
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: 12,
                              }}
                            >
                              <span className="badge badge-blue">
                                Agora no Ciclo
                              </span>
                              <span className="mono" style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                                Meta: {currentSubject.blockMinutes} min
                              </span>
                            </div>

                            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: 6 }}>
                              {currentSubject.name}
                            </h3>

                            <div className="surface-muted" style={{ marginBottom: 16, textAlign: "center" }}>
                              <div
                                className="mono"
                                style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 10 }}
                              >
                                {formatTimer(timerSeconds)}
                              </div>
                              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                                <button
                                  type="button"
                                  className="btn btn-dark btn-sm"
                                  onClick={() => setTimerRunning((r) => !r)}
                                >
                                  {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                                  {timerRunning ? "Pausar" : "Iniciar Foco"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    setTimerRunning(false);
                                    setTimerSeconds(0);
                                  }}
                                >
                                  <RotateCcw size={14} />
                                  Zerar
                                </button>
                              </div>
                            </div>

                            <form onSubmit={handleAdvanceBlock}>
                              <div className="grid-3" style={{ gap: 10 }}>
                                <div className="field">
                                  <label>Minutos</label>
                                  <input
                                    className="input"
                                    type="number"
                                    min="5"
                                    max="480"
                                    value={logMinutes}
                                    onChange={(e) => setLogMinutes(e.target.value)}
                                  />
                                </div>
                                <div className="field">
                                  <label>Questões</label>
                                  <input
                                    className="input"
                                    type="number"
                                    min="0"
                                    value={logQDone}
                                    onChange={(e) => setLogQDone(e.target.value)}
                                  />
                                </div>
                                <div className="field">
                                  <label>Acertos</label>
                                  <input
                                    className="input"
                                    type="number"
                                    min="0"
                                    value={logQRight}
                                    onChange={(e) => setLogQRight(e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="field">
                                <label>Observações / Tópico estudado</label>
                                <input
                                  className="input"
                                  type="text"
                                  placeholder="Ex: Revisão de atos administrativos + bateria CESPE"
                                  value={logNotes}
                                  onChange={(e) => setLogNotes(e.target.value)}
                                />
                              </div>

                              <button
                                id="btn-complete-block"
                                type="submit"
                                className="btn btn-primary"
                                style={{ width: "100%" }}
                                disabled={submittingBlock}
                              >
                                <CheckCircle2 size={16} />
                                {submittingBlock
                                  ? "Salvando..."
                                  : "Concluir Bloco e Avançar Ciclo"}
                              </button>
                            </form>
                          </div>
                        )}

                        {activeCycle.studyLogs.length > 0 && (
                          <div className="surface">
                            <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 12 }}>
                              Últimos Blocos Registrados
                            </h3>
                            <div style={{ display: "grid", gap: 8 }}>
                              {activeCycle.studyLogs.slice(0, 5).map((log) => (
                                <div
                                  key={log.id}
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    fontSize: "0.84rem",
                                    paddingBottom: 8,
                                    borderBottom: "1px solid var(--border-light)",
                                  }}
                                >
                                  <div>
                                    <strong>{log.subjectName}</strong>
                                    {log.notes && (
                                      <div style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                                        {log.notes}
                                      </div>
                                    )}
                                  </div>
                                  <div className="mono" style={{ textAlign: "right", color: "var(--text-secondary)" }}>
                                    {log.minutesStudied}m • {log.questionsRight}/{log.questionsDone}q
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 2: CARREIRAS & BANCAS */}
            {activeTab === "careers" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Carreiras & Busca em Bancas</h1>
                    <p className="page-subtitle">
                      Consulte os últimos editais nos portais das bancas (Cebraspe, FGV, Vunesp, PCI) e gere seu ciclo base em 1 clique.
                    </p>
                  </div>
                </div>

                {bancaResults && (
                  <div className="surface" style={{ marginBottom: 22 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <h3 style={{ fontSize: "1.05rem", fontWeight: 700 }}>
                          Editais encontrados nas bancas
                        </h3>
                        <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                          Portais consultados: {bancaResults.portalsChecked.join(", ")} •{" "}
                          {bancaResults.liveCount} resultados ao vivo + referências oficiais
                        </p>
                      </div>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setBancaResults(null)}
                      >
                        Fechar
                      </button>
                    </div>

                    <div className="grid-2" style={{ gap: 12 }}>
                      {bancaResults.results.map((r, i) => (
                        <div key={i} className="surface-muted">
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                            <strong style={{ fontSize: "0.9rem" }}>{r.title}</strong>
                            <span
                              className={`badge ${
                                r.source === "live_scrape" ? "badge-green" : "badge-blue"
                              }`}
                            >
                              {r.banca} ({r.year})
                            </span>
                          </div>
                          {r.highlightSubjects.length > 0 && (
                            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 6 }}>
                              Foco: {r.highlightSubjects.join(" • ")}
                            </div>
                          )}
                          <div style={{ marginTop: 8 }}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--accent-primary)",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              Ver portal da banca <ExternalLink size={12} />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid-2">
                  {careers.map((career) => {
                    const bancas = JSON.parse(career.referenceBancas) as string[];
                    return (
                      <div key={career.id} className="surface">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 10,
                            marginBottom: 8,
                          }}
                        >
                          <span className="badge badge-slate">{career.category}</span>
                          <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            {career.subjects.length} matérias
                          </span>
                        </div>

                        <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: 6 }}>
                          {career.name}
                        </h2>
                        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: 10 }}>
                          {career.description}
                        </p>

                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 12 }}>
                          <strong>Editais Ref.:</strong> {career.lastEditalSummary}
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                          {bancas.map((b) => (
                            <span key={b} className="badge badge-blue">
                              {b}
                            </span>
                          ))}
                        </div>

                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleCreateCareerCycle(career.slug)}
                            disabled={creatingCycleSlug === career.slug}
                          >
                            {creatingCycleSlug === career.slug
                              ? "Gerando..."
                              : "Gerar Ciclo Base"}
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleSearchBancas(career.slug)}
                            disabled={searchingBancaSlug === career.slug}
                          >
                            <Search size={14} />
                            {searchingBancaSlug === career.slug
                              ? "Buscando nas bancas..."
                              : "Buscar Editais nas Bancas"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: MODO PÓS-EDITAL & REVISÃO */}
            {activeTab === "postedital" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Preparatório Pós-Edital & Revisão</h1>
                    <p className="page-subtitle">
                      Faça upload do edital (PDF ou texto), informe o cargo e gere um ciclo adaptado com cronograma de revisão (provas anteriores + questões inéditas no perfil da banca).
                    </p>
                  </div>
                </div>

                <div className="cycle-layout">
                  <div className="surface">
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 14 }}>
                      1. Enviar Edital e Cargo Alvo
                    </h2>

                    <form onSubmit={handleUploadEdital}>
                      <div className="field">
                        <label htmlFor="edital-cargo">Cargo desejado no edital</label>
                        <input
                          id="edital-cargo"
                          className="input"
                          type="text"
                          required
                          placeholder="Ex: Auditor Fiscal da Receita Estadual"
                          value={targetCargo}
                          onChange={(e) => setTargetCargo(e.target.value)}
                        />
                      </div>

                      <div className="grid-2" style={{ gap: 12 }}>
                        <div className="field">
                          <label htmlFor="edital-banca">Banca Organizadora (opcional)</label>
                          <select
                            id="edital-banca"
                            className="select"
                            value={editalBanca}
                            onChange={(e) => setEditalBanca(e.target.value)}
                          >
                            <option value="">Detectar automaticamente</option>
                            <option value="Cebraspe">Cebraspe (Certo/Errado)</option>
                            <option value="FGV">FGV</option>
                            <option value="Vunesp">Vunesp</option>
                            <option value="FCC">FCC</option>
                            <option value="IBFC">IBFC</option>
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="edital-date">Data prevista da prova</label>
                          <input
                            id="edital-date"
                            className="input"
                            type="date"
                            value={examDate}
                            onChange={(e) => setExamDate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="field">
                        <label htmlFor="edital-title">Nome do preparatório (opcional)</label>
                        <input
                          id="edital-title"
                          className="input"
                          type="text"
                          placeholder="Ex: Pós-Edital SEFAZ-RJ 2026"
                          value={editalTitle}
                          onChange={(e) => setEditalTitle(e.target.value)}
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="edital-file">Upload do Edital (PDF ou TXT)</label>
                        <input
                          id="edital-file"
                          className="input"
                          type="file"
                          accept=".pdf,.txt"
                          onChange={(e) =>
                            setEditalFile(e.target.files?.[0] || null)
                          }
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="edital-text">
                          Ou cole o conteúdo programático do cargo
                        </label>
                        <textarea
                          id="edital-text"
                          className="textarea"
                          rows={5}
                          placeholder="Cole aqui as matérias e tópicos do edital..."
                          value={editalText}
                          onChange={(e) => setEditalText(e.target.value)}
                        />
                      </div>

                      <button
                        id="btn-submit-edital"
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: "100%" }}
                        disabled={uploadingEdital}
                      >
                        <Sparkles size={16} />
                        {uploadingEdital
                          ? "Analisando Edital e Gerando Revisões..."
                          : "Adequar Ciclo e Gerar Cronograma de Revisão"}
                      </button>
                    </form>
                  </div>

                  {/* Revision Schedule */}
                  <div className="surface">
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 6 }}>
                      2. Cronograma de Revisão Pós-Edital
                    </h2>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: 16 }}>
                      Sessões com questões de provas anteriores e questões inéditas no perfil da banca.
                    </p>

                    {!activeCycle || activeCycle.revisions.length === 0 ? (
                      <div className="surface-muted" style={{ textAlign: "center", padding: 32 }}>
                        <Clock size={28} color="var(--text-muted)" style={{ marginBottom: 8 }} />
                        <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                          Envie um edital ao lado para gerar automaticamente seu cronograma de revisão pós-edital.
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: "grid", gap: 10 }}>
                        {activeCycle.revisions.map((rev) => (
                          <div
                            key={rev.id}
                            className="surface-muted"
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 12,
                            }}
                          >
                            <div>
                              <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}>
                                <span
                                  className={`badge ${
                                    rev.revisionType === "QUESTOES_INEDITAS"
                                      ? "badge-amber"
                                      : rev.revisionType === "PROVAS_ANTERIORES"
                                      ? "badge-blue"
                                      : "badge-green"
                                  }`}
                                >
                                  {rev.revisionType === "QUESTOES_INEDITAS"
                                    ? "Inéditas Banca"
                                    : rev.revisionType === "PROVAS_ANTERIORES"
                                    ? "Provas Anteriores"
                                    : "Mista (Anterior + Inédita)"}
                                </span>
                                <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                                  {new Date(rev.scheduledDate).toLocaleDateString("pt-BR")}
                                </span>
                              </div>
                              <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                                {rev.subjectName}
                              </div>
                              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                                Banca: {rev.bancaProfile} • {rev.topicName}
                              </div>
                            </div>

                            {rev.status === "COMPLETED" ? (
                              <span className="badge badge-green">
                                Concluída ({rev.scorePercent ?? 100}%)
                              </span>
                            ) : (
                              <button
                                className="btn btn-dark btn-sm"
                                onClick={() => {
                                  setActiveRevision(rev);
                                  setRevisionAnswers({});
                                  setRevisionResult(null);
                                }}
                              >
                                Resolver
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: IMPORTAR CADERNOS (TEC / QCONCURSOS / PDF) */}
            {activeTab === "notebooks" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Importar Cadernos de Questões</h1>
                    <p className="page-subtitle">
                      Importe cadernos do Tec Concursos, QConcursos, PDF, CSV, Excel ou JSON (resolvidos ou não) para atualizar sua evolução e prioridades no ciclo.
                    </p>
                  </div>
                </div>

                {recommendations.length > 0 && (
                  <div className="alert alert-info">
                    <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Indicações de Estudo Atualizadas:</strong>
                      <ul style={{ marginTop: 6, paddingLeft: 18 }}>
                        {recommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="cycle-layout">
                  <div className="surface">
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 14 }}>
                      Importar Novo Caderno
                    </h2>
                    <form onSubmit={handleImportNotebook}>
                      <div className="grid-2" style={{ gap: 12 }}>
                        <div className="field">
                          <label htmlFor="nb-title">Nome do caderno</label>
                          <input
                            id="nb-title"
                            className="input"
                            type="text"
                            required
                            placeholder="Ex: Caderno Direito Tributário FGV"
                            value={nbTitle}
                            onChange={(e) => setNbTitle(e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="nb-platform">Plataforma de origem</label>
                          <select
                            id="nb-platform"
                            className="select"
                            value={nbPlatform}
                            onChange={(e) => setNbPlatform(e.target.value)}
                          >
                            <option value="Tec Concursos">Tec Concursos</option>
                            <option value="QConcursos">QConcursos</option>
                            <option value="PDF">Caderno em PDF</option>
                            <option value="CSV/Excel">Planilha CSV / Excel</option>
                          </select>
                        </div>
                      </div>

                      <div className="field">
                        <label htmlFor="nb-file">
                          Arquivo do Caderno (.pdf, .csv, .xlsx, .json, .txt)
                        </label>
                        <input
                          id="nb-file"
                          className="input"
                          type="file"
                          accept=".pdf,.csv,.xlsx,.xls,.json,.txt"
                          onChange={(e) => setNbFile(e.target.files?.[0] || null)}
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="nb-text">
                          Ou cole as questões / resumo exportado
                        </label>
                        <textarea
                          id="nb-text"
                          className="textarea"
                          rows={6}
                          placeholder={`Exemplo:\nQ2849102 - Direito Constitucional - Cebraspe - 2024 - Acertou\nQ2849103 - Direito Penal - Cebraspe - 2024 - Errou`}
                          value={nbRawText}
                          onChange={(e) => setNbRawText(e.target.value)}
                        />
                      </div>

                      <button
                        id="btn-import-notebook"
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: "100%" }}
                        disabled={importingNb}
                      >
                        <FileText size={16} />
                        {importingNb
                          ? "Processando Caderno..."
                          : "Importar e Recalcular Evolução"}
                      </button>
                    </form>
                  </div>

                  <div className="surface">
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 14 }}>
                      Cadernos Importados ({notebooks.length})
                    </h2>

                    {notebooks.length === 0 ? (
                      <div className="surface-muted" style={{ textAlign: "center", padding: 32 }}>
                        Nenhum caderno importado ainda.
                      </div>
                    ) : (
                      <div style={{ display: "grid", gap: 10 }}>
                        {notebooks.map((nb) => {
                          const resolved = nb.correctCount + nb.wrongCount;
                          const pct =
                            resolved > 0
                              ? Math.round((nb.correctCount / resolved) * 100)
                              : null;
                          return (
                            <div key={nb.id} className="surface-muted">
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
                                <strong>{nb.title}</strong>
                                <span className="badge badge-blue">
                                  {nb.sourcePlatform}
                                </span>
                              </div>
                              <div
                                className="mono"
                                style={{
                                  fontSize: "0.8rem",
                                  color: "var(--text-secondary)",
                                  marginTop: 6,
                                }}
                              >
                                Total: {nb.totalQuestions} • Acertos:{" "}
                                {nb.correctCount} • Erros: {nb.wrongCount} •
                                Pendentes: {nb.unansweredCount}
                                {pct !== null && ` • Aproveitamento: ${pct}%`}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: SEGURANÇA CIBERNÉTICA */}
            {activeTab === "security" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Segurança Cibernética & Auditoria</h1>
                    <p className="page-subtitle">
                      Proteção da sua conta, integridade do seu progresso e registro de eventos de acesso.
                    </p>
                  </div>
                </div>

                <div className="grid-3" style={{ marginBottom: 22 }}>
                  <div className="surface">
                    <ShieldCheck size={22} color="var(--success)" style={{ marginBottom: 8 }} />
                    <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>
                      Senhas com Hash bcrypt
                    </h3>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                      Fator de custo 12 com salt individual. Nenhuma senha é armazenada em texto puro.
                    </p>
                  </div>
                  <div className="surface">
                    <ShieldCheck size={22} color="var(--accent-primary)" style={{ marginBottom: 8 }} />
                    <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>
                      Sessão JWT HttpOnly
                    </h3>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                      Tokens assinados (HS256) inacessíveis via JavaScript, protegendo contra ataques XSS.
                    </p>
                  </div>
                  <div className="surface">
                    <AlertTriangle size={22} color="var(--warning)" style={{ marginBottom: 8 }} />
                    <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>
                      Proteção Anti-Força Bruta
                    </h3>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                      Rate limiting por IP e bloqueio automático por 15 minutos após 5 tentativas falhas.
                    </p>
                  </div>
                </div>

                <div className="surface">
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 14 }}>
                    Trilha de Auditoria da Conta
                  </h2>
                  <div style={{ display: "grid", gap: 8 }}>
                    {securityLogs.map((log) => (
                      <div
                        key={log.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          background: "var(--bg-subtle)",
                          borderRadius: 8,
                          fontSize: "0.84rem",
                        }}
                      >
                        <div>
                          <span className="badge badge-slate" style={{ marginRight: 8 }}>
                            {log.event}
                          </span>
                          <span>{log.details}</span>
                        </div>
                        <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {log.ipAddress} •{" "}
                          {new Date(log.createdAt).toLocaleString("pt-BR")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL DE REVISÃO PÓS-EDITAL */}
      {activeRevision && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <div>
                <span className="badge badge-amber" style={{ marginBottom: 4 }}>
                  Perfil {activeRevision.bancaProfile}
                </span>
                <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                  Revisão: {activeRevision.subjectName}
                </h3>
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setActiveRevision(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitRevision}>
              {(
                JSON.parse(activeRevision.questionsPayload) as RevisionQuestion[]
              ).map((q, idx) => (
                <div
                  key={q.id}
                  className="surface-muted"
                  style={{ marginBottom: 14 }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <span
                      className={`badge ${
                        q.origin === "INEDITO_BANCA"
                          ? "badge-amber"
                          : "badge-blue"
                      }`}
                    >
                      {q.origin === "INEDITO_BANCA"
                        ? "Questão Inédita (Perfil Banca)"
                        : "Prova Anterior"}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {q.examRef}
                    </span>
                  </div>

                  <p style={{ fontSize: "0.92rem", fontWeight: 500, marginBottom: 10 }}>
                    {idx + 1}. {q.statement}
                  </p>

                  <div style={{ display: "grid", gap: 6 }}>
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 10px",
                          background: "#fff",
                          borderRadius: 6,
                          border: "1px solid var(--border-light)",
                          cursor: "pointer",
                          fontSize: "0.86rem",
                        }}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={revisionAnswers[q.id] === opt}
                          onChange={() =>
                            setRevisionAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt,
                            }))
                          }
                          required
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>

                  {revisionResult && (
                    <div
                      className={`alert ${
                        revisionAnswers[q.id] === q.correctAnswer
                          ? "alert-success"
                          : "alert-error"
                      }`}
                      style={{ marginTop: 10, marginBottom: 0 }}
                    >
                      <div>
                        <strong>
                          Gabarito: {q.correctAnswer}
                        </strong>
                        <div style={{ marginTop: 2 }}>{q.explanation}</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {revisionResult ? (
                <div className="alert alert-info">
                  Revisão concluída! Aproveitamento: {revisionResult.correct}/
                  {revisionResult.total} ({revisionResult.scorePercent}%).
                </div>
              ) : (
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                >
                  Finalizar Revisão e Salvar Desempenho
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
