"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  FileUp,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

interface CareerOption {
  id: string;
  slug: string;
  name: string;
  category: string;
  lastEditalSummary: string;
  subjects: {
    name: string;
    weight: number;
  }[];
}

interface OnboardingWizardProps {
  careers: CareerOption[];
  onComplete: () => void;
  onCancel?: () => void;
}

export default function OnboardingWizard({
  careers,
  onComplete,
  onCancel,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [proficiencies, setProficiencies] = useState<Record<string, number>>(
    {}
  );
  const [customPriorities, setCustomPriorities] = useState<
    Record<string, number>
  >({});

  // Optional notebook upload during proficiency step
  const [nbFile, setNbFile] = useState<File | null>(null);
  const [nbInfo, setNbInfo] = useState<string | null>(null);

  // Post-edital state
  const [isPostEdital, setIsPostEdital] = useState(false);
  const [editalFile, setEditalFile] = useState<File | null>(null);
  const [editalText, setEditalText] = useState("");
  const [detectedCargos, setDetectedCargos] = useState<string[]>([]);
  const [detectedBanca, setDetectedBanca] = useState("");
  const [selectedCargo, setSelectedCargo] = useState("");
  const [examDate, setExamDate] = useState("");
  const [inspecting, setInspecting] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute merged subject list preview from selected careers
  const mergedSubjectsMap = new Map<string, { name: string; weight: number }>();
  for (const slug of selectedSlugs) {
    const c = careers.find((x) => x.slug === slug);
    if (!c) continue;
    for (const s of c.subjects) {
      const key = s.name.toLowerCase();
      const prev = mergedSubjectsMap.get(key);
      if (prev) {
        prev.weight = Math.min(3, Math.max(prev.weight, s.weight) + 0.25);
      } else {
        mergedSubjectsMap.set(key, { name: s.name, weight: s.weight });
      }
    }
  }
  const mergedSubjects = Array.from(mergedSubjectsMap.values()).sort(
    (a, b) => b.weight - a.weight
  );

  function toggleCareer(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function handleInspectEdital(file: File | null, text: string) {
    if (!file && text.trim().length < 20) return;
    setInspecting(true);
    setError(null);
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      if (text) fd.append("editalText", text);
      const res = await fetch("/api/edital/inspect", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        setDetectedCargos(data.detectedCargos || []);
        setDetectedBanca(data.bancaDetected || "");
        if (data.detectedCargos?.length > 0 && !selectedCargo) {
          setSelectedCargo(data.detectedCargos[0]);
        }
      }
    } finally {
      setInspecting(false);
    }
  }

  async function handleImportProficiencyNotebook(file: File) {
    setNbFile(file);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", `Avaliação Inicial - ${file.name}`);
    fd.append("sourcePlatform", "Tec Concursos");
    const res = await fetch("/api/notebooks/import", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (res.ok && data.notebook) {
      const nb = data.notebook;
      const pct =
        nb.correctCount + nb.wrongCount > 0
          ? Math.round((nb.correctCount / (nb.correctCount + nb.wrongCount)) * 100)
          : 50;
      const autoLevel = pct >= 85 ? 5 : pct >= 70 ? 4 : pct >= 55 ? 3 : pct >= 40 ? 2 : 1;
      setNbInfo(
        `Caderno lido (${nb.totalQuestions} questões • ${pct}% acerto). Nível sugerido: ${autoLevel}/5.`
      );
      // Apply suggested level to subjects not yet manually rated
      const updated = { ...proficiencies };
      for (const s of mergedSubjects) {
        if (!updated[s.name]) updated[s.name] = autoLevel;
      }
      setProficiencies(updated);
    }
  }

  async function handleFinish() {
    setSubmitting(true);
    setError(null);
    try {
      if (isPostEdital) {
        const fd = new FormData();
        if (editalFile) fd.append("file", editalFile);
        if (editalText) fd.append("editalText", editalText);
        if (selectedCargo) fd.append("targetCargo", selectedCargo);
        if (detectedBanca) fd.append("banca", detectedBanca);
        if (examDate) fd.append("examDate", examDate);

        const res = await fetch("/api/edital/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Erro ao processar edital.");
          return;
        }
      } else {
        const res = await fetch("/api/cycles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            careerSlugs: selectedSlugs,
            proficiencies,
            customPriorities,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Erro ao criar ciclo.");
          return;
        }
      }

      onComplete();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="surface" style={{ maxWidth: 880, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          paddingBottom: 14,
          borderBottom: "1px solid var(--border-light)",
        }}
      >
        <div>
          <span className="badge badge-blue">Passo {step} de 3</span>
          <h2 style={{ fontSize: "1.35rem", fontWeight: 700, marginTop: 6 }}>
            {step === 1 && "1. Escolha sua(s) Carreira(s) ou Exame"}
            {step === 2 && "2. Nível de Proficiência & Prioridades"}
            {step === 3 && "3. Fase Pós-Edital (Opcional)"}
          </h2>
        </div>
        {onCancel && (
          <button className="btn btn-outline btn-sm" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* STEP 1: SELECT 1 OR MORE CAREERS */}
      {step === 1 && (
        <div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>
            Selecione <strong>uma ou mais carreiras</strong>. Se marcar mais de
            uma (ex: Bancária + Fiscal), mesclaremos as matérias em um{" "}
            <strong>ciclo único unificado</strong> ponderado pela relevância nos
            editais.
          </p>

          <div className="grid-2" style={{ gap: 10, maxHeight: 420, overflowY: "auto", paddingRight: 4 }}>
            {careers.map((c) => {
              const active = selectedSlugs.includes(c.slug);
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => toggleCareer(c.slug)}
                  style={{
                    textAlign: "left",
                    padding: "14px 16px",
                    borderRadius: 10,
                    border: active
                      ? "2px solid var(--accent-primary)"
                      : "1px solid var(--border-light)",
                    background: active ? "var(--accent-soft)" : "#fff",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600 }}>
                      {c.category}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", marginTop: 2 }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginTop: 4 }}>
                      {c.lastEditalSummary}
                    </div>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      background: active ? "var(--accent-primary)" : "var(--bg-subtle)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {active && <Check size={14} />}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20 }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              {selectedSlugs.length === 0
                ? "Nenhuma selecionada"
                : selectedSlugs.length === 1
                ? "1 carreira selecionada"
                : `${selectedSlugs.length} carreiras mescladas em ciclo único`}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selectedSlugs.length === 0}
              onClick={() => setStep(2)}
            >
              Avaliar Proficiência
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: PROFICIENCY 1-5 OR NOTEBOOK + PRIORITY OVERRIDE */}
      {step === 2 && (
        <div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 14 }}>
            Informe seu nível atual de <strong>1 (Iniciante)</strong> a{" "}
            <strong>5 (Avançado)</strong> em cada matéria, ou suba um caderno
            respondido para avaliação automática. Você também pode priorizar ou
            reduzir o peso de qualquer disciplina.
          </p>

          <div className="surface-muted" style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Layers size={18} color="var(--accent-primary)" />
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Avaliar automaticamente por caderno de questões (opcional):
              </span>
            </div>
            <input
              type="file"
              accept=".pdf,.csv,.xlsx,.json,.txt"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportProficiencyNotebook(f);
              }}
              style={{ fontSize: "0.82rem" }}
            />
            {nbInfo && (
              <div style={{ width: "100%", fontSize: "0.82rem", color: "var(--success)", fontWeight: 600 }}>
                {nbInfo}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: 10, maxHeight: 360, overflowY: "auto" }}>
            {mergedSubjects.map((s) => {
              const level = proficiencies[s.name] ?? 3;
              const prio = customPriorities[s.name] ?? 0;
              return (
                <div
                  key={s.name}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 14px",
                    border: "1px solid var(--border-light)",
                    borderRadius: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{s.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      Peso edital: {s.weight}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginRight: 4 }}>
                        Nível:
                      </span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setProficiencies((p) => ({ ...p, [s.name]: n }))
                          }
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: "1px solid var(--border-strong)",
                            background:
                              level === n ? "var(--accent-primary)" : "#fff",
                            color: level === n ? "#fff" : "var(--text-primary)",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    <select
                      className="select"
                      style={{ width: "auto", padding: "5px 8px", fontSize: "0.78rem" }}
                      value={prio}
                      onChange={(e) =>
                        setCustomPriorities((p) => ({
                          ...p,
                          [s.name]: Number(e.target.value),
                        }))
                      }
                    >
                      <option value={0}>Peso Padrão</option>
                      <option value={1}>Priorizar (+)</option>
                      <option value={-1}>Menor Peso (-)</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setStep(1)}
            >
              <ArrowLeft size={16} />
              Voltar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setStep(3)}
            >
              Avançar para Pós-Edital
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: POST-EDITAL CHECK */}
      {step === 3 && (
        <div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>
            Você já está em fase de <strong>Pós-Edital</strong> (com edital
            publicado para o concurso)?
          </p>

          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            <button
              type="button"
              className={`btn ${!isPostEdital ? "btn-dark" : "btn-outline"}`}
              onClick={() => setIsPostEdital(false)}
            >
              <Compass size={16} />
              Não, iniciar Ciclo Base (Pré-Edital)
            </button>
            <button
              type="button"
              className={`btn ${isPostEdital ? "btn-dark" : "btn-outline"}`}
              onClick={() => setIsPostEdital(true)}
            >
              <FileUp size={16} />
              Sim, fazer upload do Edital
            </button>
          </div>

          {isPostEdital && (
            <div className="surface-muted" style={{ marginBottom: 18 }}>
              <div className="field">
                <label>Upload do Edital (PDF ou TXT)</label>
                <input
                  className="input"
                  type="file"
                  accept=".pdf,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setEditalFile(f);
                    if (f) handleInspectEdital(f, editalText);
                  }}
                />
              </div>

              {inspecting && (
                <div style={{ fontSize: "0.84rem", color: "var(--accent-primary)", marginBottom: 10 }}>
                  Lendo edital e identificando cargos disponíveis...
                </div>
              )}

              {detectedCargos.length > 0 && (
                <div className="field">
                  <label>Selecione o Cargo encontrado no Edital</label>
                  <select
                    className="select"
                    value={selectedCargo}
                    onChange={(e) => setSelectedCargo(e.target.value)}
                  >
                    {detectedCargos.map((cargo) => (
                      <option key={cargo} value={cargo}>
                        {cargo}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>Confirmar ou digitar Cargo do Edital</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Ex: Técnico Administrativo"
                    value={selectedCargo}
                    onChange={(e) => setSelectedCargo(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Data da Prova (opcional)</label>
                  <input
                    className="input"
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="field" style={{ marginBottom: 0 }}>
                <label>Ou cole o conteúdo programático</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={editalText}
                  onChange={(e) => setEditalText(e.target.value)}
                />
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setStep(2)}
            >
              <ArrowLeft size={16} />
              Voltar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleFinish}
              disabled={submitting}
            >
              <Sparkles size={16} />
              {submitting ? "Montando seu ciclo..." : "Gerar Meu Ciclo de Estudos"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
