"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Trophy,
  Sparkles,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  X,
  Lock,
  Unlock,
  Copy,
  Check,
  RotateCcw,
  Crown,
  ChevronDown,
  Vote,
  RefreshCw,
  Users,
  Eye,
  EyeOff,
  MailOpen,
  Medal,
  Tv,
} from "lucide-react";
import {
  AWARD_CATEGORIES,
  AWARD_NOMINEES,
  AwardCategory,
} from "@/components/posada/awardsData";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";
import { playTickSound, playWinFanfare } from "@/components/posada/posadaSounds";

interface RankedEntry {
  name: string;
  votes: number;
}

interface CategoryResult {
  categoryId: string;
  number: string;
  title: string;
  emoji: string;
  totalVotes: number;
  top3: RankedEntry[];
  allVotes: RankedEntry[];
}

interface AwardsResultsPayload {
  totalVotes: number;
  updatedAt: string;
  categories: CategoryResult[];
}

export default function PosadaPremiosPage() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  // Per-category voting UI states
  const [selectedByCat, setSelectedByCat] = useState<Record<string, string>>(
    {}
  );
  const [expandedGridCat, setExpandedGridCat] = useState<string | null>(null);
  const [submittingCat, setSubmittingCat] = useState<string | null>(null);
  const [lastVoteFeedback, setLastVoteFeedback] = useState<
    Record<string, { name: string; count: number; error?: string }>
  >({});

  // Password-protected Results Dashboard state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [checkingPassword, setCheckingPassword] = useState(false);

  const [adminPassword, setAdminPassword] = useState<string | null>(null);
  const [resultsData, setResultsData] = useState<AwardsResultsPayload | null>(
    null
  );
  const [loadingResults, setLoadingResults] = useState(false);
  const [expandedAllCat, setExpandedAllCat] = useState<Record<string, boolean>>(
    {}
  );
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [resettingVotes, setResettingVotes] = useState(false);

  // Big-screen Event-Day Ceremony Mode (inside unlocked admin view)
  const [ceremonyIndex, setCeremonyIndex] = useState<number | null>(null);
  const [ceremonyRevealed, setCeremonyRevealed] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen API restrictions
    }
  };

  // ============================================================
  // PUBLIC VOTE SUBMISSION (UNLIMITED VOTES PER CATEGORY)
  // ============================================================
  const castVote = async (categoryId: string, nomineeName: string) => {
    if (!nomineeName || submittingCat === categoryId) return;

    setSubmittingCat(categoryId);
    try {
      const res = await fetch("/api/posada/awards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, nomineeName }),
        cache: "no-store",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo registrar tu voto.");
      }

      setLastVoteFeedback((prev) => ({
        ...prev,
        [categoryId]: {
          name: nomineeName,
          count: (prev[categoryId]?.count || 0) + 1,
        },
      }));

      if (soundEnabled) {
        playTickSound(0.16);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al enviar tu voto.";
      setLastVoteFeedback((prev) => ({
        ...prev,
        [categoryId]: {
          name: nomineeName,
          count: prev[categoryId]?.count || 0,
          error: message,
        },
      }));
    } finally {
      setSubmittingCat(null);
    }
  };

  // ============================================================
  // ADMIN RESULTS FETCH (PASSWORD PROTECTED: batmanabrira)
  // ============================================================
  const fetchResults = useCallback(async (pass: string) => {
    setLoadingResults(true);
    try {
      const res = await fetch("/api/posada/awards", {
        method: "GET",
        headers: { "x-awards-password": pass },
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data?.error || "Contraseña incorrecta" };
      }
      setResultsData({
        totalVotes: data.totalVotes || 0,
        updatedAt: data.updatedAt || new Date().toISOString(),
        categories: data.categories || [],
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Error de conexión al consultar resultados." };
    } finally {
      setLoadingResults(false);
    }
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passwordInput.trim();
    if (!cleaned) return;

    setCheckingPassword(true);
    setPasswordError(null);
    const result = await fetchResults(cleaned);
    setCheckingPassword(false);

    if (result.ok) {
      setAdminPassword(cleaned);
      setShowPasswordModal(false);
      setPasswordInput("");
      setPasswordError(null);
    } else {
      setPasswordError(result.error || "Contraseña incorrecta");
    }
  };

  const handleLockResults = () => {
    setAdminPassword(null);
    setResultsData(null);
    setCeremonyIndex(null);
    setCeremonyRevealed({});
  };

  const handleResetAllVotes = async () => {
    if (!adminPassword) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "¿Seguro que deseas BORRAR TODOS los votos acumulados y dejar la votación en 0?"
      )
    ) {
      return;
    }

    setResettingVotes(true);
    try {
      const res = await fetch("/api/posada/awards", {
        method: "DELETE",
        headers: { "x-awards-password": adminPassword },
        cache: "no-store",
      });
      if (res.ok) {
        await fetchResults(adminPassword);
        setCeremonyRevealed({});
      }
    } finally {
      setResettingVotes(false);
    }
  };

  const handleCopyTop3Summary = () => {
    if (!resultsData) return;
    const lines = [
      `🏆 RESULTADOS NAVIDAD PINEDA AWARDS 2026 (${resultsData.totalVotes} votos) 🏆`,
      "",
      ...resultsData.categories.map((cat) => {
        if (cat.top3.length === 0) {
          return `${cat.number}. ${cat.title}\n   Sin votos aún`;
        }
        const medals = ["🥇", "🥈", "🥉"];
        const topLines = cat.top3
          .map(
            (r, i) =>
              `   ${medals[i]} ${r.name} — ${r.votes} ${
                r.votes === 1 ? "voto" : "votos"
              }`
          )
          .join("\n");
        return `${cat.number}. ${cat.title} (${cat.totalVotes} votos)\n${topLines}`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2400);
  };

  // Ceremony navigation
  const activeCeremonyCat: CategoryResult | null =
    ceremonyIndex !== null && resultsData
      ? resultsData.categories[ceremonyIndex] || null
      : null;

  const handleCeremonyPrev = useCallback(() => {
    if (!resultsData) return;
    setCeremonyIndex((prev) =>
      prev === null
        ? null
        : (prev - 1 + resultsData.categories.length) %
          resultsData.categories.length
    );
  }, [resultsData]);

  const handleCeremonyNext = useCallback(() => {
    if (!resultsData) return;
    setCeremonyIndex((prev) =>
      prev === null ? null : (prev + 1) % resultsData.categories.length
    );
  }, [resultsData]);

  useEffect(() => {
    if (ceremonyIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handleCeremonyNext();
      else if (e.key === "ArrowLeft") handleCeremonyPrev();
      else if (e.key === "Escape") setCeremonyIndex(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [ceremonyIndex, handleCeremonyNext, handleCeremonyPrev]);

  const handleRevealCeremony = (catId: string) => {
    setCeremonyRevealed((prev) => ({ ...prev, [catId]: true }));
    setConfettiKey((k) => k + 1);
    if (soundEnabled) {
      playWinFanfare();
    }
  };

  const renderCategoryCard = (category: AwardCategory) => {
    const selectedName = selectedByCat[category.id] || "";
    const isSubmitting = submittingCat === category.id;
    const feedback = lastVoteFeedback[category.id];
    const isGridOpen = expandedGridCat === category.id;

    return (
      <div
        key={category.id}
        className="rounded-[1.5rem] p-5 sm:p-6 border bg-gradient-to-br from-[#17110d] via-[#100b0a] to-[#0a0707] border-amber-500/25 hover:border-amber-400/50 shadow-[0_10px_28px_rgba(0,0,0,0.45)] relative overflow-hidden flex flex-col justify-between gap-4 transition-colors"
      >
        <div className="pointer-events-none absolute top-0 inset-x-6 h-px bg-gradient-to-r from-transparent via-amber-300/45 to-transparent" />

        {/* Header: Number + Emoji + Title */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-black tracking-widest uppercase px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300">
              Categoría {category.number}
            </span>

            <div className="w-10 h-10 rounded-2xl bg-[#0b0706] border border-amber-400/30 flex items-center justify-center text-xl shrink-0">
              {category.emoji}
            </div>
          </div>

          <div>
            <h3 className="text-lg sm:text-xl font-black text-amber-50 font-display leading-snug">
              {category.title}
            </h3>
            <p className="text-xs text-amber-100/60 mt-1 leading-relaxed">
              {category.tagline}
            </p>
          </div>
        </div>

        {/* Fast Voting Controls */}
        <div className="space-y-3 pt-2 border-t border-amber-500/15">
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedName}
              onChange={(e) =>
                setSelectedByCat((prev) => ({
                  ...prev,
                  [category.id]: e.target.value,
                }))
              }
              aria-label={`Elegir nominado para ${category.title}`}
              className="flex-1 rounded-xl bg-[#0b0706] border border-amber-500/35 focus:border-amber-300 px-3.5 py-3 text-sm font-semibold text-amber-50 focus:outline-none"
            >
              <option value="">— Elige a un participante (30) —</option>
              {AWARD_NOMINEES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!selectedName || isSubmitting}
              onClick={() => castVote(category.id, selectedName)}
              className="sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-colors shrink-0"
            >
              <Vote className="w-4 h-4" />
              <span>{isSubmitting ? "Enviando…" : "Votar"}</span>
            </button>
          </div>

          {/* Toggle Quick Tap Grid of all 30 nominees */}
          <button
            type="button"
            onClick={() =>
              setExpandedGridCat(isGridOpen ? null : category.id)
            }
            className="w-full py-2 px-3 rounded-xl bg-[#120c09] hover:bg-[#1c130e] border border-amber-500/20 text-[11px] font-bold text-amber-200/80 flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isGridOpen
                  ? "Ocultar lista rápida de nombres"
                  : "O toca aquí para votar con 1 clic en el nombre"}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-amber-300 transition-transform ${
                isGridOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isGridOpen && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 max-h-60 overflow-y-auto pr-0.5">
              {AWARD_NOMINEES.map((name) => {
                const isSelected = selectedName === name;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setSelectedByCat((prev) => ({
                        ...prev,
                        [category.id]: name,
                      }));
                      castVote(category.id, name);
                    }}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold text-left truncate border transition-colors active:scale-95 ${
                      isSelected
                        ? "bg-amber-400/20 border-amber-400 text-amber-200"
                        : "bg-[#0b0706] border-amber-500/20 hover:border-amber-400/60 text-amber-50/90 hover:text-white"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Confirmation Feedback Banner */}
          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 ${
                feedback.error
                  ? "bg-rose-950/70 border border-rose-500/40 text-rose-200"
                  : "bg-emerald-950/60 border border-emerald-500/40 text-emerald-200"
              }`}
            >
              {feedback.error ? (
                <span>⚠️ {feedback.error}</span>
              ) : (
                <>
                  <span className="font-semibold">
                    ✅ ¡Voto guardado para{" "}
                    <strong className="text-white">{feedback.name}</strong>!
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0">
                    +{feedback.count}{" "}
                    {feedback.count === 1 ? "voto" : "votos"}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="min-h-screen text-amber-50 relative overflow-x-hidden font-sans selection:bg-amber-400 selection:text-stone-950"
      style={{
        backgroundColor: "#080506",
        backgroundImage:
          "radial-gradient(ellipse 75% 40% at 50% 0%, rgba(212,162,56,0.16), transparent 70%), radial-gradient(ellipse 50% 35% at 15% 25%, rgba(127,29,29,0.16), transparent 70%), radial-gradient(ellipse 50% 35% at 85% 25%, rgba(127,29,29,0.14), transparent 70%)",
      }}
    >
      <ConfettiOverlay burstKey={confettiKey} />

      {/* ============================================================ */}
      {/* TOP GALA BAR */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#090607]/95 border-b border-amber-500/20 shadow-[0_8px_30px_rgba(0,0,0,0.65)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-80" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/posada"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-bold transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Posada Pineda</span>
              <span className="sm:hidden">Posada</span>
            </Link>

            <div className="h-4 w-px bg-amber-500/25 hidden sm:block" />

            <div className="flex items-center gap-1.5 min-w-0">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-500 truncate font-display">
                Navidad Pineda Awards 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminPassword ? (
              <button
                onClick={handleLockResults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition-colors"
              >
                <Unlock className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Cerrar Resultados</span>
                <span className="sm:hidden">Salir</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setPasswordError(null);
                  setShowPasswordModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>Ver Resultados</span>
              </button>
            )}

            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                soundEnabled
                  ? "bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25"
                  : "bg-stone-900 border-stone-800 text-stone-500 hover:text-stone-300"
              }`}
              title={soundEnabled ? "Silenciar sonido" : "Activar sonido"}
              aria-label="Sonido"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={toggleFullscreen}
              className="hidden sm:flex w-9 h-9 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-amber-500/25 text-amber-200 items-center justify-center transition-colors"
              title={
                isFullscreen
                  ? "Salir de pantalla completa"
                  : "Modo TV / Pantalla completa"
              }
              aria-label="Pantalla completa"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* VISTA DE RESULTADOS (SOLO CON CONTRASEÑA: batmanabrira) */}
      {/* ============================================================ */}
      {adminPassword && resultsData ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-8">
          {/* Admin Top Control Panel */}
          <div className="rounded-[1.75rem] bg-gradient-to-br from-[#1d140c] via-[#130c09] to-[#0b0707] border border-amber-400/40 p-5 sm:p-7 shadow-2xl space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-black uppercase tracking-widest mb-2">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Panel Privado · Top 3 en Vivo</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 font-display">
                  Resultados Navidad Pineda Awards 2026
                </h1>
                <p className="text-xs sm:text-sm text-amber-100/70 mt-1">
                  Total acumulado:{" "}
                  <strong className="text-amber-300 text-base">
                    {resultsData.totalVotes}
                  </strong>{" "}
                  {resultsData.totalVotes === 1 ? "voto" : "votos"} entre las 10
                  categorías.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setCeremonyIndex(0)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-stone-950 font-black text-xs uppercase tracking-wider shadow-lg transition-colors active:scale-95"
                >
                  <Tv className="w-4 h-4" />
                  <span>Modo Ceremonia (Día del Evento)</span>
                </button>

                <button
                  onClick={() => fetchResults(adminPassword)}
                  disabled={loadingResults}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#16100c] hover:bg-[#221710] border border-amber-500/35 text-amber-200 text-xs font-bold transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-amber-300 ${
                      loadingResults ? "animate-spin" : ""
                    }`}
                  />
                  <span>Actualizar</span>
                </button>

                <button
                  onClick={handleCopyTop3Summary}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#16100c] hover:bg-[#221710] border border-amber-500/35 text-amber-200 text-xs font-bold transition-colors"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-300" />
                      <span>Copiar Top 3</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleResetAllVotes}
                  disabled={resettingVotes}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-bold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{resettingVotes ? "Borrando…" : "Reiniciar votos"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Top 3 Results Grid for All 10 Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {resultsData.categories.map((cat, idx) => {
              const medals = [
                {
                  label: "1.º",
                  icon: "🥇",
                  bar: "from-amber-300 to-amber-500",
                  border: "border-amber-400/50 bg-amber-400/10",
                  text: "text-amber-200",
                },
                {
                  label: "2.º",
                  icon: "🥈",
                  bar: "from-slate-200 to-slate-400",
                  border: "border-slate-400/35 bg-slate-400/5",
                  text: "text-slate-200",
                },
                {
                  label: "3.º",
                  icon: "🥉",
                  bar: "from-orange-400 to-amber-700",
                  border: "border-orange-500/35 bg-orange-500/5",
                  text: "text-orange-200",
                },
              ];

              const showAll = Boolean(expandedAllCat[cat.categoryId]);

              return (
                <div
                  key={cat.categoryId}
                  className="rounded-[1.5rem] bg-gradient-to-br from-[#16100c] via-[#100b0a] to-[#0a0707] border border-amber-500/25 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xl"
                >
                  <div className="space-y-4">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300">
                            Categoría {cat.number}
                          </span>
                          <span className="text-[11px] font-bold text-amber-200/70">
                            {cat.totalVotes}{" "}
                            {cat.totalVotes === 1 ? "voto" : "votos"}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-white font-display leading-snug">
                          {cat.emoji} {cat.title}
                        </h3>
                      </div>

                      <button
                        onClick={() => setCeremonyIndex(idx)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-[11px] font-bold text-amber-200 shrink-0 transition-colors"
                        title="Presentar esta categoría en pantalla grande"
                      >
                        Presentar →
                      </button>
                    </div>

                    {/* Top 3 Podium */}
                    {cat.top3.length === 0 ? (
                      <div className="rounded-xl bg-[#0b0706] border border-amber-500/15 py-6 text-center text-xs text-stone-500">
                        Sin votos registrados todavía en esta categoría
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {cat.top3.map((entry, rankIdx) => {
                          const style = medals[rankIdx];
                          const pct =
                            cat.totalVotes > 0
                              ? Math.round((entry.votes / cat.totalVotes) * 100)
                              : 0;
                          return (
                            <div
                              key={entry.name}
                              className={`rounded-xl border p-3 ${style.border}`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-lg shrink-0">
                                    {style.icon}
                                  </span>
                                  <span
                                    className={`text-sm sm:text-base font-black truncate ${style.text}`}
                                  >
                                    {entry.name}
                                  </span>
                                </div>
                                <span className="text-xs font-black text-white whitespace-nowrap shrink-0">
                                  {entry.votes}{" "}
                                  {entry.votes === 1 ? "voto" : "votos"}{" "}
                                  <span className="text-amber-300/75 font-mono">
                                    ({pct}%)
                                  </span>
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
                                <div
                                  className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                                  style={{ width: `${Math.max(pct, 4)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Extra votes beyond Top 3 */}
                  {cat.allVotes.length > 3 && (
                    <div className="pt-2 border-t border-amber-500/15">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAllCat((prev) => ({
                            ...prev,
                            [cat.categoryId]: !prev[cat.categoryId],
                          }))
                        }
                        className="text-[11px] font-bold text-amber-300/80 hover:text-amber-200 flex items-center gap-1"
                      >
                        <span>
                          {showAll
                            ? "Ocultar resto de posiciones"
                            : `Ver otros ${cat.allVotes.length - 3} votados`}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            showAll ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showAll && (
                        <div className="mt-2 space-y-1 text-xs text-amber-100/75">
                          {cat.allVotes.slice(3).map((entry, restIdx) => (
                            <div
                              key={entry.name}
                              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-black/30"
                            >
                              <span>
                                {restIdx + 4}. {entry.name}
                              </span>
                              <span className="font-mono text-amber-300">
                                {entry.votes}{" "}
                                {entry.votes === 1 ? "voto" : "votos"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </main>
      ) : (
        /* ============================================================ */
        /* VISTA PÚBLICA DE VOTACIÓN (PARA TODA LA FAMILIA CON EL LINK) */
        /* ============================================================ */
        <>
          {/* HERO SECTION DE GALA */}
          <section className="relative pt-6 sm:pt-10 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto">
              <div className="flex justify-center mb-4">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-400/15 to-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em]">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Votación Oficial · Posada Pineda 2026</span>
                </div>
              </div>

              {/* Official Golden Hero Artwork Frame */}
              <div className="relative rounded-[1.75rem] sm:rounded-[2.25rem] overflow-hidden border border-amber-400/35 shadow-[0_25px_80px_rgba(0,0,0,0.85),0_0_60px_rgba(212,162,56,0.18)] bg-[#140b05]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/img/posada/navidad-pineda-awards-hero.webp"
                  alt="Navidad Pineda Awards 2026"
                  className="w-full h-auto block object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080506]/75 via-transparent to-[#080506]/15" />
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-amber-300/20 rounded-[1.75rem] sm:rounded-[2.25rem]" />
              </div>

              <div className="text-center mt-6 sm:mt-8 space-y-4">
                <div className="flex items-center justify-center gap-3 text-amber-400/70">
                  <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-amber-400/60" />
                  <Trophy className="w-5 h-5 text-amber-300" />
                  <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-amber-400/60" />
                </div>

                <p className="text-sm sm:text-base text-amber-100/85 max-w-xl mx-auto leading-relaxed">
                  Elige a tus favoritos en las{" "}
                  <strong className="text-amber-300">
                    10 categorías oficiales
                  </strong>
                  . Puedes votar{" "}
                  <strong className="text-white">las veces que quieras</strong>{" "}
                  — los resultados se revelarán el día de la Posada.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <a
                    href="#categorias"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-stone-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_10px_30px_rgba(245,158,11,0.35)] transition-colors"
                  >
                    <Vote className="w-4 h-4" />
                    <span>Votar Ahora</span>
                  </a>

                  <button
                    onClick={() => {
                      setPasswordError(null);
                      setShowPasswordModal(true);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#17100c] hover:bg-[#221710] border border-amber-400/35 text-amber-100 font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors"
                  >
                    <Lock className="w-4 h-4 text-amber-300" />
                    <span>Ver Resultados</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 10 CATEGORÍAS PARA VOTAR */}
          <main
            id="categorias"
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-amber-500/20 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-400">
                  Boleta Oficial · 30 Participantes
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-400 font-display mt-0.5">
                  Vota en Cada Categoría
                </h2>
              </div>
              <span className="text-xs text-amber-200/70">
                ✨ Voto secreto · Ilimitado
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {AWARD_CATEGORIES.map(renderCategoryCard)}
            </div>

            <div className="pt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/posada"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#150f0c] hover:bg-[#1f1611] border border-amber-500/30 text-amber-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-amber-300" />
                <span>Volver a Posada Pineda 2026</span>
              </Link>

              <button
                onClick={() => {
                  setPasswordError(null);
                  setShowPasswordModal(true);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/35 text-amber-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Lock className="w-4 h-4 text-amber-300" />
                <span>Ver Resultados (Admin)</span>
              </button>
            </div>
          </main>
        </>
      )}

      {/* ============================================================ */}
      {/* MODAL DE CONTRASEÑA PARA VER RESULTADOS */}
      {/* ============================================================ */}
      {showPasswordModal && (
        <div
          onClick={() => setShowPasswordModal(false)}
          className="fixed inset-0 z-50 bg-[#050304]/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[1.75rem] bg-gradient-to-b from-[#1a120b] to-[#0c0807] border border-amber-400/45 shadow-2xl p-6 sm:p-7 space-y-5 relative"
          >
            <button
              onClick={() => setShowPasswordModal(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-stone-900 border border-amber-500/25 text-amber-200 hover:text-white flex items-center justify-center"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mx-auto text-amber-300">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-white font-display">
                Acceso a Resultados
              </h3>
              <p className="text-xs text-amber-100/70">
                Ingresa la contraseña para ver el Top 3 y los votos en vivo.
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type={showPasswordText ? "text" : "password"}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  placeholder="Contraseña..."
                  autoFocus
                  className="w-full rounded-xl bg-[#0b0706] border border-amber-500/35 focus:border-amber-300 pl-4 pr-11 py-3 text-sm text-white placeholder:text-stone-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordText((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-300/70 hover:text-amber-200"
                  aria-label="Mostrar contraseña"
                >
                  {showPasswordText ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {passwordError && (
                <div className="text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3.5 py-2 text-center">
                  {passwordError}
                </div>
              )}

              <button
                type="submit"
                disabled={!passwordInput.trim() || checkingPassword}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-45 text-stone-950 font-black text-xs uppercase tracking-wider shadow-lg transition-colors"
              >
                {checkingPassword ? "Verificando…" : "Entrar a Resultados"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL DE CEREMONIA EN PANTALLA GRANDE (DÍA DEL EVENTO) */}
      {/* ============================================================ */}
      {ceremonyIndex !== null && activeCeremonyCat && (
        <div
          onClick={() => setCeremonyIndex(null)}
          className="fixed inset-0 z-50 bg-[#050304]/95 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-[2rem] bg-gradient-to-b from-[#1e140b] via-[#110b09] to-[#090606] border-2 border-amber-400/55 shadow-[0_0_90px_rgba(212,162,56,0.28)] p-5 sm:p-8 md:p-10 relative overflow-hidden my-auto"
          >
            <div className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-300 to-transparent" />

            <div className="flex items-center justify-between gap-3 mb-5">
              <span className="text-xs font-mono font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300">
                Premio {activeCeremonyCat.number} / {AWARD_CATEGORIES.length} ·{" "}
                {activeCeremonyCat.totalVotes} votos
              </span>

              <button
                onClick={() => setCeremonyIndex(null)}
                className="w-10 h-10 rounded-full bg-stone-900 border border-amber-500/30 hover:border-amber-300 text-amber-200 hover:text-white flex items-center justify-center transition-colors"
                aria-label="Cerrar ceremonia"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center space-y-2.5 mb-6">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#0c0807] border border-amber-400/40 flex items-center justify-center text-4xl mx-auto">
                {activeCeremonyCat.emoji}
              </div>
              <h3 className="text-2xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 font-display leading-tight">
                {activeCeremonyCat.title}
              </h3>
            </div>

            {activeCeremonyCat.top3.length === 0 ? (
              <div className="rounded-3xl bg-[#0c0807] border border-amber-500/25 p-8 text-center text-sm text-stone-400">
                Todavía no hay votos registrados en esta categoría.
              </div>
            ) : ceremonyRevealed[activeCeremonyCat.categoryId] ? (
              <div className="space-y-4">
                {/* #1 Winner Spotlight */}
                <div className="rounded-3xl bg-gradient-to-b from-amber-500/20 via-amber-400/10 to-transparent border-2 border-amber-400/60 p-6 text-center space-y-2">
                  <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black uppercase tracking-widest">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>🥇 1.º Lugar · Ganador 2026</span>
                  </div>
                  <div className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display tracking-tight py-1">
                    {activeCeremonyCat.top3[0].name}
                  </div>
                  <div className="text-sm font-black text-amber-300">
                    {activeCeremonyCat.top3[0].votes}{" "}
                    {activeCeremonyCat.top3[0].votes === 1 ? "voto" : "votos"}
                  </div>
                </div>

                {/* #2 & #3 Runners-up */}
                {activeCeremonyCat.top3.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeCeremonyCat.top3.slice(1).map((runner, rIdx) => (
                      <div
                        key={runner.name}
                        className="rounded-2xl bg-[#0e0908] border border-amber-500/25 p-4 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl">
                            {rIdx === 0 ? "🥈" : "🥉"}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300/70">
                              {rIdx === 0 ? "2.º Lugar" : "3.º Lugar"}
                            </div>
                            <div className="text-base sm:text-lg font-black text-white truncate">
                              {runner.name}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-200 shrink-0">
                          {runner.votes}{" "}
                          {runner.votes === 1 ? "voto" : "votos"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-3xl bg-[#0c0807] border border-amber-400/35 p-7 sm:p-10 text-center space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-widest">
                  <Medal className="w-4 h-4" />
                  <span>Sobre Dorado Cerrado</span>
                </div>

                <p className="text-sm text-amber-100/75 max-w-md mx-auto">
                  Los votos están listos ({activeCeremonyCat.totalVotes}{" "}
                  {activeCeremonyCat.totalVotes === 1
                    ? "voto recibido"
                    : "votos recibidos"}
                  ). Abre el sobre para revelar al Top 3 y al ganador oficial.
                </p>

                <button
                  onClick={() =>
                    handleRevealCeremony(activeCeremonyCat.categoryId)
                  }
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-stone-950 font-black text-sm uppercase tracking-wider shadow-[0_12px_35px_rgba(245,158,11,0.4)] active:scale-95 transition-colors"
                >
                  <MailOpen className="w-5 h-5" />
                  <span>Abrir el Sobre Dorado</span>
                </button>
              </div>
            )}

            {/* Prev / Next Ceremony Controls */}
            <div className="mt-6 pt-5 border-t border-amber-500/20 flex items-center justify-between gap-3">
              <button
                onClick={handleCeremonyPrev}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-500/25 text-amber-100 text-xs font-bold transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-amber-300" />
                <span>Anterior</span>
              </button>

              <span className="hidden sm:inline text-[11px] font-mono text-stone-500">
                Usa ← → para avanzar de premio
              </span>

              <button
                onClick={handleCeremonyNext}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4 text-amber-300" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
