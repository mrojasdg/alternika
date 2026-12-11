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
  MailOpen,
  Lock,
  Copy,
  Check,
  RotateCcw,
  Crown,
  ChevronDown,
} from "lucide-react";
import { AWARD_CATEGORIES, AwardCategory } from "@/components/posada/awardsData";
import { INITIAL_PARTICIPANTS_NAMES } from "@/components/posada/posadaData";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";
import { playWinFanfare } from "@/components/posada/posadaSounds";

interface AwardWinnerState {
  winner: string;
  revealed: boolean;
}

type AwardsStateMap = Record<string, AwardWinnerState>;

const AWARDS_STORAGE_KEY = "alternika_posada_awards_2026_v1";

export default function PosadaPremiosPage() {
  const [awardsState, setAwardsState] = useState<AwardsStateMap>({});
  const [hydrated, setHydrated] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  // Ceremony modal state
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState("");
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Load persisted winners from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(AWARDS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setAwardsState(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(AWARDS_STORAGE_KEY, JSON.stringify(awardsState));
    } catch {
      // Ignore storage quota errors
    }
  }, [awardsState, hydrated]);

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
      // Ignore fullscreen restrictions
    }
  };

  const activeCategory: AwardCategory | null =
    activeIndex !== null ? AWARD_CATEGORIES[activeIndex] : null;

  const handlePrevCategory = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null
        ? null
        : (prev - 1 + AWARD_CATEGORIES.length) % AWARD_CATEGORIES.length
    );
    setCustomInput("");
  }, []);

  const handleNextCategory = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev + 1) % AWARD_CATEGORIES.length
    );
    setCustomInput("");
  }, []);

  // Keyboard navigation in ceremony modal
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        if (e.key === "Escape") setActiveIndex(null);
        return;
      }
      if (e.key === "ArrowRight") handleNextCategory();
      else if (e.key === "ArrowLeft") handlePrevCategory();
      else if (e.key === "Escape") setActiveIndex(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeIndex, handleNextCategory, handlePrevCategory]);

  // Lock body scroll when ceremony modal is open
  useEffect(() => {
    if (activeIndex !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [activeIndex]);

  const setWinnerForCategory = (
    catId: string,
    winnerName: string,
    revealed = false
  ) => {
    setAwardsState((prev) => ({
      ...prev,
      [catId]: {
        winner: winnerName,
        revealed,
      },
    }));
  };

  const handleRevealWinner = (catId: string) => {
    const entry = awardsState[catId];
    if (!entry?.winner.trim()) return;

    setAwardsState((prev) => ({
      ...prev,
      [catId]: {
        ...prev[catId],
        revealed: true,
      },
    }));

    setConfettiKey((k) => k + 1);
    if (soundEnabled) {
      playWinFanfare();
    }
  };

  const handleHideWinner = (catId: string) => {
    setAwardsState((prev) => {
      if (!prev[catId]) return prev;
      return {
        ...prev,
        [catId]: {
          ...prev[catId],
          revealed: false,
        },
      };
    });
  };

  const handleResetAll = () => {
    if (
      typeof window !== "undefined" &&
      window.confirm(
        "¿Seguro que quieres borrar todos los ganadores guardados de Navidad Pineda Awards 2026?"
      )
    ) {
      setAwardsState({});
    }
  };

  const revealedCount = AWARD_CATEGORIES.filter(
    (c) => awardsState[c.id]?.winner && awardsState[c.id]?.revealed
  ).length;

  const handleCopyWinners = () => {
    const lines = [
      "🏆 NAVIDAD PINEDA AWARDS 2026 🏆",
      "",
      ...AWARD_CATEGORIES.map((c) => {
        const st = awardsState[c.id];
        const label =
          st?.winner && st?.revealed
            ? `✨ ${st.winner}`
            : st?.winner
            ? "✉️ (Sobre cerrado)"
            : "— Pendiente";
        return `${c.number}. ${c.title}: ${label}`;
      }),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2400);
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
      {/* On-demand celebratory confetti (0 CPU when idle) */}
      <ConfettiOverlay burstKey={confettiKey} />

      {/* ============================================================ */}
      {/* TOP GALA BAR */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#090607]/95 border-b border-amber-500/20 shadow-[0_8px_30px_rgba(0,0,0,0.65)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-80" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/posada"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-bold transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Posada Pineda</span>
              <span className="sm:hidden">Volver</span>
            </Link>

            <div className="h-4 w-px bg-amber-500/25 hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-500 truncate font-display">
                Navidad Pineda Awards 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {revealedCount > 0 && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-[11px] font-bold text-amber-200">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                {revealedCount} / {AWARD_CATEGORIES.length} revelados
              </span>
            )}

            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                soundEnabled
                  ? "bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25"
                  : "bg-stone-900 border-stone-800 text-stone-500 hover:text-stone-300"
              }`}
              title={soundEnabled ? "Silenciar fanfarria" : "Activar fanfarria"}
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
                  : "Modo Ceremonia / TV"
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
      {/* HERO SECTION DE GALA (IMAGEN OFICIAL NAVIDAD PINEDA AWARDS) */}
      {/* ============================================================ */}
      <section className="relative pt-6 sm:pt-10 pb-10 sm:pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {/* Gala Edition Pill */}
          <div className="flex justify-center mb-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-400/15 to-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em]">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Gala Oficial · Posada Pineda 2026</span>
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
            {/* Soft golden vignette edge blend */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080506]/80 via-transparent to-[#080506]/20" />
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-amber-300/20 rounded-[1.75rem] sm:rounded-[2.25rem]" />
          </div>

          {/* Elegant Hero Subtitle & Ceremony Actions */}
          <div className="text-center mt-7 sm:mt-9 space-y-5">
            <div className="flex items-center justify-center gap-3 text-amber-400/70">
              <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-amber-400/60" />
              <Trophy className="w-5 h-5 text-amber-300" />
              <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-amber-400/60" />
            </div>

            <p className="text-sm sm:text-base text-amber-100/80 max-w-xl mx-auto leading-relaxed">
              Las <strong className="text-amber-300">10 categorías oficiales</strong>{" "}
              para celebrar los momentos, talentos y ocurrencias inolvidables de
              la familia Pineda en este 2026.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                onClick={() => setActiveIndex(0)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-stone-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_10px_30px_rgba(245,158,11,0.35)] transition-colors active:scale-95"
              >
                <MailOpen className="w-4 h-4" />
                <span>Iniciar Ceremonia</span>
              </button>

              <a
                href="#categorias"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#17100c] hover:bg-[#221710] border border-amber-400/35 text-amber-100 font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors"
              >
                <span>Ver las 10 Categorías</span>
                <ChevronDown className="w-4 h-4 text-amber-300" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* SECCIÓN DE LAS 10 CATEGORÍAS OFICIALES */}
      {/* ============================================================ */}
      <main
        id="categorias"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-amber-500/20 pb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-400">
              Categorías Generales
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-400 font-display mt-1">
              Premios Oficiales 2026
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyWinners}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16100c] hover:bg-[#211811] border border-amber-500/30 text-amber-200 text-xs font-bold transition-colors"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Lista copiada</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-amber-300" />
                  <span>Copiar ganadores</span>
                </>
              )}
            </button>

            {Object.keys(awardsState).length > 0 && (
              <button
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-950 hover:bg-stone-900 border border-stone-800 text-stone-400 hover:text-amber-200 text-xs font-semibold transition-colors"
                title="Reiniciar todos los premios"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>
        </div>

        {/* Luxury Gold-Trimmed Awards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {AWARD_CATEGORIES.map((category, idx) => {
            const state = awardsState[category.id];
            const hasWinner = Boolean(state?.winner);
            const isRevealed = Boolean(state?.winner && state?.revealed);

            return (
              <div
                key={category.id}
                onClick={() => setActiveIndex(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                className={`group cursor-pointer rounded-[1.5rem] p-5 sm:p-6 border transition-all duration-200 relative overflow-hidden flex flex-col justify-between gap-4 ${
                  isRevealed
                    ? "bg-gradient-to-br from-[#23180c] via-[#150e09] to-[#0c0807] border-amber-400/60 shadow-[0_12px_36px_rgba(212,162,56,0.18)]"
                    : "bg-gradient-to-br from-[#16100d] via-[#100b0a] to-[#0a0707] border-amber-500/20 hover:border-amber-400/55 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
                }`}
              >
                {/* Top subtle gold shimmer edge */}
                <div className="pointer-events-none absolute top-0 inset-x-6 h-px bg-gradient-to-r from-transparent via-amber-300/50 to-transparent" />

                <div className="space-y-3">
                  {/* Top Row: Number + Status + Icon */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] font-mono font-black tracking-widest uppercase px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300">
                        Categoría {category.number}
                      </span>
                      {isRevealed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950">
                          <Crown className="w-3 h-3" />
                          Ganador
                        </span>
                      ) : hasWinner ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-500/40 text-rose-200">
                          <Lock className="w-3 h-3" />
                          Sobre cerrado
                        </span>
                      ) : null}
                    </div>

                    <div className="w-11 h-11 rounded-2xl bg-[#0b0706] border border-amber-400/30 flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform">
                      {category.emoji}
                    </div>
                  </div>

                  {/* Category Title & Tagline */}
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-amber-50 group-hover:text-amber-200 transition-colors font-display leading-snug">
                      {category.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-amber-100/60 mt-1.5 leading-relaxed">
                      {category.tagline}
                    </p>
                  </div>
                </div>

                {/* Bottom Action / Winner Banner */}
                <div className="pt-3 border-t border-amber-500/15 flex items-center justify-between gap-3">
                  {isRevealed ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-sm sm:text-base font-black text-amber-300 truncate">
                        {state.winner}
                      </span>
                    </div>
                  ) : hasWinner ? (
                    <span className="text-xs font-semibold text-amber-200/80 flex items-center gap-1.5">
                      <MailOpen className="w-3.5 h-3.5 text-amber-400" />
                      Listo para abrir en pantalla
                    </span>
                  ) : (
                    <span className="text-xs text-stone-400">
                      Toca para presentar o elegir ganador
                    </span>
                  )}

                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 group-hover:translate-x-0.5 transition-transform shrink-0">
                    Abrir →
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Return Link */}
        <div className="pt-8 text-center">
          <Link
            href="/posada"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#150f0c] hover:bg-[#1f1611] border border-amber-500/30 text-amber-200 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Volver a Posada Pineda 2026</span>
          </Link>
        </div>
      </main>

      {/* ============================================================ */}
      {/* MODAL DE CEREMONIA EN PANTALLA COMPLETA (SOBRE DORADO) */}
      {/* ============================================================ */}
      {activeIndex !== null && activeCategory && (
        <div
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 bg-[#050304]/94 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-[2rem] bg-gradient-to-b from-[#1c130b] via-[#110b09] to-[#090606] border-2 border-amber-400/50 shadow-[0_0_90px_rgba(212,162,56,0.25)] p-5 sm:p-8 md:p-10 relative overflow-hidden my-auto"
          >
            {/* Top gold accent line */}
            <div className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-300 to-transparent" />

            {/* Top Modal Controls */}
            <div className="flex items-center justify-between gap-3 mb-6">
              <span className="text-xs font-mono font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300">
                Categoría {activeCategory.number} / {AWARD_CATEGORIES.length}
              </span>

              <button
                onClick={() => setActiveIndex(null)}
                className="w-10 h-10 rounded-full bg-stone-900 border border-amber-500/30 hover:border-amber-300 text-amber-200 hover:text-white flex items-center justify-center transition-colors"
                aria-label="Cerrar ceremonia"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Header */}
            <div className="text-center space-y-3 mb-7">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#0c0807] border border-amber-400/40 flex items-center justify-center text-4xl mx-auto shadow-lg">
                {activeCategory.emoji}
              </div>

              <h3 className="text-2xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 font-display leading-tight px-2">
                {activeCategory.title}
              </h3>

              <p className="text-xs sm:text-sm text-amber-100/70 max-w-lg mx-auto">
                {activeCategory.tagline}
              </p>
            </div>

            {/* Winner Stage: Revealed vs Envelope Selection */}
            {awardsState[activeCategory.id]?.revealed &&
            awardsState[activeCategory.id]?.winner ? (
              <div className="rounded-3xl bg-gradient-to-b from-amber-500/15 via-amber-400/10 to-transparent border border-amber-400/45 p-6 sm:p-8 text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black uppercase tracking-widest">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>¡Y el ganador es...!</span>
                </div>

                <div className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display tracking-tight py-2">
                  {awardsState[activeCategory.id].winner}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => {
                      setConfettiKey((k) => k + 1);
                      if (soundEnabled) playWinFanfare();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors"
                  >
                    🎉 Celebrar de nuevo
                  </button>
                  <button
                    onClick={() => handleHideWinner(activeCategory.id)}
                    className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-semibold transition-colors"
                  >
                    Cambiar / Volver al sobre
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-[#0c0807] border border-amber-500/25 p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/80 mb-1.5">
                      Elegir de la familia Pineda
                    </label>
                    <select
                      value={
                        INITIAL_PARTICIPANTS_NAMES.includes(
                          awardsState[activeCategory.id]?.winner || ""
                        )
                          ? awardsState[activeCategory.id]?.winner
                          : ""
                      }
                      onChange={(e) => {
                        setCustomInput("");
                        setWinnerForCategory(
                          activeCategory.id,
                          e.target.value,
                          false
                        );
                      }}
                      className="w-full rounded-xl bg-[#16100c] border border-amber-500/30 focus:border-amber-400 px-3.5 py-2.5 text-sm text-amber-50 focus:outline-none"
                    >
                      <option value="">— Selecciona un ganador —</option>
                      {INITIAL_PARTICIPANTS_NAMES.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/80 mb-1.5">
                      O escribir otro nombre
                    </label>
                    <input
                      type="text"
                      value={
                        customInput ||
                        (!INITIAL_PARTICIPANTS_NAMES.includes(
                          awardsState[activeCategory.id]?.winner || ""
                        )
                          ? awardsState[activeCategory.id]?.winner || ""
                          : "")
                      }
                      onChange={(e) => {
                        setCustomInput(e.target.value);
                        setWinnerForCategory(
                          activeCategory.id,
                          e.target.value,
                          false
                        );
                      }}
                      placeholder="Nombre personalizado..."
                      className="w-full rounded-xl bg-[#16100c] border border-amber-500/30 focus:border-amber-400 px-3.5 py-2.5 text-sm text-amber-50 placeholder:text-stone-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-1 text-center">
                  <button
                    onClick={() => handleRevealWinner(activeCategory.id)}
                    disabled={!awardsState[activeCategory.id]?.winner?.trim()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_10px_30px_rgba(245,158,11,0.3)] transition-colors active:scale-95"
                  >
                    <MailOpen className="w-4 h-4" />
                    <span>Abrir el Sobre Dorado</span>
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Prev / Next Category Controls */}
            <div className="mt-6 pt-5 border-t border-amber-500/20 flex items-center justify-between gap-3">
              <button
                onClick={handlePrevCategory}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-500/25 text-amber-100 text-xs font-bold transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-amber-300" />
                <span>Anterior</span>
              </button>

              <span className="hidden sm:inline text-[11px] font-mono text-stone-500">
                Usa ← → para cambiar de categoría
              </span>

              <button
                onClick={handleNextCategory}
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
