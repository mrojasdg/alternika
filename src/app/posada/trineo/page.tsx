"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  Check,
  SkipForward,
  Images,
  Trophy,
  Clock,
  X,
} from "lucide-react";
import { shuffleArray } from "@/components/posada/posadaData";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";
import {
  playAdvanceSound,
  playPassSound,
  playCountdownBeep,
  playTimeUpSound,
  unlockPosadaAudio,
} from "@/components/posada/posadaSounds";
import { PosadaTVButton } from "@/components/posada/PosadaTVButton";
import {
  PosadaRemoteCommand,
  PosadaTVState,
  readTVRemotePassword,
  usePosadaTVRemote,
} from "@/lib/posada-remote";

interface TrineoCard {
  id: string;
  title: string;
  src: string;
  width: number;
  height: number;
}

type GamePhase = "locked" | "ready" | "playing" | "finished";

const ROUND_SECONDS = 240; // 4 minutos exactos

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TrineoGamePage() {
  const [phase, setPhase] = useState<GamePhase>("locked");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [checkingPass, setCheckingPass] = useState(false);

  // Full deck loaded from server only after password unlock
  const [allCards, setAllCards] = useState<TrineoCard[]>([]);
  const [showGalleryPreview, setShowGalleryPreview] = useState(false);

  // Non-repeating shuffled shoe across rounds so every team gets fresh images
  const deckQueueRef = useRef<TrineoCard[]>([]);
  const [currentCard, setCurrentCard] = useState<TrineoCard | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(ROUND_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [passedCount, setPassedCount] = useState<number>(0);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFs);
    return () => document.removeEventListener("fullscreenchange", handleFs);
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

  // Preload upcoming 3 images in background for 0ms instant switching
  const preloadUpcoming = useCallback((queue: TrineoCard[]) => {
    if (typeof window === "undefined") return;
    queue.slice(0, 3).forEach((card) => {
      const img = new window.Image();
      img.src = card.src;
    });
  }, []);

  // Draw next unique random card from shoe (reshuffles cleanly when deck empties)
  const drawNextCard = useCallback(
    (sourceCards: TrineoCard[], excludeId?: string): TrineoCard | null => {
      if (sourceCards.length === 0) return null;

      if (deckQueueRef.current.length === 0) {
        let fresh = shuffleArray(sourceCards);
        if (excludeId && fresh.length > 1 && fresh[0].id === excludeId) {
          // Avoid immediate repeat on deck wraparound
          const swapIdx = Math.floor(Math.random() * (fresh.length - 1)) + 1;
          [fresh[0], fresh[swapIdx]] = [fresh[swapIdx], fresh[0]];
        }
        deckQueueRef.current = fresh;
      }

      const next = deckQueueRef.current.shift() || null;
      preloadUpcoming(deckQueueRef.current);
      return next;
    },
    [preloadUpcoming]
  );

  // Shared unlock helper (used both by manual password form and TV remote)
  const unlockDeckWithPassword = useCallback(
    async (rawPassword: string, autoStartRound = false): Promise<boolean> => {
      const cleaned = rawPassword.trim();
      if (!cleaned) return false;

      setCheckingPass(true);
      setPasswordError(null);
      try {
        const res = await fetch("/api/posada/trineo", {
          method: "GET",
          headers: { "x-trineo-password": cleaned },
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data?.cards)) {
          setPasswordError(data?.error || "Contraseña incorrecta");
          return false;
        }

        const loaded: TrineoCard[] = data.cards;
        setAllCards(loaded);
        deckQueueRef.current = shuffleArray(loaded);
        preloadUpcoming(deckQueueRef.current);
        setPasswordInput("");

        if (autoStartRound && loaded.length > 0) {
          setScore(0);
          setPassedCount(0);
          setSecondsLeft(ROUND_SECONDS);
          setShowGalleryPreview(false);
          const first = deckQueueRef.current.shift() || loaded[0];
          preloadUpcoming(deckQueueRef.current);
          setCurrentCard(first);
          setPhase("playing");
        } else {
          setPhase("ready");
        }
        return true;
      } catch {
        setPasswordError("Error de conexión. Intenta de nuevo.");
        return false;
      } finally {
        setCheckingPass(false);
      }
    },
    [preloadUpcoming]
  );

  // Unlock game with password (verified server-side)
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || checkingPass) return;
    await unlockDeckWithPassword(passwordInput, false);
  };

  // Start / Restart a fresh 4-minute round with new random images for the next team
  const startNewRound = useCallback(() => {
    if (allCards.length === 0) return;
    if (soundEnabled) unlockPosadaAudio();
    setScore(0);
    setPassedCount(0);
    setSecondsLeft(ROUND_SECONDS);
    setShowGalleryPreview(false);

    const first = drawNextCard(allCards, currentCard?.id);
    setCurrentCard(first);
    setPhase("playing");
  }, [allCards, currentCard?.id, drawNextCard, soundEnabled]);

  // Green button: Avanza (+1 punto, next random image)
  const handleAdvance = useCallback(() => {
    if (phase !== "playing") return;
    setScore((s) => s + 1);
    if (soundEnabled) playAdvanceSound();
    const next = drawNextCard(allCards, currentCard?.id);
    setCurrentCard(next);
  }, [phase, soundEnabled, drawNextCard, allCards, currentCard?.id]);

  // Red button: Pasa (0 puntos, next random image)
  const handlePass = useCallback(() => {
    if (phase !== "playing") return;
    setPassedCount((p) => p + 1);
    if (soundEnabled) playPassSound();
    const next = drawNextCard(allCards, currentCard?.id);
    setCurrentCard(next);
  }, [phase, soundEnabled, drawNextCard, allCards, currentCard?.id]);

  // 4-minute countdown timer with crisp 1-second beep from 10 down to 1
  useEffect(() => {
    if (phase !== "playing") return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setPhase("finished");
          setCurrentCard(null); // Hide image immediately when time runs out
          setConfettiKey((k) => k + 1);
          if (soundEnabled) playTimeUpSound();
          return 0;
        }
        const nextSec = prev - 1;
        if (nextSec <= 10 && nextSec >= 1 && soundEnabled) {
          playCountdownBeep(nextSec);
        }
        return nextSec;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, soundEnabled]);

  // Keyboard shortcuts during gameplay (Left/Backspace = Pasa, Right/Space/Enter = Avanza)
  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === "ArrowLeft" || e.key === "Backspace") {
        e.preventDefault();
        handlePass();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, handleAdvance, handlePass]);

  const isLowTime = secondsLeft <= 10 && phase === "playing";

  // Keep latest state snapshot for TV Remote sync
  const stateRef = useRef<PosadaTVState>({
    route: "trineo",
    soundEnabled: true,
    updatedAt: 0,
    trineo: {
      phase: "locked",
      secondsLeft: ROUND_SECONDS,
      score: 0,
      passedCount: 0,
      totalCards: 0,
    },
  });

  stateRef.current = {
    route: "trineo",
    soundEnabled,
    updatedAt: Date.now(),
    trineo: {
      phase,
      secondsLeft,
      score,
      passedCount,
      totalCards: allCards.length,
      currentTitle: phase === "playing" ? currentCard?.title : undefined,
    },
  };

  const getLatestState = useCallback(() => stateRef.current, []);

  const handleRemoteCommand = useCallback(
    (cmd: PosadaRemoteCommand) => {
      switch (cmd.type) {
        case "tv:toggle-sound":
          setSoundEnabled((s) => !s);
          break;
        case "tv:confetti":
          setConfettiKey((k) => k + 1);
          break;
        case "trineo:unlock":
          if (phase === "locked" && cmd.password) {
            void unlockDeckWithPassword(cmd.password, false);
          }
          break;
        case "trineo:start":
          if (allCards.length > 0) {
            startNewRound();
          } else {
            const pass = cmd.password || readTVRemotePassword();
            if (pass) {
              void unlockDeckWithPassword(pass, true);
            }
          }
          break;
        case "trineo:advance":
          handleAdvance();
          break;
        case "trineo:pass":
          handlePass();
          break;
        case "trineo:stop":
          if (phase === "playing" || phase === "finished") {
            setPhase("ready");
            setCurrentCard(null);
          }
          break;
      }
    },
    [
      phase,
      allCards.length,
      startNewRound,
      handleAdvance,
      handlePass,
      unlockDeckWithPassword,
    ]
  );

  const { tvMode, status, enableTVMode, disableTVMode, broadcastState } =
    usePosadaTVRemote("trineo", handleRemoteCommand, getLatestState);

  // Auto-unlock Trineo on TV when arriving via remote navigation with verified password
  const autoUnlockedRef = useRef(false);
  useEffect(() => {
    if (!tvMode || phase !== "locked" || autoUnlockedRef.current) return;
    const savedPass = readTVRemotePassword();
    if (savedPass) {
      autoUnlockedRef.current = true;
      void unlockDeckWithPassword(savedPass, false);
    }
  }, [tvMode, phase, unlockDeckWithPassword]);

  // Push live state to phone whenever game state changes
  useEffect(() => {
    if (tvMode) {
      broadcastState(stateRef.current);
    }
  }, [
    tvMode,
    phase,
    secondsLeft,
    score,
    passedCount,
    allCards.length,
    currentCard?.id,
    soundEnabled,
    broadcastState,
  ]);

  // =========================================================================
  // VIEW 1: LOCKED (PASSWORD GATE: Batmanabrira)
  // =========================================================================
  if (phase === "locked") {
    return (
      <div className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans flex flex-col">
        <header className="border-b border-amber-500/15 px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href="/posada"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 hover:text-amber-100"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Posada Pineda 2026</span>
          </Link>
          <PosadaTVButton
            tvMode={tvMode}
            status={status}
            onEnable={enableTVMode}
            onDisable={disableTVMode}
          />
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={handleUnlock}
            className="w-full max-w-sm rounded-3xl bg-[#100b09] border border-amber-500/30 p-7 sm:p-8 space-y-5 text-center shadow-2xl"
          >
            <span className="text-5xl block">🛷</span>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#fff3c4] via-[#e8b949] to-[#c98e1e] font-display">
                Trineo Navideño
              </h1>
              <p className="text-xs text-amber-200/70">
                Sección protegida hasta el día del evento
              </p>
            </div>

            <div className="relative text-left">
              <input
                type={showPasswordText ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError(null);
                }}
                placeholder="Contraseña…"
                autoFocus
                className="w-full rounded-xl bg-[#090605] border border-amber-500/35 focus:border-amber-300 pl-4 pr-11 py-3 text-sm text-white placeholder:text-stone-500 focus:outline-none"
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
              <p className="text-xs font-semibold text-rose-300">
                {passwordError}
              </p>
            )}

            <button
              type="submit"
              disabled={!passwordInput.trim() || checkingPass}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] disabled:opacity-40 text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Lock className="w-4 h-4" />
              <span>{checkingPass ? "Verificando…" : "Desbloquear Juego"}</span>
            </button>
          </form>
        </main>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: PLAYING (FULL HD 1920x1080 LOCKED TO 100dvh — MATCHES SKETCH!)
  // =========================================================================
  if (phase === "playing" && currentCard) {
    return (
      <div className="h-[100dvh] w-full bg-[#070506] text-amber-50 font-sans flex flex-col overflow-hidden select-none">
        {/* Compact Top Bar: Back | Giant 4:00 Timer | Score + Sound + Fullscreen */}
        <header className="shrink-0 h-14 sm:h-16 px-3 sm:px-6 border-b border-amber-500/15 bg-[#0a0706] flex items-center justify-between gap-2">
          <button
            onClick={() => {
              setPhase("ready");
              setCurrentCard(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200/80 hover:text-amber-100"
          >
            <X className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Detener</span>
          </button>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-4 sm:px-6 py-1.5 rounded-full border font-mono font-black text-xl sm:text-3xl tracking-wider ${
              isLowTime
                ? "bg-red-600/25 border-red-500 text-red-300 animate-pulse"
                : "bg-[#140e0a] border-amber-400/40 text-amber-300"
            }`}
          >
            <Clock className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            <span>{formatClock(secondsLeft)}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 sm:px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-black text-xs sm:text-base">
              {score} {score === 1 ? "pt" : "pts"}
            </span>

            <PosadaTVButton
              tvMode={tvMode}
              status={status}
              onEnable={enableTVMode}
              onDisable={disableTVMode}
            />

            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className="w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-300 flex items-center justify-center"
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
              className="hidden sm:flex w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-200 items-center justify-center"
              aria-label="Pantalla completa"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* 1. TITLE IN HUGE LETTERS (Top of Sketch) */}
        <div className="shrink-0 w-full px-4 pt-3 pb-2 sm:pt-4 sm:pb-3 text-center">
          <h1 className="font-display font-black text-3xl sm:text-5xl lg:text-6xl xl:text-7xl tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-[#fff3c4] via-white to-[#f0c451] truncate">
            {currentCard.title}
          </h1>
        </div>

        {/* 2. PHOTOGRAPH (Centered, fills maximum possible space in Full HD without losing buttons) */}
        <main className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto px-3 sm:px-8 py-1 sm:py-2 flex items-center justify-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={currentCard.id}
            src={currentCard.src}
            alt={currentCard.title}
            className="max-h-full max-w-full w-auto h-full object-contain rounded-2xl border border-amber-400/25 shadow-[0_20px_60px_rgba(0,0,0,0.85)] bg-black/50"
          />
        </main>

        {/* 3. BOTTOM ACTION BUTTONS (Red "Pasa" Left | Green "Avanza" Right — Exact Sketch Layout) */}
        <footer className="shrink-0 w-full max-w-5xl mx-auto px-3 sm:px-8 pt-2 pb-4 sm:pt-3 sm:pb-6 flex items-center justify-between gap-4 sm:gap-10">
          <button
            type="button"
            onClick={handlePass}
            className="flex-1 sm:flex-none sm:min-w-[240px] lg:min-w-[300px] py-4 sm:py-5 px-6 rounded-2xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-display font-black text-xl sm:text-3xl tracking-wide shadow-[0_10px_30px_rgba(220,38,38,0.4)] transition-transform inline-flex items-center justify-center gap-2.5"
          >
            <SkipForward className="w-6 h-6 sm:w-8 sm:h-8" />
            <span>Pasa</span>
          </button>

          <button
            type="button"
            onClick={handleAdvance}
            className="flex-1 sm:flex-none sm:min-w-[240px] lg:min-w-[300px] py-4 sm:py-5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-display font-black text-xl sm:text-3xl tracking-wide shadow-[0_10px_30px_rgba(5,150,105,0.45)] transition-transform inline-flex items-center justify-center gap-2.5"
          >
            <Check className="w-7 h-7 sm:w-9 sm:h-9 stroke-[3]" />
            <span>Avanza</span>
          </button>
        </footer>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: TIME UP (IMAGE HIDDEN + "¡SE ACABÓ!" + RESTART FOR NEXT TEAM)
  // =========================================================================
  if (phase === "finished") {
    return (
      <div className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans flex flex-col">
        <ConfettiOverlay burstKey={confettiKey} />

        <header className="border-b border-amber-500/15 px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href="/posada"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Posada</span>
          </Link>
          <div className="flex items-center gap-2">
            <PosadaTVButton
              tvMode={tvMode}
              status={status}
              onEnable={enableTVMode}
              onDisable={disableTVMode}
            />
            <button
              onClick={toggleFullscreen}
              className="hidden sm:flex w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-200 items-center justify-center"
              aria-label="Pantalla completa"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-5">
          <section className="w-full max-w-xl rounded-3xl bg-[#100b09] border-2 border-amber-400/50 p-8 sm:p-12 text-center space-y-6 shadow-[0_0_80px_rgba(212,162,56,0.2)]">
            <span className="text-6xl block">⏰</span>

            <h1 className="text-4xl sm:text-6xl font-black font-display uppercase tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-amber-200 to-rose-300">
              ¡Se acabó el tiempo!
            </h1>

            <div className="py-3 flex items-center justify-center gap-8 border-y border-amber-500/20">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  Puntos
                </p>
                <p className="text-5xl sm:text-6xl font-black text-white font-display">
                  {score}
                </p>
              </div>
              <div className="h-12 w-px bg-amber-500/20" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-rose-400">
                  Pasadas
                </p>
                <p className="text-5xl sm:text-6xl font-black text-stone-300 font-display">
                  {passedCount}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={startNewRound}
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] hover:brightness-110 text-stone-950 font-black text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Volver a comenzar (Otro equipo)</span>
              </button>

              <button
                onClick={() => setPhase("ready")}
                className="w-full sm:w-auto px-6 py-4 rounded-full bg-stone-900 border border-amber-500/25 text-amber-200 font-bold text-xs uppercase tracking-wider"
              >
                Menú Trineo
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: READY / UNLOCKED LOBBY + OPTIONAL IMAGE GALLERY PREVIEW
  // =========================================================================
  return (
    <div
      className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans flex flex-col"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 35% at 50% 0%, rgba(212,162,56,0.14), transparent 70%)",
      }}
    >
      <header className="sticky top-0 z-40 bg-[#070506]/90 backdrop-blur-md border-b border-amber-500/15 px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <Link
          href="/posada"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 hover:text-amber-100"
        >
          <ArrowLeft className="w-4 h-4 text-amber-400" />
          <span>Posada Pineda 2026</span>
        </Link>

        <div className="flex items-center gap-2">
          <PosadaTVButton
            tvMode={tvMode}
            status={status}
            onEnable={enableTVMode}
            onDisable={disableTVMode}
          />

          <button
            onClick={() => setSoundEnabled((s) => !s)}
            className="w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-300 flex items-center justify-center"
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
            className="hidden sm:flex w-9 h-9 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-200 items-center justify-center"
            title="Modo TV / Pantalla completa"
            aria-label="Pantalla completa"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 flex flex-col items-center justify-center gap-8">
        <section className="max-w-xl w-full text-center space-y-5">
          <span className="text-6xl block">🛷</span>

          <h1 className="text-4xl sm:text-6xl font-black font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fff3c4] via-[#e8b949] to-[#a67418]">
            Trineo Navideño
          </h1>

          <p className="text-sm sm:text-base text-amber-100/80">
            <strong className="text-amber-300">{allCards.length} imágenes</strong>{" "}
            listas en orden aleatorio ·{" "}
            <strong className="text-white">4:00 minutos</strong> por equipo.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={startNewRound}
              className="w-full sm:w-auto px-10 py-4 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] hover:brightness-110 text-stone-950 font-black text-sm sm:text-base uppercase tracking-wider inline-flex items-center justify-center gap-2.5 shadow-[0_10px_35px_rgba(228,176,56,0.35)] active:scale-95 transition-transform"
            >
              <Play className="w-5 h-5 fill-stone-950" />
              <span>Comenzar Juego (4:00)</span>
            </button>

            <button
              onClick={() => setShowGalleryPreview((v) => !v)}
              className="w-full sm:w-auto px-6 py-4 rounded-full bg-[#120d0a] hover:bg-[#1c140e] border border-amber-500/30 text-amber-200 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              <Images className="w-4 h-4 text-amber-300" />
              <span>
                {showGalleryPreview
                  ? "Ocultar imágenes"
                  : `Ver las ${allCards.length} imágenes`}
              </span>
            </button>
          </div>

          <p className="hidden sm:block text-[11px] font-mono text-stone-500 pt-1">
            Atajos en laptop/TV: Flecha izquierda = Pasa · Flecha derecha /
            Espacio = Avanza
          </p>
        </section>

        {/* Optional Admin Preview of All 41 Images */}
        {showGalleryPreview && (
          <section className="w-full pt-6 border-t border-amber-500/15 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-widest text-amber-300 inline-flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                Catálogo completo ({allCards.length})
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {allCards.map((card) => (
                <article
                  key={card.id}
                  className="rounded-2xl overflow-hidden bg-[#100b09] border border-amber-500/20 flex flex-col"
                >
                  <div className="aspect-square bg-black/60 flex items-center justify-center p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.src}
                      alt={card.title}
                      loading="lazy"
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  </div>
                  <p className="px-2.5 py-2 text-xs font-bold text-amber-100 text-center truncate border-t border-amber-500/15">
                    {card.title}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
