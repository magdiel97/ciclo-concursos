"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpenCheck,
  FileUp,
  Layers,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  LogOut,
  Clock,
  Target,
  AlertTriangle,
  Sparkles,
  FileText,
  X,
  BarChart3,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { AuthUser } from "./AuthGate";
import OnboardingWizard from "./OnboardingWizard";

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
  proficiencyLevel: number;
  customPriority: number;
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
  careerSlugs: string | null;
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

interface CareerAdherence {
  slug: string;
  name: string;
  adherencePercent: number;
  matchedSubjects: number;
  totalSubjects: number;
}

interface ImportedQuestionItem {
  id: string;
  externalCode: string | null;
  subjectName: string;
  statement: string;
  status: string;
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
  questions?: ImportedQuestionItem[];
}

interface SecurityLogItem {
  id: string;
  event: string;
  ipAddress: string | null;
  details: string | null;
  createdAt: string;
}

type TabId = "today" | "dashboard" | "postedital" | "security";

interface StudyWorkspaceProps {
  user: AuthUser;
  onLogout: () => void;
}

export default function StudyWorkspace({
  user,
  onLogout,
}: StudyWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [cycles, setCycles] = useState<StudyCycle[]>([]);
  const [careers, setCareers] = useState<CareerTemplate[]>([]);
  const [adherence, setAdherence] = useState<CareerAdherence[]>([]);
  const [notebooks, setNotebooks] = useState<NotebookItem[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLogItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [showWizard, setShowWizard] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // Study timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [studyMode, setStudyMode] = useState<"platform" | "external">(
    "platform"
  );

  // Advance block form
  const [logMinutes, setLogMinutes] = useState("60");
  const [logQDone, setLogQDone] = useState("15");
  const [logQRight, setLogQRight] = useState("12");
  const [logNotes, setLogNotes] = useState("");
  const [externalNbFile, setExternalNbFile] = useState<File | null>(null);
  const [submittingBlock, setSubmittingBlock] = useState(false);

  // Post-edital form (with cargo detection)
  const [editalFile, setEditalFile] = useState<File | null>(null);
  const [editalText, setEditalText] = useState("");
  const [detectedCargos, setDetectedCargos] = useState<string[]>([]);
  const [targetCargo, setTargetCargo] = useState("");
  const [editalBanca, setEditalBanca] = useState("");
  const [examDate, setExamDate] = useState("");
  const [inspectingEdital, setInspectingEdital] = useState(false);
  const [uploadingEdital, setUploadingEdital] = useState(false);

  // Revision modal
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

  // Account deletion state
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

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
        setAdherence(d.careerAdherence || []);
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

  // Calculate today's planned subjects based on user.dailyStudyHours
  const dailyMinutesBudget = Math.round((user.dailyStudyHours || 3) * 60);
  const todaysSubjects: CycleSubject[] = [];
  if (activeCycle && activeCycle.subjects.length > 0) {
    let accMin = 0;
    for (let i = 0; i < activeCycle.subjects.length; i++) {
      const idx =
        (activeCycle.currentStepIndex + i) % activeCycle.subjects.length;
      const subj = activeCycle.subjects[idx];
      todaysSubjects.push(subj);
      accMin += subj.blockMinutes;
      if (accMin >= dailyMinutesBudget || todaysSubjects.length >= 4) break;
    }
  }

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

  async function handleChangeTodaySubject(subjectId: string) {
    if (!activeCycle) return;
    const res = await fetch(`/api/cycles/${activeCycle.id}/advance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jumpToSubjectId: subjectId }),
    });
    const data = await res.json();
    if (res.ok) {
      setCycles((prev) =>
        prev.map((c) => (c.id === data.cycle.id ? data.cycle : c))
      );
      setFeedback({
        type: "info",
        text: "Matéria do dia alterada no ciclo.",
      });
    }
  }

  async function handlePriorityAdjust(
    subjectId: string,
    customPriority: number
  ) {
    if (!activeCycle) return;
    const res = await fetch(`/api/cycles/${activeCycle.id}/advance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updatePriority: { subjectId, customPriority },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCycles((prev) =>
        prev.map((c) => (c.id === data.cycle.id ? data.cycle : c))
      );
    }
  }

  async function handleAdvanceBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCycle || !currentSubject) return;
    setSubmittingBlock(true);
    setFeedback(null);

    try {
      // If external platform study with attached resolution notebook, import it first!
      if (studyMode === "external" && externalNbFile) {
        const fd = new FormData();
        fd.append("file", externalNbFile);
        fd.append("title", `Resoluções - ${currentSubject.name}`);
        fd.append("sourcePlatform", "Tec Concursos");
        await fetch("/api/notebooks/import", { method: "POST", body: fd });
      }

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

      await loadAll();
      setTimerRunning(false);
      setTimerSeconds(0);
      setLogNotes("");
      setExternalNbFile(null);
      setFeedback({
        type: "success",
        text: `Estudo de ${currentSubject.name} registrado! Avançando no ciclo.`,
      });
    } finally {
      setSubmittingBlock(false);
    }
  }

  async function handleInspectEdital(file: File | null) {
    if (!file) return;
    setInspectingEdital(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/edital/inspect", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        setDetectedCargos(data.detectedCargos || []);
        if (data.bancaDetected && !editalBanca) {
          setEditalBanca(data.bancaDetected);
        }
        if (data.detectedCargos?.length > 0) {
          setTargetCargo(data.detectedCargos[0]);
        }
      }
    } finally {
      setInspectingEdital(false);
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
      setDetectedCargos([]);
      setFeedback({
        type: "success",
        text: `Pós-Edital gerado com ${data.cycle.subjects.length} matérias do conteúdo programático e ${data.cycle.revisions.length} sessões de revisão!`,
      });
    } finally {
      setUploadingEdital(false);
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
        text: `Caderno "${data.notebook.title}" importado (${data.notebook.totalQuestions} questões). Prioridades recalculadas!`,
      });
    } finally {
      setImportingNb(false);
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

  async function handleSwitchCycle(cycleId: string) {
    const res = await fetch(`/api/cycles/${cycleId}/advance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activateOnly: true }),
    });
    if (res.ok) {
      await loadAll();
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeletingAccount(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: deletePassword,
          confirmation: deleteConfirmText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error });
        return;
      }
      onLogout();
    } finally {
      setDeletingAccount(false);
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
              id="nav-today"
              className={`nav-tab ${activeTab === "today" ? "active" : ""}`}
              onClick={() => {
                setShowWizard(false);
                setActiveTab("today");
              }}
            >
              <Target size={16} />
              Estudo de Hoje
            </button>
            <button
              id="nav-dashboard"
              className={`nav-tab ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => {
                setShowWizard(false);
                setActiveTab("dashboard");
              }}
            >
              <BarChart3 size={16} />
              Desempenho & Aderência
            </button>
            <button
              id="nav-postedital"
              className={`nav-tab ${activeTab === "postedital" ? "active" : ""}`}
              onClick={() => {
                setShowWizard(false);
                setActiveTab("postedital");
              }}
            >
              <FileUp size={16} />
              Pós-Edital & Cadernos
            </button>
            <button
              id="nav-security"
              className={`nav-tab ${activeTab === "security" ? "active" : ""}`}
              onClick={() => {
                setShowWizard(false);
                setActiveTab("security");
              }}
            >
              <ShieldCheck size={16} />
              Conta & Segurança
            </button>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setShowWizard(true)}
            >
              <Plus size={14} />
              Novo Ciclo
            </button>
            <button
              id="btn-logout"
              className="btn btn-outline btn-sm"
              onClick={onLogout}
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
            Carregando...
          </div>
        ) : showWizard || !activeCycle ? (
          <OnboardingWizard
            careers={careers}
            onComplete={async () => {
              setShowWizard(false);
              await loadAll();
              setActiveTab("today");
            }}
            onCancel={activeCycle ? () => setShowWizard(false) : undefined}
          />
        ) : (
          <>
            {/* TAB 1: MINIMALIST TODAY / CYCLE */}
            {activeTab === "today" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">
                      Bem-vindo(a), {user.name}!
                    </h1>
                    <p className="page-subtitle">
                      {activeCycle.title} • {activeCycle.totalHoursStudied.toFixed(1)}h estudadas
                    </p>
                  </div>

                  {cycles.length > 1 && (
                    <select
                      className="select"
                      style={{ width: "auto" }}
                      value={activeCycle.id}
                      onChange={(e) => handleSwitchCycle(e.target.value)}
                    >
                      {cycles.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Matérias de Estudo do Dia */}
                <div className="surface" style={{ marginBottom: 20 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <h2 style={{ fontSize: "1.05rem", fontWeight: 700 }}>
                        Matérias de Estudo do Dia (Meta: {user.dailyStudyHours}h)
                      </h2>
                    </div>
                    {currentSubject && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <RefreshCw size={14} color="var(--text-muted)" />
                        <select
                          aria-label="Alterar matéria do dia"
                          className="select"
                          style={{ width: "auto", padding: "6px 10px", fontSize: "0.82rem" }}
                          value={currentSubject.id}
                          onChange={(e) => handleChangeTodaySubject(e.target.value)}
                        >
                          {activeCycle.subjects.map((s) => (
                            <option key={s.id} value={s.id}>
                              Alterar para: {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid-3" style={{ gap: 12 }}>
                    {todaysSubjects.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleChangeTodaySubject(s.id)}
                        style={{
                          textAlign: "left",
                          padding: "12px 14px",
                          borderRadius: 10,
                          border:
                            idx === 0
                              ? "2px solid var(--accent-primary)"
                              : "1px solid var(--border-light)",
                          background: idx === 0 ? "var(--accent-soft)" : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span className={`badge ${idx === 0 ? "badge-blue" : "badge-slate"}`}>
                            {idx === 0 ? "Em foco agora" : `Na sequência`}
                          </span>
                          <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            {s.blockMinutes} min
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>
                          {s.name}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="cycle-layout">
                  {/* Left: Cycle subjects with priority controls */}
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 14 }}>
                      Ciclo Completo ({activeCycle.subjects.length} matérias)
                    </h2>
                    <div style={{ display: "grid", gap: 10 }}>
                      {activeCycle.subjects.map((subj, idx) => {
                        const isCurrent = subj.id === currentSubject?.id;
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
                            className={`cycle-step ${isCurrent ? "is-current" : ""}`}
                          >
                            <div>
                              <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                                {idx + 1}. {subj.name}
                              </div>
                              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 2 }}>
                                Nível {subj.proficiencyLevel}/5 •{" "}
                                {acc !== null
                                  ? `${acc}% acerto (${subj.questionsCorrect}/${subj.questionsTotal})`
                                  : "Sem questões importadas"}
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <select
                                aria-label={`Prioridade de ${subj.name}`}
                                className="select"
                                style={{ width: "auto", padding: "4px 8px", fontSize: "0.76rem" }}
                                value={subj.customPriority}
                                onChange={(e) =>
                                  handlePriorityAdjust(subj.id, Number(e.target.value))
                                }
                              >
                                <option value={1}>Priorizar (+)</option>
                                <option value={0}>Padrão</option>
                                <option value={-1}>Menor peso (-)</option>
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Minimalist Study Runner */}
                  {currentSubject && (
                    <div className="surface">
                      <span className="badge badge-blue" style={{ marginBottom: 8 }}>
                        Estudo Atual
                      </span>
                      <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: 12 }}>
                        {currentSubject.name}
                      </h3>

                      <div className="surface-muted" style={{ textAlign: "center", marginBottom: 16 }}>
                        <div className="mono" style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 10 }}>
                          {formatTimer(timerSeconds)}
                        </div>
                        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                          <button
                            type="button"
                            className="btn btn-dark btn-sm"
                            onClick={() => setTimerRunning((r) => !r)}
                          >
                            {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                            {timerRunning ? "Pausar" : "Iniciar Estudo"}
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
                          </button>
                        </div>
                      </div>

                      {/* Choice: Study inside platform OR external platform */}
                      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            studyMode === "platform" ? "btn-primary" : "btn-outline"
                          }`}
                          style={{ flex: 1 }}
                          onClick={() => setStudyMode("platform")}
                        >
                          Estudar na Plataforma
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            studyMode === "external" ? "btn-primary" : "btn-outline"
                          }`}
                          style={{ flex: 1 }}
                          onClick={() => setStudyMode("external")}
                        >
                          Outra Plataforma
                        </button>
                      </div>

                      <form onSubmit={handleAdvanceBlock}>
                        {studyMode === "external" && (
                          <div className="field">
                            <label>
                              Anexar caderno de resoluções (Tec/QConcursos/PDF) para validar evolução
                            </label>
                            <input
                              className="input"
                              type="file"
                              accept=".pdf,.csv,.xlsx,.json,.txt"
                              onChange={(e) =>
                                setExternalNbFile(e.target.files?.[0] || null)
                              }
                            />
                          </div>
                        )}

                        <div className="grid-3" style={{ gap: 10 }}>
                          <div className="field">
                            <label>Minutos</label>
                            <input
                              className="input"
                              type="number"
                              min="5"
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
                          <label>Anotações do bloco</label>
                          <input
                            className="input"
                            type="text"
                            placeholder="Tópico estudado..."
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
                            : "Concluir Bloco e Avançar"}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: DASHBOARD DE DESEMPENHO & ADERÊNCIA */}
            {activeTab === "dashboard" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Desempenho & Aderência</h1>
                    <p className="page-subtitle">
                      Nível por matéria, horas acumuladas e carreira com maior aderência aos seus estudos.
                    </p>
                  </div>
                </div>

                <div className="grid-stats">
                  <div className="surface">
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Horas de Estudo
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
                      Acerto Geral
                    </div>
                    <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: 4 }}>
                      {overallAccuracy}%
                    </div>
                  </div>
                  <div className="surface">
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Carreira Mais Aderente
                    </div>
                    <div style={{ fontSize: "1.05rem", fontWeight: 700, marginTop: 6, color: "var(--accent-primary)" }}>
                      {adherence[0]?.name || "Em cálculo"}
                    </div>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 14 }}>
                      Nível do Candidato por Matéria
                    </h2>
                    <div style={{ display: "grid", gap: 12 }}>
                      {activeCycle.subjects.map((s) => {
                        const acc =
                          s.questionsTotal > 0
                            ? Math.round((s.questionsCorrect / s.questionsTotal) * 100)
                            : s.proficiencyLevel * 20;
                        return (
                          <div key={s.id}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", marginBottom: 4 }}>
                              <strong>{s.name}</strong>
                              <span className="mono">
                                Nível {s.proficiencyLevel}/5 • {acc}%
                              </span>
                            </div>
                            <div className="progress-track">
                              <div
                                className={`progress-fill ${
                                  acc >= 75 ? "success" : acc >= 55 ? "warning" : ""
                                }`}
                                style={{ width: `${acc}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 14 }}>
                      Ranking de Aderência às Carreiras
                    </h2>
                    <div style={{ display: "grid", gap: 12 }}>
                      {adherence.map((a, idx) => (
                        <div key={a.slug} className="surface-muted">
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                            <strong style={{ fontSize: "0.9rem" }}>
                              {idx + 1}. {a.name}
                            </strong>
                            <span className="badge badge-blue">
                              {a.adherencePercent}% aderência
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill success"
                              style={{ width: `${a.adherencePercent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PÓS-EDITAL & CADERNOS */}
            {activeTab === "postedital" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Pós-Edital, Revisões & Cadernos</h1>
                    <p className="page-subtitle">
                      Suba um edital selecionando o cargo exato ou importe cadernos (Tec Concursos, QConcursos, PDF, CSV, Excel).
                    </p>
                  </div>
                </div>

                {recommendations.length > 0 && (
                  <div className="alert alert-info">
                    <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Indicações de Estudo:</strong>
                      <ul style={{ marginTop: 4, paddingLeft: 18 }}>
                        {recommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="grid-2" style={{ marginBottom: 22 }}>
                  {/* Upload Edital */}
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 12 }}>
                      Upload de Edital (Pós-Edital)
                    </h2>
                    <form onSubmit={handleUploadEdital}>
                      <div className="field">
                        <label>1. Arquivo do Edital (PDF ou TXT)</label>
                        <input
                          className="input"
                          type="file"
                          accept=".pdf,.txt"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setEditalFile(f);
                            if (f) handleInspectEdital(f);
                          }}
                        />
                      </div>

                      {inspectingEdital && (
                        <div style={{ fontSize: "0.82rem", color: "var(--accent-primary)", marginBottom: 10 }}>
                          Identificando cargos disponíveis no edital...
                        </div>
                      )}

                      {detectedCargos.length > 0 && (
                        <div className="field">
                          <label>2. Selecione o Cargo encontrado no Edital</label>
                          <select
                            className="select"
                            value={targetCargo}
                            onChange={(e) => setTargetCargo(e.target.value)}
                          >
                            {detectedCargos.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="field">
                        <label>Cargo Alvo (confirme exatamente como no edital)</label>
                        <input
                          className="input"
                          type="text"
                          required
                          placeholder="Ex: Técnico Administrativo"
                          value={targetCargo}
                          onChange={(e) => setTargetCargo(e.target.value)}
                        />
                      </div>

                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label>Banca</label>
                          <input
                            className="input"
                            type="text"
                            placeholder="Auto (FCC, Cebraspe...)"
                            value={editalBanca}
                            onChange={(e) => setEditalBanca(e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>Data da Prova</label>
                          <input
                            className="input"
                            type="date"
                            value={examDate}
                            onChange={(e) => setExamDate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="field">
                        <label>Ou cole o conteúdo programático</label>
                        <textarea
                          className="textarea"
                          rows={3}
                          value={editalText}
                          onChange={(e) => setEditalText(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: "100%" }}
                        disabled={uploadingEdital}
                      >
                        <Sparkles size={16} />
                        {uploadingEdital ? "Processando..." : "Adequar Ciclo ao Edital"}
                      </button>
                    </form>
                  </div>

                  {/* Import Notebook */}
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 12 }}>
                      Importar Caderno de Questões
                    </h2>
                    <form onSubmit={handleImportNotebook}>
                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label>Nome do Caderno</label>
                          <input
                            className="input"
                            type="text"
                            required
                            placeholder="Ex: Caderno AFO FCC"
                            value={nbTitle}
                            onChange={(e) => setNbTitle(e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>Plataforma</label>
                          <select
                            className="select"
                            value={nbPlatform}
                            onChange={(e) => setNbPlatform(e.target.value)}
                          >
                            <option value="Tec Concursos">Tec Concursos</option>
                            <option value="QConcursos">QConcursos</option>
                            <option value="PDF">PDF</option>
                            <option value="CSV/Excel">CSV / Excel</option>
                          </select>
                        </div>
                      </div>

                      <div className="field">
                        <label>Arquivo (.pdf, .csv, .xlsx, .json, .txt)</label>
                        <input
                          className="input"
                          type="file"
                          accept=".pdf,.csv,.xlsx,.xls,.json,.txt"
                          onChange={(e) => setNbFile(e.target.files?.[0] || null)}
                        />
                      </div>

                      <div className="field">
                        <label>Ou cole as questões</label>
                        <textarea
                          className="textarea"
                          rows={4}
                          value={nbRawText}
                          onChange={(e) => setNbRawText(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn btn-dark"
                        style={{ width: "100%" }}
                        disabled={importingNb}
                      >
                        <FileText size={16} />
                        {importingNb ? "Importando..." : "Importar Caderno"}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Revisions */}
                {activeCycle.revisions.length > 0 && (
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 12 }}>
                      Cronograma de Revisão Pós-Edital (Provas Anteriores & Inéditas)
                    </h2>
                    <div className="grid-2" style={{ gap: 10 }}>
                      {activeCycle.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="surface-muted"
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div>
                            <span className="badge badge-amber" style={{ marginBottom: 4 }}>
                              {rev.revisionType === "QUESTOES_INEDITAS"
                                ? "Inéditas Banca"
                                : rev.revisionType === "PROVAS_ANTERIORES"
                                ? "Provas Anteriores"
                                : "Mista"}
                            </span>
                            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                              {rev.subjectName}
                            </div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                              Banca {rev.bancaProfile} •{" "}
                              {new Date(rev.scheduledDate).toLocaleDateString("pt-BR")}
                            </div>
                          </div>

                          {rev.status === "COMPLETED" ? (
                            <span className="badge badge-green">
                              {rev.scorePercent ?? 100}%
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
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: CONTA, SEGURANÇA & EXCLUSÃO PERMANENTE */}
            {activeTab === "security" && (
              <div>
                <div className="page-header">
                  <div>
                    <h1 className="page-title">Conta & Segurança Cibernética</h1>
                    <p className="page-subtitle">
                      Auditoria de acessos, proteção da conta e exclusão definitiva.
                    </p>
                  </div>
                </div>

                <div className="grid-2" style={{ marginBottom: 22 }}>
                  <div className="surface">
                    <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: 12 }}>
                      Trilha de Auditoria
                    </h2>
                    <div style={{ display: "grid", gap: 8 }}>
                      {securityLogs.map((log) => (
                        <div
                          key={log.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            padding: "8px 10px",
                            background: "var(--bg-subtle)",
                            borderRadius: 6,
                            fontSize: "0.8rem",
                          }}
                        >
                          <div>
                            <span className="badge badge-slate" style={{ marginRight: 6 }}>
                              {log.event}
                            </span>
                            <span>{log.details}</span>
                          </div>
                          <span className="mono" style={{ color: "var(--text-muted)" }}>
                            {new Date(log.createdAt).toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Permanent Account Deletion */}
                  <div className="surface" style={{ borderColor: "#fecaca" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--danger)", marginBottom: 8 }}>
                      <Trash2 size={18} />
                      <h2 style={{ fontSize: "1.05rem", fontWeight: 700 }}>
                        Exclusão Definitiva e Permanente
                      </h2>
                    </div>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: 14 }}>
                      Esta ação apaga permanentemente sua conta, ciclos de estudo,
                      cadernos importados, revisões e logs de segurança. Não pode
                      ser desfeita.
                    </p>
                    <form onSubmit={handleDeleteAccount}>
                      <div className="field">
                        <label>Digite EXCLUIR para confirmar</label>
                        <input
                          className="input"
                          type="text"
                          required
                          placeholder="EXCLUIR"
                          value={deleteConfirmText}
                          onChange={(e) => setDeleteConfirmText(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Sua senha atual</label>
                        <input
                          className="input"
                          type="password"
                          required
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn"
                        style={{
                          width: "100%",
                          background: "var(--danger)",
                          color: "#fff",
                        }}
                        disabled={deletingAccount}
                      >
                        {deletingAccount
                          ? "Excluindo permanentemente..."
                          : "Excluir Minha Conta Definitivamente"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL DE REVISÃO */}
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
              <h3 style={{ fontSize: "1.15rem", fontWeight: 700 }}>
                Revisão: {activeRevision.subjectName} ({activeRevision.bancaProfile})
              </h3>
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
                <div key={q.id} className="surface-muted" style={{ marginBottom: 12 }}>
                  <p style={{ fontSize: "0.9rem", fontWeight: 500, marginBottom: 8 }}>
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
                          fontSize: "0.85rem",
                        }}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={revisionAnswers[q.id] === opt}
                          onChange={() =>
                            setRevisionAnswers((p) => ({ ...p, [q.id]: opt }))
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
                      style={{ marginTop: 8, marginBottom: 0 }}
                    >
                      <strong>Gabarito: {q.correctAnswer}</strong> — {q.explanation}
                    </div>
                  )}
                </div>
              ))}

              {revisionResult ? (
                <div className="alert alert-info">
                  Aproveitamento: {revisionResult.correct}/{revisionResult.total} (
                  {revisionResult.scorePercent}%).
                </div>
              ) : (
                <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                  Finalizar Revisão
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
