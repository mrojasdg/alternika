"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
import {
  ConfettiOverlay,
  SnowfallBackground,
} from "@/components/posada/FestiveEffects";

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
      // Ignore fullscreen API restrictions on unsupported browsers (e.g., iOS Safari)
    }
  };

  const triggerConfetti = () => {
    setConfettiKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-[#060d18] text-slate-100 relative overflow-x-hidden font-sans selection:bg-amber-400 selection:text-slate-950">
      {/* Subtle festive background lighting & snow */}
      <SnowfallBackground />
      <ConfettiOverlay burstKey={confettiKey} />

      {/* Warm Christmas Ambient Glows */}
      <div className="fixed top-0 left-1/4 w-[540px] h-[340px] bg-rose-600/12 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed top-20 right-1/4 w-[480px] h-[320px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[720px] h-[320px] bg-emerald-600/10 rounded-full blur-[130px] pointer-events-none z-0" />

      {/* ============================================================ */}
      {/* HEADER DE POSADA + MENÚ DE JUEGOS */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#060d18]/85 backdrop-blur-xl border-b border-amber-400/15 shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
        {/* Top festive lights decorative strand */}
        <div className="h-1 w-full bg-gradient-to-r from-rose-600 via-amber-400 via-50% to-emerald-500 opacity-90" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Brand / Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-rose-600 via-amber-500 to-emerald-600 p-[2px] shadow-[0_0_20px_rgba(251,191,36,0.3)] shrink-0">
                <div className="w-full h-full rounded-[14px] bg-[#091221] flex items-center justify-center text-xl">
                  🎄
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-xl font-black text-white font-display tracking-tight truncate">
                    Posada Familiar
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3 h-3" />
                    Juegos
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  Centro interactivo de dinámicas y sorteos
                </p>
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
                className="hidden sm:flex w-10 h-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white items-center justify-center transition-colors"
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
              return (
                <button
                  key={game.id}
                  onClick={() => setActiveGameId(game.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 border ${
                    isSelected
                      ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.3)]"
                      : game.status === "ready"
                      ? "bg-slate-900/80 text-slate-200 border-slate-700 hover:border-amber-400/50 hover:text-white"
                      : "bg-slate-950/60 text-slate-400 border-slate-800/80 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <span>{game.emoji}</span>
                  <span>{game.shortTitle}</span>
                  {game.status === "coming_soon" && (
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded-full ${
                        isSelected
                          ? "bg-slate-950/20 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      Pronto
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
        <AnimatePresence mode="wait">
          {activeGameId === "ruleta" ? (
            <motion.div
              key="ruleta"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <PosadaRoulette
                soundEnabled={soundEnabled}
                onCelebrate={triggerConfetti}
              />
            </motion.div>
          ) : (
            <motion.div
              key={activeGame.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25 }}
              className="max-w-2xl mx-auto my-10"
            >
              <div className="rounded-[2rem] bg-gradient-to-b from-[#0f1c2e]/95 to-[#08101e]/95 border border-amber-400/25 p-8 sm:p-12 text-center shadow-2xl space-y-5 relative overflow-hidden">
                <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-400/10 blur-3xl rounded-full pointer-events-none" />

                <div className="w-20 h-20 rounded-3xl bg-slate-900/90 border border-amber-400/30 flex items-center justify-center text-4xl mx-auto shadow-lg relative z-10">
                  {activeGame.emoji}
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-black uppercase tracking-wider relative z-10">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sección lista para activar</span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-black text-white font-display relative z-10">
                  {activeGame.title}
                </h2>

                <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed relative z-10">
                  {activeGame.description}
                </p>

                <p className="text-xs text-slate-400 relative z-10">
                  Este espacio ya está reservado en el menú de{" "}
                  <strong className="text-amber-300">/posada</strong>. Cuando
                  me pases las reglas o contenido de este juego, lo encendemos
                  aquí al instante.
                </p>

                <div className="pt-3 relative z-10">
                  <button
                    onClick={() => setActiveGameId("ruleta")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition-all active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver a la Ruleta Digital</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ============================================================ */}
      {/* DRAWER / MODAL DEL MENÚ COMPLETO DE JUEGOS */}
      {/* ============================================================ */}
      <AnimatePresence>
        {showGamesDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGamesDrawer(false)}
            className="fixed inset-0 z-50 bg-[#020612]/80 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-[2rem] bg-[#0b1526] border border-amber-400/30 shadow-2xl p-5 sm:p-7 max-h-[85vh] overflow-y-auto"
              data-lenis-prevent
            >
              <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                    🎄 Posada Familiar
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white font-display">
                    Menú de Juegos y Dinámicas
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
                  return (
                    <button
                      key={game.id}
                      onClick={() => {
                        setActiveGameId(game.id);
                        setShowGamesDrawer(false);
                      }}
                      className={`text-left p-4 rounded-2xl border transition-all group ${
                        isSelected
                          ? "bg-amber-400/15 border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.18)]"
                          : "bg-slate-900/70 border-slate-800 hover:border-amber-400/40 hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="w-11 h-11 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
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
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {game.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
