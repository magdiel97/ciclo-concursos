"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  BookOpenCheck,
  Lock,
  ArrowRight,
  Compass,
  FileText,
  Layers,
} from "lucide-react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  dailyStudyHours: number;
  weeklyDays: number;
}

interface AuthGateProps {
  onAuthenticated: (user: AuthUser) => void;
}

export default function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dailyHours, setDailyHours] = useState("3");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    numOrSym: /[0-9!@#$%^&*(),.?":{}|<>]/.test(password),
  };
  const strengthScore = Object.values(passwordChecks).filter(Boolean).length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              dailyStudyHours: Number(dailyHours) || 3,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível autenticar.");
        return;
      }

      onAuthenticated(data.user);
    } catch {
      setError("Falha de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <section className="auth-hero">
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "36px",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "#1d4ed8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <BookOpenCheck size={20} color="#fff" />
            </div>
            <span style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              CicloGov
            </span>
          </div>

          <h1
            style={{
              fontSize: "2.25rem",
              lineHeight: 1.15,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              marginBottom: "18px",
            }}
          >
            Seu ciclo de estudos guiado pelos editais reais das principais
            bancas.
          </h1>
          <p
            style={{
              color: "#cbd5e1",
              fontSize: "1rem",
              maxWidth: "480px",
              marginBottom: "36px",
            }}
          >
            Estruture sua preparação para carreiras fiscais, policiais e de
            tribunais, adapte seu ciclo no pós-edital e sincronize seu
            desempenho do Tec Concursos e QConcursos.
          </p>

          <div style={{ display: "grid", gap: "18px", maxWidth: "460px" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <Compass size={20} color="#60a5fa" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                  Ciclo Base por Carreira e Bancas
                </div>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                  Auditor Fiscal, Controle, PF, PRF, PC, PM, Delegado e Analista
                  de TJ com pesos baseados nos últimos editais.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <FileText size={20} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                  Pós-Edital com Revisão + Questões Inéditas
                </div>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                  Faça upload do PDF do edital, adapte o conteúdo programático e
                  receba revisões com provas anteriores e inéditas no perfil da
                  banca.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <Layers size={20} color="#fbbf24" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                  Importação Tec Concursos & QConcursos
                </div>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                  Importe cadernos em PDF, CSV, Excel ou texto para recalcular
                  automaticamente suas prioridades de estudo.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: "40px",
            paddingTop: "20px",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "#94a3b8",
            fontSize: "0.82rem",
          }}
        >
          <ShieldCheck size={18} color="#34d399" />
          <span>
            Segurança: Hash bcrypt (custo 12), cookies HttpOnly JWT, bloqueio
            contra força bruta e trilha de auditoria.
          </span>
        </div>
      </section>

      <section className="auth-panel">
        <div style={{ marginBottom: "28px" }}>
          <div
            style={{
              display: "inline-flex",
              background: "var(--bg-subtle)",
              padding: "4px",
              borderRadius: "8px",
              marginBottom: "20px",
            }}
          >
            <button
              id="tab-login"
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className="btn btn-sm"
              style={{
                background: mode === "login" ? "#fff" : "transparent",
                color:
                  mode === "login"
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
                boxShadow: mode === "login" ? "var(--shadow-sm)" : "none",
              }}
            >
              Entrar
            </button>
            <button
              id="tab-register"
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className="btn btn-sm"
              style={{
                background: mode === "register" ? "#fff" : "transparent",
                color:
                  mode === "register"
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
                boxShadow: mode === "register" ? "var(--shadow-sm)" : "none",
              }}
            >
              Criar Conta
            </button>
          </div>

          <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
            {mode === "login"
              ? "Acesse sua conta"
              : "Crie seu perfil de estudos"}
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            {mode === "login"
              ? "Continue exatamente do ponto em que parou no seu ciclo."
              : "Seu progresso, cadernos e revisões ficam salvos com segurança."}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-name">Nome completo</label>
              <input
                id="auth-name"
                className="input"
                type="text"
                required
                placeholder="Ex: Maria Oliveira"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Senha</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "register" && password.length > 0 && (
              <div style={{ marginTop: "6px" }}>
                <div className="progress-track" style={{ height: 5 }}>
                  <div
                    className={`progress-fill ${
                      strengthScore >= 4
                        ? "success"
                        : strengthScore >= 2
                        ? "warning"
                        : ""
                    }`}
                    style={{ width: `${(strengthScore / 4) * 100}%` }}
                  />
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    marginTop: 4,
                  }}
                >
                  Requisitos: 8+ caracteres, maiúscula, minúscula e número/símbolo.
                </div>
              </div>
            )}
          </div>

          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-hours">Meta diária de estudo (horas)</label>
              <input
                id="auth-hours"
                className="input"
                type="number"
                min="0.5"
                max="16"
                step="0.5"
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
              />
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "8px", padding: "12px" }}
            disabled={loading}
          >
            {loading
              ? "Processando..."
              : mode === "login"
              ? "Entrar e Continuar Ciclo"
              : "Criar Conta Segura"}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>
    </div>
  );
}
