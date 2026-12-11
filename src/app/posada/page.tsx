"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Sparkles,
  Gamepad2,
  Lock,
  ArrowLeft,
  LayoutGrid,
  X,
} from "lucide-react";
import {
  POSADA_GAMES,
  PosadaGameId,
  PosadaGameItem,
} from "@/components/posada/posadaData";
import { PosadaRoulette } from "@/components/posada/PosadaRoulette";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";

export default function PosadaPage() {
  const [activeGameId, setActiveGameId] = useState<PosadaGameId>("ruleta");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [showGamesDrawer, setShowGamesDrawer] = useState(false);

  const activeGame: PosadaGameItem =
    POSADA_GAMES.find((g) => g.id === activeGameId) || POSADA_GAMES[0];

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
      // Ignore fullscreen API restrictions on unsupported browsers
    }
  };

  const triggerConfetti = () => {
    setConfettiKey((k) => k + 1);
  };

  return (
    <div
      className="min-h-screen text-slate-100 relative overflow-x-hidden font-sans selection:bg-amber-400 selection:text-slate-950"
      style={{
        backgroundColor: "#060d18",
        backgroundImage:
          "radial-gradient(ellipse 60% 35% at 20% 0%, rgba(225,29,72,0.14), transparent 70%), radial-gradient(ellipse 55% 35% at 80% 5%, rgba(245,158,11,0.11), transparent 70%), radial-gradient(ellipse 70% 40% at 50% 100%, rgba(16,185,129,0.11), transparent 70%)",
      }}
    >
      {/* Lightweight on-demand confetti burst (zero CPU when idle) */}
      <ConfettiOverlay burstKey={confettiKey} />

      {/* ============================================================ */}
      {/* HEADER DE POSADA + MENÚ DE JUEGOS */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#060d18]/95 border-b border-amber-400/15 shadow-lg">
        {/* Top festive lights decorative strand */}
        <div className="h-1 w-full bg-gradient-to-r from-rose-600 via-amber-400 via-50% to-emerald-500 opacity-90" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Brand / Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-rose-600 via-amber-500 to-emerald-600 p-[2px] shrink-0">
                <div className="w-full h-full rounded-[14px] bg-[#091221] flex items-center justify-center text-xl">
                  🎄
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-xl font-black text-white font-display tracking-tight truncate">
                    Posada Pineda 2026
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3 h-3" />
                    Juegos
                  </span>
                </div>
              </div>
            </div>

            {/* Utility Actions: Games Menu Button, Sound, Fullscreen */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowGamesDrawer(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-xs font-bold transition-colors"
                title="Ver menú de juegos"
              >
                <LayoutGrid className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">Menú de Juegos</span>
                <span className="sm:hidden">Juegos</span>
              </button>

              <button
                onClick={() => setSoundEnabled((s) => !s)}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  soundEnabled
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25"
                    : "bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300"
                }`}
                title={soundEnabled ? "Silenciar sonidos" : "Activar sonidos"}
                aria-label={
                  soundEnabled ? "Silenciar sonidos" : "Activar sonidos"
                }
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={toggleFullscreen}
                className="hidden sm:flex w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white items-center justify-center transition-colors"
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

          {/* Horizontal Quick Game Tabs Menu */}
          <nav
            aria-label="Menú de juegos de la posada"
            className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 pr-1 shrink-0">
              <Gamepad2 className="w-3.5 h-3.5 text-amber-400/70" />
              Juegos:
            </span>
            {POSADA_GAMES.map((game) => {
              const isSelected = activeGameId === game.id;
              const pillClasses = `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors shrink-0 border ${
                isSelected
                  ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-200"
                  : game.status === "ready"
                  ? "bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400/50 hover:text-white"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white"
              }`;

              if (game.href) {
                return (
                  <Link key={game.id} href={game.href} className={pillClasses}>
                    <span>{game.emoji}</span>
                    <span>{game.shortTitle}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={game.id}
                  onClick={() => setActiveGameId(game.id)}
                  className={pillClasses}
                >
                  <span>{game.emoji}</span>
                  <span>{game.shortTitle}</span>
                  {game.status === "coming_soon" && (
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? "bg-slate-950/20 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      Próximamente
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ============================================================ */}
      {/* CONTENIDO PRINCIPAL DEL JUEGO ACTIVO */}
      {/* ============================================================ */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16">
        {activeGameId === "ruleta" ? (
          <PosadaRoulette
            soundEnabled={soundEnabled}
            onCelebrate={triggerConfetti}
          />
        ) : (
          <div className="max-w-xl mx-auto my-12">
            <div className="rounded-[2rem] bg-gradient-to-b from-[#0f1c2e] to-[#08101e] border border-amber-400/25 p-8 sm:p-12 text-center shadow-2xl space-y-5 relative overflow-hidden">
              <div className="w-20 h-20 rounded-3xl bg-slate-900 border border-amber-400/30 flex items-center justify-center text-4xl mx-auto shadow-lg">
                {activeGame.emoji}
              </div>

              <h2 className="text-2xl sm:text-4xl font-black text-white font-display">
                {activeGame.title}
              </h2>

              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-black uppercase tracking-widest">
                <Lock className="w-3.5 h-3.5" />
                <span>Próximamente</span>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => setActiveGameId("ruleta")}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition-colors active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver a la Ruleta Digital</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* MODAL DEL MENÚ COMPLETO DE JUEGOS (INSTANTÁNEO) */}
      {/* ============================================================ */}
      {showGamesDrawer && (
        <div
          onClick={() => setShowGamesDrawer(false)}
          className="fixed inset-0 z-50 bg-[#020612]/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[2rem] bg-[#0b1526] border border-amber-400/30 shadow-2xl p-5 sm:p-7 max-h-[85vh] overflow-y-auto"
            data-lenis-prevent
          >
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                  🎄 Posada Pineda 2026
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white font-display">
                  Menú de Juegos
                </h2>
              </div>
              <button
                onClick={() => setShowGamesDrawer(false)}
                className="w-10 h-10 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {POSADA_GAMES.map((game) => {
                const isSelected = activeGameId === game.id;
                const cardClasses = `text-left p-4 rounded-2xl border transition-colors block ${
                  isSelected
                    ? "bg-amber-400/15 border-amber-400/60"
                    : "bg-slate-900/80 border-slate-800 hover:border-amber-400/40 hover:bg-slate-900"
                }`;
                const cardInner = (
                  <>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="w-11 h-11 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-2xl">
                        {game.emoji}
                      </div>
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          game.status === "ready"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {game.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-white font-display">
                      {game.title}
                    </h3>
                    {game.status === "ready" && game.description && (
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {game.description}
                      </p>
                    )}
                  </>
                );

                if (game.href) {
                  return (
                    <Link
                      key={game.id}
                      href={game.href}
                      onClick={() => setShowGamesDrawer(false)}
                      className={cardClasses}
                    >
                      {cardInner}
                    </Link>
                  );
                }

                return (
                  <button
                    key={game.id}
                    onClick={() => {
                      setActiveGameId(game.id);
                      setShowGamesDrawer(false);
                    }}
                    className={cardClasses}
                  >
                    {cardInner}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
