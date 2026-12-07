"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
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

  const [currentResult, setCurrentResult] = useState<DrawResult | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [history, setHistory] = useState<DrawResult[]>([]);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);
  const [rightTab, setRightTab] = useState<"participants" | "history">(
    "participants"
  );

  // Canvas & zero-rerender DOM refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenWheelRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRimRef = useRef<HTMLCanvasElement | null>(null);
  const cachedPixelSizeRef = useRef<number>(0);

  const rotationRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const tickerTextRef = useRef<HTMLSpanElement | null>(null);
  const pointerElRef = useRef<HTMLDivElement | null>(null);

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

  const activeParticipants = useMemo(
    () => participants.filter((p) => p.active),
    [participants]
  );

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

  // =========================================================================
  // PRE-RENDER STATIC WHEEL & RIM TO OFFSCREEN CANVASES (1x only on change!)
  // Makes spinning 1 single GPU drawImage() call per frame -> locked 60-120fps
  // =========================================================================
  const buildOffscreenBitmaps = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displaySize = canvas.clientWidth || 480;
    const pixelSize = Math.round(displaySize * dpr);

    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    cachedPixelSizeRef.current = pixelSize;

    const cx = displaySize / 2;
    const cy = displaySize / 2;
    const outerRadius = displaySize / 2 - 4;
    const rimThickness = Math.max(13, displaySize * 0.035);
    const wheelRadius = outerRadius - rimThickness;

    // 1. Pre-render outer festive rim (never rotates)
    const rimCanvas = document.createElement("canvas");
    rimCanvas.width = pixelSize;
    rimCanvas.height = pixelSize;
    const rCtx = rimCanvas.getContext("2d");
    if (rCtx) {
      rCtx.scale(dpr, dpr);

      const rimGrad = rCtx.createLinearGradient(0, 0, displaySize, displaySize);
      rimGrad.addColorStop(0, "#fef08a");
      rimGrad.addColorStop(0.35, "#d97706");
      rimGrad.addColorStop(0.7, "#fbbf24");
      rimGrad.addColorStop(1, "#92400e");

      rCtx.beginPath();
      rCtx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      rCtx.fillStyle = rimGrad;
      rCtx.fill();

      rCtx.beginPath();
      rCtx.arc(cx, cy, wheelRadius + 3, 0, Math.PI * 2);
      rCtx.fillStyle = "#0b1120";
      rCtx.fill();

      // Static crisp marquee lights (no expensive shadowBlur)
      const bulbCount = 24;
      const bulbRingRadius = wheelRadius + rimThickness * 0.52;
      const bulbR = Math.max(2.8, displaySize * 0.008);
      for (let i = 0; i < bulbCount; i++) {
        const angle = (i * Math.PI * 2) / bulbCount;
        const bx = cx + Math.cos(angle) * bulbRingRadius;
        const by = cy + Math.sin(angle) * bulbRingRadius;

        rCtx.beginPath();
        rCtx.arc(bx, by, bulbR + 1.5, 0, Math.PI * 2);
        rCtx.fillStyle =
          i % 2 === 0
            ? "rgba(253, 224, 71, 0.35)"
            : "rgba(251, 113, 133, 0.28)";
        rCtx.fill();

        rCtx.beginPath();
        rCtx.arc(bx, by, bulbR, 0, Math.PI * 2);
        rCtx.fillStyle = i % 2 === 0 ? "#fffbeb" : "#fde047";
        rCtx.fill();
      }
    }
    offscreenRimRef.current = rimCanvas;

    // 2. Pre-render wheel slices + names + pegs (rotates as one bitmap)
    const wheelCanvas = document.createElement("canvas");
    wheelCanvas.width = pixelSize;
    wheelCanvas.height = pixelSize;
    const wCtx = wheelCanvas.getContext("2d");
    if (wCtx) {
      wCtx.scale(dpr, dpr);
      const list = activeParticipants;

      if (list.length === 0) {
        wCtx.beginPath();
        wCtx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        wCtx.fillStyle = "#0f172a";
        wCtx.fill();
        wCtx.fillStyle = "#94a3b8";
        wCtx.font = `700 ${Math.round(displaySize * 0.04)}px "Century Gothic", sans-serif`;
        wCtx.textAlign = "center";
        wCtx.textBaseline = "middle";
        wCtx.fillText("Activa participantes", cx, cy - 10);
        wCtx.fillText("para girar", cx, cy + 16);
      } else {
        const count = list.length;
        const sliceAngle = (Math.PI * 2) / count;

        for (let i = 0; i < count; i++) {
          const startAngle = i * sliceAngle;
          const endAngle = startAngle + sliceAngle;
          const palette = WHEEL_SLICE_COLORS[i % WHEEL_SLICE_COLORS.length];

          wCtx.beginPath();
          wCtx.moveTo(cx, cy);
          wCtx.arc(cx, cy, wheelRadius, startAngle, endAngle);
          wCtx.closePath();
          wCtx.fillStyle = palette.bg;
          wCtx.fill();

          wCtx.strokeStyle = "rgba(255, 255, 255, 0.22)";
          wCtx.lineWidth = count > 20 ? 1 : 1.5;
          wCtx.stroke();

          // Name text
          wCtx.save();
          wCtx.translate(cx, cy);
          wCtx.rotate(startAngle + sliceAngle / 2);

          let baseFont = displaySize * 0.029;
          if (count > 24) baseFont = displaySize * 0.0245;
          else if (count > 16) baseFont = displaySize * 0.027;
          else if (count <= 8) baseFont = displaySize * 0.036;

          const fontSize = Math.max(9.5, Math.min(18, baseFont));
          wCtx.font = `700 ${fontSize}px Inter, "Century Gothic", system-ui, sans-serif`;
          wCtx.fillStyle = palette.text;
          wCtx.textAlign = "right";
          wCtx.textBaseline = "middle";

          const labelRadius = wheelRadius - Math.max(10, displaySize * 0.026);
          const maxLabelWidth = wheelRadius * 0.62;
          let label = list[i].name;
          if (wCtx.measureText(label).width > maxLabelWidth) {
            while (
              label.length > 3 &&
              wCtx.measureText(label + "…").width > maxLabelWidth
            ) {
              label = label.slice(0, -1);
            }
            label += "…";
          }

          wCtx.fillText(label, labelRadius, 0);
          wCtx.restore();
        }

        // Subtle radial depth overlay
        const depthGrad = wCtx.createRadialGradient(
          cx,
          cy,
          wheelRadius * 0.18,
          cx,
          cy,
          wheelRadius
        );
        depthGrad.addColorStop(0, "rgba(0, 0, 0, 0.22)");
        depthGrad.addColorStop(0.6, "rgba(255, 255, 255, 0.02)");
        depthGrad.addColorStop(1, "rgba(0, 0, 0, 0.3)");

        wCtx.beginPath();
        wCtx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        wCtx.fillStyle = depthGrad;
        wCtx.fill();

        // Rim pegs
        const pegRadius = wheelRadius - 4;
        const pegSize = Math.max(2, displaySize * 0.0048);
        wCtx.fillStyle = "#fef3c7";
        for (let i = 0; i < count; i++) {
          const angle = i * sliceAngle;
          wCtx.beginPath();
          wCtx.arc(
            cx + Math.cos(angle) * pegRadius,
            cy + Math.sin(angle) * pegRadius,
            pegSize,
            0,
            Math.PI * 2
          );
          wCtx.fill();
        }
      }
    }
    offscreenWheelRef.current = wheelCanvas;
  }, [activeParticipants]);

  // Ultra-fast blit onto visible canvas
  const renderFrame = useCallback((rotation: number) => {
    const canvas = canvasRef.current;
    const rim = offscreenRimRef.current;
    const wheel = offscreenWheelRef.current;
    if (!canvas || !rim || !wheel) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = cachedPixelSizeRef.current || canvas.width;
    const half = size / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(rim, 0, 0);

    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(rotation);
    ctx.drawImage(wheel, -half, -half);
    ctx.restore();
  }, []);

  // Build bitmaps and draw once when participants or viewport size change
  useEffect(() => {
    buildOffscreenBitmaps();
    renderFrame(rotationRef.current);

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildOffscreenBitmaps();
        renderFrame(rotationRef.current);
      }, 150);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (resizeTimer) clearTimeout(resizeTimer);
    };
  }, [buildOffscreenBitmaps, renderFrame]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Ultra-smooth zero-rerender spin engine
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
      const pool = activeParticipants;
      let lastSliceIdx = getSliceIndexAtRotation(startRotation, pool.length);
      let kickTimer: ReturnType<typeof setTimeout> | null = null;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, power);

        const currentRot = startRotation + totalDelta * eased;
        rotationRef.current = currentRot;

        renderFrame(currentRot);

        if (pool.length > 0) {
          const sliceIdx = getSliceIndexAtRotation(currentRot, pool.length);
          if (sliceIdx !== lastSliceIdx) {
            lastSliceIdx = sliceIdx;
            if (tickerTextRef.current) {
              tickerTextRef.current.textContent = pool[sliceIdx]?.name || "";
            }
            if (soundEnabled) {
              playTickSound(0.11 + (1 - progress) * 0.04);
            }
            if (pointerElRef.current) {
              pointerElRef.current.style.transform =
                "translateX(-50%) rotate(-14deg)";
              if (kickTimer) clearTimeout(kickTimer);
              kickTimer = setTimeout(() => {
                if (pointerElRef.current) {
                  pointerElRef.current.style.transform =
                    "translateX(-50%) rotate(0deg)";
                }
              }, 45);
            }
          }
        }

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          rotationRef.current = targetRotation;
          renderFrame(targetRotation);
          if (pointerElRef.current) {
            pointerElRef.current.style.transform =
              "translateX(-50%) rotate(0deg)";
          }
          onComplete();
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [activeParticipants, getSliceIndexAtRotation, renderFrame, soundEnabled]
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
    const jitter = (Math.random() - 0.5) * 0.6;
    const targetMod =
      ((-Math.PI / 2 - (winnerIdx + 0.5 + jitter) * sliceAngle) % twoPi +
        twoPi) %
      twoPi;
    const currentMod = ((rotationRef.current % twoPi) + twoPi) % twoPi;
    const deltaMod = (targetMod - currentMod + twoPi) % twoPi;
    const fullSpins = 5 + Math.floor(Math.random() * 2);
    const finalRotation = rotationRef.current + fullSpins * twoPi + deltaMod;

    runWheelAnimation(
      3600,
      finalRotation,
      () => {
        setIsSpinning(false);
        setActiveMode(null);
        if (tickerTextRef.current) {
          tickerTextRef.current.textContent = winner.name;
        }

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
      rotationRef.current + (2.8 + Math.random() * 1.2) * Math.PI * 2;

    runWheelAnimation(
      1150,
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
      rotationRef.current + (2.8 + Math.random() * 1.2) * Math.PI * 2;

    runWheelAnimation(
      1150,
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
          <div className="w-full rounded-[2rem] bg-gradient-to-b from-[#0f1c2e] via-[#0a1424] to-[#070f1d] border border-amber-400/20 shadow-[0_18px_50px_rgba(0,0,0,0.55)] p-4 sm:p-6 lg:p-8 relative overflow-hidden">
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

              {/* Nombre pasando por la flecha en tiempo real (actualizado directo por ref sin re-renders) */}
              <div className="min-h-[32px] flex items-center justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-slate-950/90 border border-amber-400/35 text-sm font-extrabold text-amber-200">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span
                    ref={tickerTextRef}
                    className="truncate max-w-[200px]"
                  >
                    Listos para girar 🎄
                  </span>
                </div>
              </div>
            </div>

            {/* WHEEL CONTAINER */}
            <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[460px] lg:max-w-[510px] aspect-square flex items-center justify-center my-2 select-none">
              {/* Top Pointer / Flapper at 12 o'clock */}
              <div
                ref={pointerElRef}
                className="absolute -top-3 sm:-top-4 left-1/2 z-30 pointer-events-none"
                style={{
                  transform: "translateX(-50%) rotate(0deg)",
                  transformOrigin: "50% 18%",
                  transition: "transform 45ms linear",
                }}
              >
                <svg
                  width="46"
                  height="56"
                  viewBox="0 0 46 56"
                  fill="none"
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
                  <circle
                    cx="23"
                    cy="17"
                    r="6"
                    fill="#be123c"
                    stroke="#fef08a"
                    strokeWidth="2"
                  />
                </svg>
              </div>

              {/* HiDPI Pre-cached Canvas Wheel */}
              <canvas
                ref={canvasRef}
                className="w-full h-full relative z-10"
              />

              {/* Center Interactive Spin Hub Button */}
              <button
                onClick={handleSpinSingle}
                disabled={isSpinning || activeParticipants.length === 0}
                title="Girar ruleta para 1 persona"
                className="absolute z-20 w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-[4px] shadow-[0_0_24px_rgba(251,191,36,0.45)] active:scale-95 transition-transform disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-b from-rose-600 to-rose-900 border-2 border-amber-200/80 flex flex-col items-center justify-center text-white">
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
            {warningMsg && (
              <div className="mt-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-3 relative z-10">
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
              </div>
            )}

            {/* ============================================================ */}
            {/* LOS 3 BOTONES DE ACCIÓN RÁPIDA SOLICITADOS */}
            {/* ============================================================ */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
              {/* Botón 1: 1 Persona Aleatoria */}
              <button
                onClick={handleSpinSingle}
                disabled={isSpinning}
                className="rounded-2xl bg-gradient-to-br from-rose-600 via-rose-700 to-red-800 hover:from-rose-500 hover:to-red-700 border border-rose-400/50 p-4 text-left shadow-lg transition-colors active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-amber-200">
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
                className="rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 hover:from-emerald-500 hover:to-teal-700 border border-emerald-400/50 p-4 text-left shadow-lg transition-colors active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-amber-200">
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
                className="rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 border border-amber-200/70 p-4 text-left shadow-lg transition-colors active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950/15 flex items-center justify-center text-slate-950">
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
            <div className="w-full mt-5 rounded-3xl bg-[#0b1526] border border-amber-400/25 p-5 sm:p-6 shadow-xl">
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
              )}
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* COLUMNA DERECHA (5 cols): LISTA DE PARTICIPANTES E HISTORIAL */}
        {/* ============================================================ */}
        <div className="xl:col-span-5 rounded-[2rem] bg-[#0b1526] border border-slate-800/90 shadow-2xl overflow-hidden flex flex-col">
          {/* Header Tabs */}
          <div className="p-4 sm:p-5 border-b border-slate-800/90 bg-[#08101e] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  onClick={() => setRightTab("participants")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    rightTab === "participants"
                      ? "bg-amber-400 text-slate-950"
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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    rightTab === "history"
                      ? "bg-amber-400 text-slate-950"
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
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 cursor-pointer hover:border-amber-400/30 transition-colors">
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
                    className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-400/70 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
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
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                        p.active
                          ? "bg-slate-900/80 border-slate-700/80 hover:border-amber-400/50 text-white"
                          : "bg-slate-950/50 border-slate-800/60 text-slate-500 opacity-60"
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
                    className="w-full text-left p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/40 transition-colors"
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
      {/* MODAL DE CELEBRACIÓN EN PANTALLA GRANDE (RÁPIDO, SIN LAG) */}
      {/* ============================================================ */}
      {showResultModal && currentResult && (
        <div
          onClick={() => setShowResultModal(false)}
          className="fixed inset-0 z-50 bg-[#030712]/90 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-[2rem] bg-gradient-to-b from-[#122038] via-[#0b1526] to-[#070e1c] border-2 border-amber-400/50 shadow-[0_0_60px_rgba(251,191,36,0.2)] p-5 sm:p-8 relative overflow-hidden my-auto"
          >
            {/* Close button */}
            <button
              onClick={() => setShowResultModal(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white flex items-center justify-center transition-colors z-20"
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

                <div className="py-4">
                  <div className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display tracking-tight px-2">
                    {currentResult.winner.name}
                  </div>
                </div>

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
                      setTimeout(() => handleSpinSingle(), 80);
                    }}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-colors active:scale-95"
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
                  <div className="rounded-2xl bg-gradient-to-b from-rose-950/80 to-rose-950/40 border-2 border-rose-500/50 p-4 sm:p-5">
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
                        <li
                          key={p.id}
                          className="flex items-center gap-3 bg-black/30 px-3 py-2 rounded-xl text-sm sm:text-base font-bold text-white"
                        >
                          <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{p.name}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Equipo Verde */}
                  <div className="rounded-2xl bg-gradient-to-b from-emerald-950/80 to-emerald-950/40 border-2 border-emerald-500/50 p-4 sm:p-5">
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
                        <li
                          key={p.id}
                          className="flex items-center gap-3 bg-black/30 px-3 py-2 rounded-xl text-sm sm:text-base font-bold text-white"
                        >
                          <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{p.name}</span>
                        </li>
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
                      setTimeout(() => handleDrawTeams6v6(), 80);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-colors active:scale-95"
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
                    <div
                      key={p.id}
                      className="flex items-center gap-3 bg-gradient-to-r from-amber-400/15 to-amber-500/5 border border-amber-400/35 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-bold text-white"
                    >
                      <span className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{p.name}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    onClick={() => {
                      handleExcludeList(currentResult.members.map((p) => p.id));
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
                      setTimeout(() => handleDrawGroup10(), 80);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition-colors active:scale-95"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Volver a sacar 10</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
