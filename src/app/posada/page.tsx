"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Lock,
  ArrowLeft,
} from "lucide-react";
import {
  POSADA_GAMES,
  PosadaGameId,
  PosadaGameItem,
} from "@/components/posada/posadaData";
import {
  PosadaRoulette,
  PosadaRouletteRemoteApi,
} from "@/components/posada/PosadaRoulette";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";
import { PosadaTVButton } from "@/components/posada/PosadaTVButton";
import {
  PosadaRemoteCommand,
  PosadaTVState,
  usePosadaTVRemote,
} from "@/lib/posada-remote";

export default function PosadaPage() {
  const [activeGameId, setActiveGameId] = useState<PosadaGameId>("ruleta");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const rouletteApiRef = useRef<PosadaRouletteRemoteApi | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const activeGame: PosadaGameItem =
    POSADA_GAMES.find((g) => g.id === activeGameId) || POSADA_GAMES[0];

  const getLatestState = useCallback((): PosadaTVState => {
    return {
      route: "ruleta",
      soundEnabled: soundEnabledRef.current,
      updatedAt: Date.now(),
      ruleta: rouletteApiRef.current?.getState() ?? {
        isSpinning: false,
        activeCount: 32,
        totalCount: 32,
        modalOpen: false,
      },
    };
  }, []);

  const handleRemoteCommand = useCallback((cmd: PosadaRemoteCommand) => {
    switch (cmd.type) {
      case "tv:toggle-sound":
        setSoundEnabled((s) => !s);
        break;
      case "tv:confetti":
        setConfettiKey((k) => k + 1);
        break;
      case "ruleta:spin-single":
        setActiveGameId("ruleta");
        rouletteApiRef.current?.spinSingle();
        break;
      case "ruleta:draw-teams":
        setActiveGameId("ruleta");
        rouletteApiRef.current?.drawTeams6v6();
        break;
      case "ruleta:draw-group10":
        setActiveGameId("ruleta");
        rouletteApiRef.current?.drawGroup10();
        break;
      case "ruleta:close-modal":
        rouletteApiRef.current?.closeModal();
        break;
      case "ruleta:activate-all":
        rouletteApiRef.current?.activateAll();
        break;
      case "ruleta:exclude-last":
        rouletteApiRef.current?.excludeLast();
        break;
    }
  }, []);

  const { tvMode, status, enableTVMode, disableTVMode, broadcastState } =
    usePosadaTVRemote("ruleta", handleRemoteCommand, getLatestState);

  useEffect(() => {
    if (tvMode) {
      broadcastState();
    }
  }, [soundEnabled, tvMode, broadcastState]);

  const handleRouletteStateChange = useCallback(
    (ruletaState: NonNullable<PosadaTVState["ruleta"]>) => {
      if (!tvMode) return;
      broadcastState({
        route: "ruleta",
        soundEnabled: soundEnabledRef.current,
        updatedAt: Date.now(),
        ruleta: ruletaState,
      });
    },
    [tvMode, broadcastState]
  );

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

  const triggerConfetti = () => {
    setConfettiKey((k) => k + 1);
  };

  return (
    <div
      className="min-h-screen bg-[#070506] text-amber-50 font-sans selection:bg-amber-400 selection:text-stone-950 overflow-x-hidden"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 35% at 50% 0%, rgba(212,162,56,0.12), transparent 70%), radial-gradient(ellipse 45% 30% at 15% 20%, rgba(127,29,29,0.12), transparent 70%), radial-gradient(ellipse 45% 30% at 85% 20%, rgba(6,95,70,0.10), transparent 70%)",
      }}
    >
      <ConfettiOverlay burstKey={confettiKey} />

      {/* ============================================================ */}
      {/* HEADER MINIMALISTA DE GALA + TABS DE JUEGOS */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#070506]/90 backdrop-blur-md border-b border-amber-500/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-base sm:text-xl font-black font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#fff3c4] via-[#e8b949] to-[#c98e1e] truncate">
              Posada Pineda 2026
            </h1>

            <div className="flex items-center gap-2 shrink-0">
              <PosadaTVButton
                tvMode={tvMode}
                status={status}
                onEnable={enableTVMode}
                onDisable={disableTVMode}
              />

              <button
                onClick={() => setSoundEnabled((s) => !s)}
                className="w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-300 flex items-center justify-center transition-colors hover:border-amber-400/50"
                title={soundEnabled ? "Silenciar sonidos" : "Activar sonidos"}
                aria-label="Sonido"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-stone-500" />
                )}
              </button>

              <button
                onClick={toggleFullscreen}
                className="hidden sm:flex w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-200 hover:border-amber-400/50 items-center justify-center transition-colors"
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

          {/* Horizontal Game Menu Pills */}
          <nav
            aria-label="Menú de juegos de la posada"
            className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar"
          >
            {POSADA_GAMES.map((game) => {
              const isSelected = activeGameId === game.id;
              const pillClasses = `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors shrink-0 border ${
                isSelected
                  ? "bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 border-amber-200"
                  : game.status === "ready"
                  ? "bg-[#120d0a] text-amber-100 border-amber-500/25 hover:border-amber-400/60"
                  : "bg-[#0c0807] text-stone-400 border-stone-800 hover:text-amber-100 hover:border-amber-500/30"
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
                          ? "bg-stone-950/20 text-stone-950"
                          : "bg-stone-900 text-stone-400"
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
      {/* CONTENIDO PRINCIPAL */}
      {/* ============================================================ */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-16">
        {activeGameId === "ruleta" ? (
          <PosadaRoulette
            soundEnabled={soundEnabled}
            onCelebrate={triggerConfetti}
            remoteApiRef={rouletteApiRef}
            onRemoteStateChange={handleRouletteStateChange}
          />
        ) : (
          <section className="max-w-md mx-auto my-14 rounded-3xl bg-[#100b09] border border-amber-500/25 p-8 sm:p-10 text-center space-y-5">
            <span className="text-5xl block">{activeGame.emoji}</span>

            <h2 className="text-2xl sm:text-3xl font-black text-amber-50 font-display">
              {activeGame.title}
            </h2>

            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Lock className="w-3.5 h-3.5" />
              Próximamente
            </span>

            <div className="pt-2">
              <button
                onClick={() => setActiveGameId("ruleta")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs uppercase tracking-wider active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a la Ruleta Digital</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
