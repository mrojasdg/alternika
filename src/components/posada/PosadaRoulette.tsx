"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Users,
  UserCheck,
  RotateCcw,
  Plus,
  Check,
  X,
  Shuffle,
  UserMinus,
  Copy,
  History,
  Crown,
  Flame,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  Participant,
  WHEEL_SLICE_COLORS,
  createDefaultParticipants,
  shuffleArray,
} from "./posadaData";
import {
  playTickSound,
  playWinFanfare,
  playGroupRevealFanfare,
} from "./posadaSounds";

type DrawMode = "single" | "teams6v6" | "group10";

interface SingleResult {
  type: "single";
  winner: Participant;
  timestamp: string;
}

interface TeamsResult {
  type: "teams6v6";
  teamA: Participant[];
  teamB: Participant[];
  timestamp: string;
}

interface Group10Result {
  type: "group10";
  members: Participant[];
  timestamp: string;
}

type DrawResult = SingleResult | TeamsResult | Group10Result;

interface PosadaRouletteProps {
  soundEnabled: boolean;
  onCelebrate: () => void;
}

const STORAGE_KEY = "alternika_posada_participants_v1";

function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PosadaRoulette({
  soundEnabled,
  onCelebrate,
}: PosadaRouletteProps) {
  const [participants, setParticipants] = useState<Participant[]>(() =>
    createDefaultParticipants()
  );
  const [hydrated, setHydrated] = useState(false);

  const [newName, setNewName] = useState("");
  const [autoExcludeSingle, setAutoExcludeSingle] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [activeMode, setActiveMode] = useState<DrawMode | null>(null);
  const [pointerName, setPointerName] = useState<string>("");
  const [pointerKick, setPointerKick] = useState(false);

  const [currentResult, setCurrentResult] = useState<DrawResult | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [history, setHistory] = useState<DrawResult[]>([]);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);
  const [rightTab, setRightTab] = useState<"participants" | "history">(
    "participants"
  );

  // Wheel animation refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const lightsPhaseRef = useRef<number>(0);

  // Load saved participants from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setParticipants(parsed);
        }
      }
    } catch {
      // Fallback to default list
    }
    setHydrated(true);
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
    } catch {
      // Ignore storage quota errors
    }
  }, [participants, hydrated]);

  const activeParticipants = participants.filter((p) => p.active);

  // Helper: get index under the top 12-o'clock pointer (-PI/2)
  const getSliceIndexAtRotation = useCallback(
    (rotation: number, count: number): number => {
      if (count <= 0) return 0;
      const twoPi = Math.PI * 2;
      const sliceAngle = twoPi / count;
      const rel = ((-Math.PI / 2 - rotation) % twoPi + twoPi) % twoPi;
      return Math.floor(rel / sliceAngle) % count;
    },
    []
  );

  // Draw the HiDPI Canvas Roulette Wheel
  const drawWheel = useCallback(
    (rotation: number, lightPhase: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const list = activeParticipants;
      const dpr = window.devicePixelRatio || 1;
      const displaySize = canvas.clientWidth || 500;
      const pixelSize = Math.round(displaySize * dpr);

      if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
        canvas.width = pixelSize;
        canvas.height = pixelSize;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displaySize, displaySize);

      const cx = displaySize / 2;
      const cy = displaySize / 2;
      const outerRadius = displaySize / 2 - 6;
      const rimThickness = Math.max(14, displaySize * 0.036);
      const wheelRadius = outerRadius - rimThickness;

      // Outer festive golden metallic rim
      const rimGrad = ctx.createLinearGradient(0, 0, displaySize, displaySize);
      rimGrad.addColorStop(0, "#fef08a");
      rimGrad.addColorStop(0.35, "#d97706");
      rimGrad.addColorStop(0.7, "#fbbf24");
      rimGrad.addColorStop(1, "#92400e");

      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = rimGrad;
      ctx.fill();

      // Inner dark bezel ring
      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius + 3, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1120";
      ctx.fill();

      // Marquee holiday lights around the outer rim
      const bulbCount = 24;
      const bulbRingRadius = wheelRadius + rimThickness * 0.52;
      for (let i = 0; i < bulbCount; i++) {
        const angle = (i * Math.PI * 2) / bulbCount;
        const bx = cx + Math.cos(angle) * bulbRingRadius;
        const by = cy + Math.sin(angle) * bulbRingRadius;
        const isLit = (i + Math.floor(lightPhase)) % 2 === 0;

        ctx.beginPath();
        ctx.arc(bx, by, Math.max(3, displaySize * 0.0085), 0, Math.PI * 2);
        if (isLit) {
          ctx.fillStyle = "#fffbeb";
          ctx.shadowColor = "#fde047";
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = "rgba(120, 53, 15, 0.75)";
          ctx.shadowBlur = 0;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // If no active participants
      if (list.length === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.font = `700 ${Math.round(displaySize * 0.04)}px "Century Gothic", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Activa participantes", cx, cy - 10);
        ctx.fillText("para girar", cx, cy + 16);
        ctx.restore();
        return;
      }

      const count = list.length;
      const sliceAngle = (Math.PI * 2) / count;

      // Draw slices
      for (let i = 0; i < count; i++) {
        const startAngle = rotation + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        const palette = WHEEL_SLICE_COLORS[i % WHEEL_SLICE_COLORS.length];

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, wheelRadius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = palette.bg;
        ctx.fill();

        // Subtle slice border line
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = count > 20 ? 1 : 1.5;
        ctx.stroke();

        // Draw participant name radially
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startAngle + sliceAngle / 2);

        // Adaptive font size for crisp readability even with 28 names
        let baseFont = displaySize * 0.029;
        if (count > 24) baseFont = displaySize * 0.0245;
        else if (count > 16) baseFont = displaySize * 0.027;
        else if (count <= 8) baseFont = displaySize * 0.036;

        const fontSize = Math.max(9.5, Math.min(18, baseFont));
        ctx.font = `700 ${fontSize}px Inter, "Century Gothic", system-ui, sans-serif`;
        ctx.fillStyle = palette.text;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";

        // Subtle text shadow for crisp contrast on colored slices
        if (palette.text === "#ffffff") {
          ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
          ctx.shadowBlur = 3;
        }

        const labelRadius = wheelRadius - Math.max(10, displaySize * 0.026);
        const maxLabelWidth = wheelRadius * 0.62;
        let label = list[i].name;
        if (ctx.measureText(label).width > maxLabelWidth) {
          while (
            label.length > 3 &&
            ctx.measureText(label + "…").width > maxLabelWidth
          ) {
            label = label.slice(0, -1);
          }
          label += "…";
        }

        ctx.fillText(label, labelRadius, 0);
        ctx.restore();
      }

      // Subtle glossy depth overlay across wheel
      const depthGrad = ctx.createRadialGradient(
        cx,
        cy,
        wheelRadius * 0.18,
        cx,
        cy,
        wheelRadius
      );
      depthGrad.addColorStop(0, "rgba(0, 0, 0, 0.25)");
      depthGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
      depthGrad.addColorStop(0.92, "rgba(0, 0, 0, 0.08)");
      depthGrad.addColorStop(1, "rgba(0, 0, 0, 0.35)");

      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
      ctx.fillStyle = depthGrad;
      ctx.fill();

      // Golden pegs along slice borders
      const pegRadius = wheelRadius - 4;
      for (let i = 0; i < count; i++) {
        const angle = rotation + i * sliceAngle;
        const px = cx + Math.cos(angle) * pegRadius;
        const py = cy + Math.sin(angle) * pegRadius;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, displaySize * 0.005), 0, Math.PI * 2);
        ctx.fillStyle = "#fef3c7";
        ctx.fill();
      }

      ctx.restore();
    },
    [activeParticipants]
  );

  // Redraw wheel when participants or window size change
  useEffect(() => {
    drawWheel(rotationRef.current, lightsPhaseRef.current);

    const handleResize = () => {
      drawWheel(rotationRef.current, lightsPhaseRef.current);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [drawWheel]);

  // Subtle idle twinkling lights when not spinning
  useEffect(() => {
    if (isSpinning) return;
    const interval = setInterval(() => {
      lightsPhaseRef.current += 1;
      drawWheel(rotationRef.current, lightsPhaseRef.current);
    }, 650);
    return () => clearInterval(interval);
  }, [isSpinning, drawWheel]);

  // Cleanup animation frame on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Core smooth wheel spin engine
  const runWheelAnimation = useCallback(
    (
      durationMs: number,
      targetRotation: number,
      onComplete: () => void,
      power = 4
    ) => {
      const startRotation = rotationRef.current;
      const totalDelta = targetRotation - startRotation;
      const startTime = performance.now();
      let lastSliceIdx = getSliceIndexAtRotation(
        startRotation,
        activeParticipants.length
      );
      let kickTimeout: ReturnType<typeof setTimeout> | null = null;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, power);

        const currentRot = startRotation + totalDelta * eased;
        rotationRef.current = currentRot;
        lightsPhaseRef.current = elapsed / 110;

        drawWheel(currentRot, lightsPhaseRef.current);

        if (activeParticipants.length > 0) {
          const sliceIdx = getSliceIndexAtRotation(
            currentRot,
            activeParticipants.length
          );
          if (sliceIdx !== lastSliceIdx) {
            lastSliceIdx = sliceIdx;
            setPointerName(activeParticipants[sliceIdx]?.name || "");
            if (soundEnabled) {
              playTickSound(0.11 + (1 - progress) * 0.05);
            }
            setPointerKick(true);
            if (kickTimeout) clearTimeout(kickTimeout);
            kickTimeout = setTimeout(() => setPointerKick(false), 55);
          }
        }

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          rotationRef.current = targetRotation;
          drawWheel(targetRotation, lightsPhaseRef.current);
          onComplete();
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [activeParticipants, drawWheel, getSliceIndexAtRotation, soundEnabled]
  );

  // ========================================================
  // ACCIÓN 1: SORTEAR 1 PERSONA AL AZAR
  // ========================================================
  const handleSpinSingle = () => {
    if (isSpinning) return;
    setWarningMsg(null);

    if (activeParticipants.length === 0) {
      setWarningMsg("No hay participantes activos. Activa al menos 1 persona.");
      return;
    }

    setIsSpinning(true);
    setActiveMode("single");
    setShowResultModal(false);

    const pool = activeParticipants;
    const count = pool.length;
    const winnerIdx = Math.floor(Math.random() * count);
    const winner = pool[winnerIdx];

    const twoPi = Math.PI * 2;
    const sliceAngle = twoPi / count;
    // Slight natural random offset within the slice (avoiding border lines)
    const jitter = (Math.random() - 0.5) * 0.6;
    const targetMod =
      ((-Math.PI / 2 - (winnerIdx + 0.5 + jitter) * sliceAngle) % twoPi +
        twoPi) %
      twoPi;
    const currentMod = ((rotationRef.current % twoPi) + twoPi) % twoPi;
    const deltaMod = (targetMod - currentMod + twoPi) % twoPi;
    const fullSpins = 6 + Math.floor(Math.random() * 3); // 6-8 exciting full spins
    const finalRotation = rotationRef.current + fullSpins * twoPi + deltaMod;

    runWheelAnimation(
      4600,
      finalRotation,
      () => {
        setIsSpinning(false);
        setActiveMode(null);
        setPointerName(winner.name);

        const result: SingleResult = {
          type: "single",
          winner,
          timestamp: formatTimeNow(),
        };
        setCurrentResult(result);
        setHistory((prev) => [result, ...prev].slice(0, 15));
        setShowResultModal(true);

        if (soundEnabled) playWinFanfare();
        onCelebrate();

        if (autoExcludeSingle) {
          setParticipants((prev) =>
            prev.map((p) => (p.id === winner.id ? { ...p, active: false } : p))
          );
        }
      },
      4
    );
  };

  // ========================================================
  // ACCIÓN 2: EQUIPOS DE 2 (6 vs 6 — SÚPER RÁPIDO)
  // ========================================================
  const handleDrawTeams6v6 = () => {
    if (isSpinning) return;
    setWarningMsg(null);

    if (activeParticipants.length < 12) {
      setWarningMsg(
        `Necesitas al menos 12 participantes activos para armar 6 vs 6 (actualmente hay ${activeParticipants.length}). Usa "Activar todos" abajo.`
      );
      return;
    }

    setIsSpinning(true);
    setActiveMode("teams6v6");
    setShowResultModal(false);

    const picked12 = shuffleArray(activeParticipants).slice(0, 12);
    const teamA = picked12.slice(0, 6);
    const teamB = picked12.slice(6, 12);

    const finalRotation =
      rotationRef.current + (3.4 + Math.random() * 1.4) * Math.PI * 2;

    runWheelAnimation(
      1650,
      finalRotation,
      () => {
        setIsSpinning(false);
        setActiveMode(null);

        const result: TeamsResult = {
          type: "teams6v6",
          teamA,
          teamB,
          timestamp: formatTimeNow(),
        };
        setCurrentResult(result);
        setHistory((prev) => [result, ...prev].slice(0, 15));
        setShowResultModal(true);

        if (soundEnabled) playGroupRevealFanfare();
        onCelebrate();
      },
      3
    );
  };

  // ========================================================
  // ACCIÓN 3: ESCOGER 10 PERSONAS RÁPIDO
  // ========================================================
  const handleDrawGroup10 = () => {
    if (isSpinning) return;
    setWarningMsg(null);

    if (activeParticipants.length < 10) {
      setWarningMsg(
        `Necesitas al menos 10 participantes activos para sacar 10 personas (actualmente hay ${activeParticipants.length}). Usa "Activar todos" abajo.`
      );
      return;
    }

    setIsSpinning(true);
    setActiveMode("group10");
    setShowResultModal(false);

    const members = shuffleArray(activeParticipants).slice(0, 10);
    const finalRotation =
      rotationRef.current + (3.4 + Math.random() * 1.4) * Math.PI * 2;

    runWheelAnimation(
      1650,
      finalRotation,
      () => {
        setIsSpinning(false);
        setActiveMode(null);

        const result: Group10Result = {
          type: "group10",
          members,
          timestamp: formatTimeNow(),
        };
        setCurrentResult(result);
        setHistory((prev) => [result, ...prev].slice(0, 15));
        setShowResultModal(true);

        if (soundEnabled) playGroupRevealFanfare();
        onCelebrate();
      },
      3
    );
  };

  // Participant management handlers
  const handleToggleParticipant = (id: string) => {
    if (isSpinning) return;
    setWarningMsg(null);
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  };

  const handleExcludeList = (ids: string[]) => {
    const idSet = new Set(ids);
    setParticipants((prev) =>
      prev.map((p) => (idSet.has(p.id) ? { ...p, active: false } : p))
    );
  };

  const handleActivateAll = () => {
    setWarningMsg(null);
    setParticipants((prev) => prev.map((p) => ({ ...p, active: true })));
  };

  const handleResetDefaultList = () => {
    if (isSpinning) return;
    setWarningMsg(null);
    setParticipants(createDefaultParticipants());
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setParticipants((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: trimmed,
        active: true,
      },
    ]);
    setNewName("");
  };

  const handleDeleteParticipant = (id: string) => {
    if (isSpinning) return;
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCopyResultText = (res: DrawResult) => {
    let text = "";
    if (res.type === "single") {
      text = `🎄 Ganador de la Ruleta Posada: ${res.winner.name}`;
    } else if (res.type === "teams6v6") {
      text = `🎄 EQUIPOS POSADA (6 vs 6)\n\n🔴 EQUIPO ROJO:\n${res.teamA
        .map((p, i) => `${i + 1}. ${p.name}`)
        .join("\n")}\n\n🟢 EQUIPO VERDE:\n${res.teamB
        .map((p, i) => `${i + 1}. ${p.name}`)
        .join("\n")}`;
    } else {
      text = `🎄 10 SELECCIONADOS POSADA:\n${res.members
        .map((p, i) => `${i + 1}. ${p.name}`)
        .join("\n")}`;
    }
    navigator.clipboard?.writeText(text);
    setCopiedResult(true);
    setTimeout(() => setCopiedResult(false), 2200);
  };

  return (
    <div className="space-y-8">
      {/* Main Grid: Wheel Stage (Left/Center) + Controls & Participants (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* ============================================================ */}
        {/* COLUMNA IZQUIERDA (7 cols): RULETA + 3 BOTONES PRINCIPALES */}
        {/* ============================================================ */}
        <div className="xl:col-span-7 flex flex-col items-center">
          {/* Card Escenario de Ruleta */}
          <div className="w-full rounded-[2rem] bg-gradient-to-b from-[#0f1c2e]/90 via-[#0a1424]/95 to-[#070f1d]/95 border border-amber-400/20 shadow-[0_20px_70px_rgba(0,0,0,0.65)] p-4 sm:p-6 lg:p-8 relative overflow-hidden">
            {/* Festive corner ambient lights */}
            <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-rose-600/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

            {/* Top Live Ticker Pill */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mb-4 sm:mb-5 relative z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Adultos / Adolescentes</span>
                <span className="text-amber-200/70">·</span>
                <span className="text-white">
                  {activeParticipants.length} en ruleta
                </span>
              </div>

              {/* Nombre pasando por la flecha en tiempo real */}
              <div className="min-h-[32px] flex items-center justify-center">
                {pointerName ? (
                  <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-slate-950/80 border border-amber-400/40 text-sm font-extrabold text-amber-200 shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <span className="truncate max-w-[200px]">{pointerName}</span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">
                    Listos para girar 🎄
                  </span>
                )}
              </div>
            </div>

            {/* WHEEL CONTAINER */}
            <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[460px] lg:max-w-[510px] aspect-square flex items-center justify-center my-2 select-none">
              {/* Outer soft golden glow behind wheel */}
              <div
                className={`absolute inset-4 rounded-full transition-opacity duration-500 pointer-events-none ${
                  isSpinning
                    ? "bg-amber-400/20 blur-2xl opacity-100"
                    : "bg-amber-500/10 blur-xl opacity-70"
                }`}
              />

              {/* Top Pointer / Flapper at 12 o'clock */}
              <div
                className="absolute -top-3 sm:-top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none transition-transform duration-75"
                style={{
                  transform: `translateX(-50%) rotate(${pointerKick ? -16 : 0}deg)`,
                  transformOrigin: "50% 18%",
                }}
              >
                <svg
                  width="46"
                  height="56"
                  viewBox="0 0 46 56"
                  fill="none"
                  className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]"
                >
                  <defs>
                    <linearGradient
                      id="pointerGrad"
                      x1="0"
                      y1="0"
                      x2="46"
                      y2="56"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#fde047" />
                      <stop offset="0.5" stopColor="#f59e0b" />
                      <stop offset="1" stopColor="#b45309" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M23 54L5 18C3 14 5 4 23 4C41 4 43 14 41 18L23 54Z"
                    fill="url(#pointerGrad)"
                    stroke="#fffbeb"
                    strokeWidth="2.5"
                  />
                  <circle cx="23" cy="17" r="6" fill="#be123c" stroke="#fef08a" strokeWidth="2" />
                </svg>
              </div>

              {/* HiDPI Canvas Wheel */}
              <canvas
                ref={canvasRef}
                className="w-full h-full relative z-10 drop-shadow-[0_14px_35px_rgba(0,0,0,0.7)]"
              />

              {/* Center Interactive Spin Hub Button */}
              <button
                onClick={handleSpinSingle}
                disabled={isSpinning || activeParticipants.length === 0}
                title="Girar ruleta para 1 persona"
                className="absolute z-20 w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-[4px] shadow-[0_0_30px_rgba(251,191,36,0.55)] hover:scale-105 active:scale-95 transition-transform disabled:opacity-70 disabled:cursor-not-allowed group"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-b from-rose-600 to-rose-900 border-2 border-amber-200/80 flex flex-col items-center justify-center text-white shadow-inner">
                  <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase leading-none">
                    {isSpinning ? "..." : "GIRAR"}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-amber-200 font-bold mt-0.5">
                    1 PERSONA
                  </span>
                </div>
              </button>
            </div>

            {/* Warning Banner if not enough active participants */}
            <AnimatePresence>
              {warningMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-3 relative z-10"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{warningMsg}</span>
                  </div>
                  <button
                    onClick={handleActivateAll}
                    className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs whitespace-nowrap transition-colors"
                  >
                    Activar todos
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ============================================================ */}
            {/* LOS 3 BOTONES DE ACCIÓN RÁPIDA SOLICITADOS */}
            {/* ============================================================ */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
              {/* Botón 1: 1 Persona Aleatoria */}
              <button
                onClick={handleSpinSingle}
                disabled={isSpinning}
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-rose-700 to-red-800 hover:from-rose-500 hover:to-red-700 border border-rose-400/50 p-4 text-left shadow-[0_10px_28px_rgba(225,29,72,0.35)] transition-all active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-amber-200 group-hover:scale-110 transition-transform">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25 text-amber-200">
                    {activeMode === "single" ? "Girando…" : "1 al azar"}
                  </span>
                </div>
                <div className="text-base font-black text-white font-display leading-tight">
                  1 Persona
                </div>
                <div className="text-[11px] text-rose-100/80 mt-0.5">
                  Gira la ruleta con suspenso
                </div>
              </button>

              {/* Botón 2: Equipos de 2 (6 vs 6) */}
              <button
                onClick={handleDrawTeams6v6}
                disabled={isSpinning}
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 hover:from-emerald-500 hover:to-teal-700 border border-emerald-400/50 p-4 text-left shadow-[0_10px_28px_rgba(16,185,129,0.3)] transition-all active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-amber-200 group-hover:scale-110 transition-transform">
                    <Users className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25 text-emerald-100">
                    {activeMode === "teams6v6" ? "Armando…" : "Rápido"}
                  </span>
                </div>
                <div className="text-base font-black text-white font-display leading-tight">
                  2 Equipos (6 vs 6)
                </div>
                <div className="text-[11px] text-emerald-100/80 mt-0.5">
                  Saca 6 y 6 al instante
                </div>
              </button>

              {/* Botón 3: 10 Personas */}
              <button
                onClick={handleDrawGroup10}
                disabled={isSpinning}
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 border border-amber-200/70 p-4 text-left shadow-[0_10px_28px_rgba(245,158,11,0.35)] transition-all active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950/15 flex items-center justify-center text-slate-950 group-hover:scale-110 transition-transform">
                    <Flame className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-950/20 text-slate-950">
                    {activeMode === "group10" ? "Sacando…" : "Exprés"}
                  </span>
                </div>
                <div className="text-base font-black text-slate-950 font-display leading-tight">
                  10 Personas
                </div>
                <div className="text-[11px] text-slate-950/80 font-medium mt-0.5">
                  Escoge 10 nombres rápido
                </div>
              </button>
            </div>
          </div>

          {/* ============================================================ */}
          {/* PANEL PERSISTENTE DEL ÚLTIMO RESULTADO (DEBAJO DE LA RULETA) */}
          {/* ============================================================ */}
          {currentResult && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full mt-5 rounded-3xl bg-[#0b1526]/90 border border-amber-400/25 p-5 sm:p-6 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm sm:text-base font-black text-white font-display uppercase tracking-wide">
                    Último Sorteo
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {currentResult.timestamp}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopyResultText(currentResult)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    {copiedResult ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-300" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowResultModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-xs font-bold text-amber-300 transition-colors"
                  >
                    <span>Ver grande</span>
                  </button>
                </div>
              </div>

              {currentResult.type === "single" && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-rose-950/60 to-amber-950/40 border border-amber-400/30 rounded-2xl p-4 sm:p-5">
                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
                      Persona Seleccionada
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-display mt-0.5">
                      🎉 {currentResult.winner.name}
                    </div>
                  </div>
                  <button
                    onClick={handleSpinSingle}
                    disabled={isSpinning}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Girar otra vez</span>
                  </button>
                </div>
              )}

              {currentResult.type === "teams6v6" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Equipo 1 */}
                  <div className="rounded-2xl bg-rose-950/35 border border-rose-500/35 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        Equipo Rojo
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">
                        6 jugadores
                      </span>
                    </div>
                    <ol className="space-y-1.5">
                      {currentResult.teamA.map((p, idx) => (
                        <li
                          key={p.id}
                          className="flex items-center gap-2.5 text-sm font-semibold text-white bg-black/25 px-3 py-1.5 rounded-xl"
                        >
                          <span className="w-5 h-5 rounded-full bg-rose-500/30 text-rose-200 text-[11px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{p.name}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Equipo 2 */}
                  <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/35 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        Equipo Verde
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
                        6 jugadores
                      </span>
                    </div>
                    <ol className="space-y-1.5">
                      {currentResult.teamB.map((p, idx) => (
                        <li
                          key={p.id}
                          className="flex items-center gap-2.5 text-sm font-semibold text-white bg-black/25 px-3 py-1.5 rounded-xl"
                        >
                          <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-200 text-[11px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{p.name}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {currentResult.type === "group10" && (
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentResult.members.map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 bg-amber-400/10 border border-amber-400/25 px-3.5 py-2 rounded-xl text-sm font-bold text-white"
                      >
                        <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="truncate">{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* ============================================================ */}
        {/* COLUMNA DERECHA (5 cols): LISTA DE PARTICIPANTES E HISTORIAL */}
        {/* ============================================================ */}
        <div className="xl:col-span-5 rounded-[2rem] bg-[#0b1526]/90 border border-slate-800/90 shadow-2xl overflow-hidden flex flex-col">
          {/* Header Tabs */}
          <div className="p-4 sm:p-5 border-b border-slate-800/90 bg-[#08101e]/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-slate-800">
                <button
                  onClick={() => setRightTab("participants")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    rightTab === "participants"
                      ? "bg-amber-400 text-slate-950 shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    Participantes ({activeParticipants.length}/
                    {participants.length})
                  </span>
                </button>
                <button
                  onClick={() => setRightTab("history")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    rightTab === "history"
                      ? "bg-amber-400 text-slate-950 shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Historial ({history.length})</span>
                </button>
              </div>
            </div>

            {rightTab === "participants" && (
              <>
                {/* Auto-exclude switch */}
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-amber-400/30 transition-colors">
                  <div>
                    <div className="text-xs font-bold text-slate-200">
                      No repetir ganador (modo 1 persona)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Quita automáticamente a quien ya salió
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoExcludeSingle}
                    onClick={() => setAutoExcludeSingle((v) => !v)}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                      autoExcludeSingle ? "bg-emerald-500" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        autoExcludeSingle ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>

                {/* Add new participant form */}
                <form
                  onSubmit={handleAddParticipant}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Agregar otro participante..."
                    className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-amber-400/70 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newName.trim()}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar</span>
                  </button>
                </form>

                {/* Quick reset actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-400">
                    Toca un nombre para activar o pausar
                  </span>
                  <div className="flex items-center gap-2">
                    {activeParticipants.length < participants.length && (
                      <button
                        onClick={handleActivateAll}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold hover:bg-emerald-500/25 transition-colors"
                      >
                        <Check className="w-3 h-3" />
                        <span>Activar todos</span>
                      </button>
                    )}
                    <button
                      onClick={handleResetDefaultList}
                      title="Restaurar los 28 nombres originales"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reiniciar (28)</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Scrollable Body */}
          <div
            className="p-4 sm:p-5 max-h-[540px] overflow-y-auto"
            data-lenis-prevent
          >
            {rightTab === "participants" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {participants.map((p, idx) => {
                  const sliceColor =
                    WHEEL_SLICE_COLORS[idx % WHEEL_SLICE_COLORS.length].bg;
                  return (
                    <div
                      key={p.id}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${
                        p.active
                          ? "bg-slate-900/75 border-slate-700/80 hover:border-amber-400/50 text-white"
                          : "bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleParticipant(p.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/15"
                          style={{
                            backgroundColor: p.active ? sliceColor : "#334155",
                          }}
                        />
                        <span
                          className={`text-xs sm:text-[13px] font-semibold truncate ${
                            !p.active ? "line-through" : ""
                          }`}
                        >
                          {p.name}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleParticipant(p.id)}
                          title={
                            p.active
                              ? "Pausar de la ruleta"
                              : "Volver a activar"
                          }
                          className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                            p.active
                              ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {p.active ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {p.id.startsWith("custom-") && (
                          <button
                            type="button"
                            onClick={() => handleDeleteParticipant(p.id)}
                            title="Eliminar invitado agregado"
                            className="w-6 h-6 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/25 flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-14 space-y-2">
                <div className="text-3xl">🎡</div>
                <p className="text-sm font-bold text-slate-300">
                  Aún no hay sorteos
                </p>
                <p className="text-xs text-slate-500">
                  Gira la ruleta o arma equipos para ver el historial aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item, idx) => (
                  <button
                    key={`${item.timestamp}-${idx}`}
                    onClick={() => {
                      setCurrentResult(item);
                      setShowResultModal(true);
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/40 transition-all"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">
                        {item.type === "single"
                          ? "1 Persona"
                          : item.type === "teams6v6"
                          ? "Equipos 6 vs 6"
                          : "10 Personas"}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {item.timestamp}
                      </span>
                    </div>
                    {item.type === "single" && (
                      <div className="text-sm font-bold text-white">
                        🎉 {item.winner.name}
                      </div>
                    )}
                    {item.type === "teams6v6" && (
                      <div className="text-xs text-slate-300 line-clamp-2">
                        <strong className="text-rose-300">Rojo:</strong>{" "}
                        {item.teamA.map((p) => p.name).join(", ")} ·{" "}
                        <strong className="text-emerald-300">Verde:</strong>{" "}
                        {item.teamB.map((p) => p.name).join(", ")}
                      </div>
                    )}
                    {item.type === "group10" && (
                      <div className="text-xs text-slate-300 line-clamp-2">
                        {item.members.map((p) => p.name).join(", ")}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MODAL DE CELEBRACIÓN EN PANTALLA GRANDE (IDEAL PARA TV/CEL) */}
      {/* ============================================================ */}
      <AnimatePresence>
        {showResultModal && currentResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowResultModal(false)}
            className="fixed inset-0 z-50 bg-[#030712]/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-[2rem] bg-gradient-to-b from-[#122038] via-[#0b1526] to-[#070e1c] border-2 border-amber-400/50 shadow-[0_0_80px_rgba(251,191,36,0.25)] p-5 sm:p-8 relative overflow-hidden my-auto"
            >
              {/* Festive top glow */}
              <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-amber-400/15 to-transparent pointer-events-none" />

              {/* Close button */}
              <button
                onClick={() => setShowResultModal(false)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-900/90 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center transition-colors z-20"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>

              {/* -------- MODAL: 1 PERSONA -------- */}
              {currentResult.type === "single" && (
                <div className="text-center py-4 sm:py-6 space-y-5 relative z-10">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-widest">
                    <Sparkles className="w-4 h-4" />
                    <span>¡Elegido por la Ruleta!</span>
                  </div>

                  <motion.div
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", bounce: 0.5 }}
                    className="py-4"
                  >
                    <div className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display tracking-tight drop-shadow-lg px-2">
                      {currentResult.winner.name}
                    </div>
                  </motion.div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {!autoExcludeSingle &&
                      participants.find((p) => p.id === currentResult.winner.id)
                        ?.active && (
                        <button
                          onClick={() => {
                            handleExcludeList([currentResult.winner.id]);
                            setShowResultModal(false);
                          }}
                          className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors"
                        >
                          <UserMinus className="w-4 h-4 text-rose-400" />
                          <span>Sacar de la ruleta</span>
                        </button>
                      )}
                    <button
                      onClick={() => {
                        setShowResultModal(false);
                        setTimeout(() => handleSpinSingle(), 120);
                      }}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all active:scale-95"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>Girar de nuevo</span>
                    </button>
                  </div>
                </div>
              )}

              {/* -------- MODAL: EQUIPOS 6 vs 6 -------- */}
              {currentResult.type === "teams6v6" && (
                <div className="space-y-5 relative z-10">
                  <div className="text-center space-y-1 pr-8 sm:pr-0">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-black uppercase tracking-widest">
                      <Users className="w-3.5 h-3.5" />
                      <span>¡Equipos Listos!</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white font-display">
                      Duelo 6 vs 6
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Equipo Rojo */}
                    <div className="rounded-2xl bg-gradient-to-b from-rose-950/75 to-rose-950/35 border-2 border-rose-500/50 p-4 sm:p-5">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-rose-500/25">
                        <span className="text-sm sm:text-base font-black text-rose-300 uppercase tracking-wide">
                          🎅 Equipo Rojo
                        </span>
                        <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-500 text-white">
                          6
                        </span>
                      </div>
                      <ol className="space-y-2">
                        {currentResult.teamA.map((p, idx) => (
                          <motion.li
                            key={p.id}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="flex items-center gap-3 bg-black/30 px-3 py-2 rounded-xl text-sm sm:text-base font-bold text-white"
                          >
                            <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="truncate">{p.name}</span>
                          </motion.li>
                        ))}
                      </ol>
                    </div>

                    {/* Equipo Verde */}
                    <div className="rounded-2xl bg-gradient-to-b from-emerald-950/75 to-emerald-950/35 border-2 border-emerald-500/50 p-4 sm:p-5">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-emerald-500/25">
                        <span className="text-sm sm:text-base font-black text-emerald-300 uppercase tracking-wide">
                          🎄 Equipo Verde
                        </span>
                        <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                          6
                        </span>
                      </div>
                      <ol className="space-y-2">
                        {currentResult.teamB.map((p, idx) => (
                          <motion.li
                            key={p.id}
                            initial={{ opacity: 0, x: 12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="flex items-center gap-3 bg-black/30 px-3 py-2 rounded-xl text-sm sm:text-base font-bold text-white"
                          >
                            <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="truncate">{p.name}</span>
                          </motion.li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      onClick={() => {
                        handleExcludeList([
                          ...currentResult.teamA.map((p) => p.id),
                          ...currentResult.teamB.map((p) => p.id),
                        ]);
                        setShowResultModal(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors"
                    >
                      <UserMinus className="w-4 h-4 text-rose-400" />
                      <span>Marcar estos 12 como ya jugaron</span>
                    </button>
                    <button
                      onClick={() => handleCopyResultText(currentResult)}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors"
                    >
                      {copiedResult ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-amber-300" />
                      )}
                      <span>{copiedResult ? "¡Copiado!" : "Copiar equipos"}</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowResultModal(false);
                        setTimeout(() => handleDrawTeams6v6(), 120);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all active:scale-95"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>Sacar otros 6 vs 6</span>
                    </button>
                  </div>
                </div>
              )}

              {/* -------- MODAL: 10 PERSONAS -------- */}
              {currentResult.type === "group10" && (
                <div className="space-y-5 relative z-10">
                  <div className="text-center space-y-1 pr-8 sm:pr-0">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase tracking-widest">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Selección Rápida</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white font-display">
                      ¡10 Participantes Elegidos!
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentResult.members.map((p, idx) => (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.04 }}
                        className="flex items-center gap-3 bg-gradient-to-r from-amber-400/15 to-amber-500/5 border border-amber-400/35 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-bold text-white"
                      >
                        <span className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shrink-0 shadow">
                          {idx + 1}
                        </span>
                        <span className="truncate">{p.name}</span>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      onClick={() => {
                        handleExcludeList(
                          currentResult.members.map((p) => p.id)
                        );
                        setShowResultModal(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors"
                    >
                      <UserMinus className="w-4 h-4 text-rose-400" />
                      <span>Descartar estos 10 de la ruleta</span>
                    </button>
                    <button
                      onClick={() => handleCopyResultText(currentResult)}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors"
                    >
                      {copiedResult ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-amber-300" />
                      )}
                      <span>{copiedResult ? "¡Copiado!" : "Copiar lista"}</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowResultModal(false);
                        setTimeout(() => handleDrawGroup10(), 120);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all active:scale-95"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>Volver a sacar 10</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
