"use client";

import { useState, useEffect, useRef, useCallback, useMemo, type MutableRefObject } from "react";
import {
  Users,
  UserCheck,
  RotateCcw,
  Plus,
  Check,
  X,
  Shuffle,
  UserMinus,
  Copy,
  Flame,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  Participant,
  INITIAL_PARTICIPANTS_NAMES,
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

import { PosadaTVState } from "@/lib/posada-remote";

export interface PosadaRouletteRemoteApi {
  spinSingle: () => void;
  drawTeams6v6: () => void;
  drawGroup10: () => void;
  closeModal: () => void;
  activateAll: () => void;
  excludeLast: () => void;
  getState: () => NonNullable<PosadaTVState["ruleta"]>;
}

interface PosadaRouletteProps {
  soundEnabled: boolean;
  onCelebrate: () => void;
  remoteApiRef?: MutableRefObject<PosadaRouletteRemoteApi | null>;
  onRemoteStateChange?: (state: NonNullable<PosadaTVState["ruleta"]>) => void;
}

const STORAGE_KEY = "alternika_posada_participants_v4";

function formatTimeNow(): string {
  return new Date().toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PosadaRoulette({
  soundEnabled,
  onCelebrate,
  remoteApiRef,
  onRemoteStateChange,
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

  // Pre-render static rim & wheel to offscreen canvases (locked 60-120fps spin)
  const buildOffscreenBitmaps = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displaySize = canvas.clientWidth || 460;
    const pixelSize = Math.round(displaySize * dpr);

    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    cachedPixelSizeRef.current = pixelSize;

    const cx = displaySize / 2;
    const cy = displaySize / 2;
    const outerRadius = displaySize / 2 - 4;
    const rimThickness = Math.max(12, displaySize * 0.034);
    const wheelRadius = outerRadius - rimThickness;

    // 1. Pre-render outer brushed gold rim
    const rimCanvas = document.createElement("canvas");
    rimCanvas.width = pixelSize;
    rimCanvas.height = pixelSize;
    const rCtx = rimCanvas.getContext("2d");
    if (rCtx) {
      rCtx.scale(dpr, dpr);

      const rimGrad = rCtx.createLinearGradient(0, 0, displaySize, displaySize);
      rimGrad.addColorStop(0, "#fff3c4");
      rimGrad.addColorStop(0.35, "#d4a238");
      rimGrad.addColorStop(0.7, "#f7d774");
      rimGrad.addColorStop(1, "#8c5c10");

      rCtx.beginPath();
      rCtx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      rCtx.fillStyle = rimGrad;
      rCtx.fill();

      rCtx.beginPath();
      rCtx.arc(cx, cy, wheelRadius + 3, 0, Math.PI * 2);
      rCtx.fillStyle = "#090605";
      rCtx.fill();

      const bulbCount = 24;
      const bulbRingRadius = wheelRadius + rimThickness * 0.52;
      const bulbR = Math.max(2.6, displaySize * 0.0075);
      for (let i = 0; i < bulbCount; i++) {
        const angle = (i * Math.PI * 2) / bulbCount;
        const bx = cx + Math.cos(angle) * bulbRingRadius;
        const by = cy + Math.sin(angle) * bulbRingRadius;

        rCtx.beginPath();
        rCtx.arc(bx, by, bulbR, 0, Math.PI * 2);
        rCtx.fillStyle = i % 2 === 0 ? "#fffbeb" : "#f5d061";
        rCtx.fill();
      }
    }
    offscreenRimRef.current = rimCanvas;

    // 2. Pre-render wheel slices + names + pegs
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
        wCtx.fillStyle = "#120c0a";
        wCtx.fill();
        wCtx.fillStyle = "#a8a29e";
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

          wCtx.strokeStyle = "rgba(255, 245, 220, 0.22)";
          wCtx.lineWidth = count > 20 ? 1 : 1.5;
          wCtx.stroke();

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

        const pegRadius = wheelRadius - 4;
        const pegSize = Math.max(2, displaySize * 0.0046);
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

  // 1 PERSONA AL AZAR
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

  // 2 EQUIPOS (6 vs 6)
  const handleDrawTeams6v6 = () => {
    if (isSpinning) return;
    setWarningMsg(null);

    if (activeParticipants.length < 12) {
      setWarningMsg(
        `Necesitas al menos 12 activos para 6 vs 6 (hay ${activeParticipants.length}).`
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

  // 10 PERSONAS RÁPIDO
  const handleDrawGroup10 = () => {
    if (isSpinning) return;
    setWarningMsg(null);

    if (activeParticipants.length < 10) {
      setWarningMsg(
        `Necesitas al menos 10 activos para sacar 10 personas (hay ${activeParticipants.length}).`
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

  // Participant handlers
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

  // Build concise summary for mobile remote display
  const getRemoteSnapshot = useCallback((): NonNullable<
    PosadaTVState["ruleta"]
  > => {
    let lastSummary: string | undefined;
    if (currentResult) {
      if (currentResult.type === "single") {
        lastSummary = `Ganador: ${currentResult.winner.name}`;
      } else if (currentResult.type === "teams6v6") {
        lastSummary = `Equipos 6 vs 6 (${currentResult.teamA.length + currentResult.teamB.length} personas)`;
      } else {
        lastSummary = `10 personas seleccionadas`;
      }
    }
    return {
      isSpinning,
      activeCount: activeParticipants.length,
      totalCount: participants.length,
      modalOpen: showResultModal,
      lastSummary,
    };
  }, [
    currentResult,
    isSpinning,
    activeParticipants.length,
    participants.length,
    showResultModal,
  ]);

  // Keep remote API ref up to date on every render
  useEffect(() => {
    if (!remoteApiRef) return;
    remoteApiRef.current = {
      spinSingle: handleSpinSingle,
      drawTeams6v6: handleDrawTeams6v6,
      drawGroup10: handleDrawGroup10,
      closeModal: () => setShowResultModal(false),
      activateAll: handleActivateAll,
      excludeLast: () => {
        if (!currentResult) return;
        if (currentResult.type === "single") {
          handleExcludeList([currentResult.winner.id]);
        } else if (currentResult.type === "teams6v6") {
          handleExcludeList([
            ...currentResult.teamA.map((p) => p.id),
            ...currentResult.teamB.map((p) => p.id),
          ]);
        } else {
          handleExcludeList(currentResult.members.map((p) => p.id));
        }
        setShowResultModal(false);
      },
      getState: getRemoteSnapshot,
    };
  });

  useEffect(() => {
    onRemoteStateChange?.(getRemoteSnapshot());
  }, [getRemoteSnapshot, onRemoteStateChange]);

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setParticipants((prev) => [
      ...prev,
      { id: `custom-${Date.now()}`, name: trimmed, active: true },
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
      text = `🎄 Ganador de la Ruleta: ${res.winner.name}`;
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
      {/* ============================================================ */}
      {/* COLUMNA PRINCIPAL (7 cols): RULETA LIMPIA + 3 BOTONES */}
      {/* ============================================================ */}
      <section className="lg:col-span-7 flex flex-col items-center space-y-5">
        {/* Minimal status + live ticker row */}
        <div className="w-full flex items-center justify-between gap-2 text-xs">
          <span className="font-mono uppercase tracking-[0.18em] text-amber-400/90 font-bold">
            {activeParticipants.length} activos
          </span>
          <span
            ref={tickerTextRef}
            className="font-bold text-amber-200 truncate max-w-[200px] text-right"
          >
            Listos para girar
          </span>
        </div>

        {/* Clean floating Roulette Wheel (zero outer box clutter) */}
        <div className="relative w-full max-w-[330px] sm:max-w-[440px] lg:max-w-[480px] aspect-square flex items-center justify-center select-none">
          {/* Top Pointer */}
          <div
            ref={pointerElRef}
            className="absolute -top-3 sm:-top-3.5 left-1/2 z-30 pointer-events-none"
            style={{
              transform: "translateX(-50%) rotate(0deg)",
              transformOrigin: "50% 18%",
              transition: "transform 45ms linear",
            }}
          >
            <svg width="42" height="52" viewBox="0 0 46 56" fill="none">
              <defs>
                <linearGradient
                  id="galaPointer"
                  x1="0"
                  y1="0"
                  x2="46"
                  y2="56"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#fff3c4" />
                  <stop offset="0.5" stopColor="#e4b038" />
                  <stop offset="1" stopColor="#9e6b12" />
                </linearGradient>
              </defs>
              <path
                d="M23 54L5 18C3 14 5 4 23 4C41 4 43 14 41 18L23 54Z"
                fill="url(#galaPointer)"
                stroke="#fffbeb"
                strokeWidth="2.5"
              />
              <circle
                cx="23"
                cy="17"
                r="6"
                fill="#991b1b"
                stroke="#fef08a"
                strokeWidth="2"
              />
            </svg>
          </div>

          <canvas ref={canvasRef} className="w-full h-full relative z-10" />

          {/* Center Metallic Gold Hub */}
          <button
            onClick={handleSpinSingle}
            disabled={isSpinning || activeParticipants.length === 0}
            title="Girar ruleta para 1 persona"
            className="absolute z-20 w-[72px] h-[72px] sm:w-[88px] sm:h-[88px] rounded-full bg-gradient-to-br from-[#fff3c4] via-[#e4b038] to-[#9e6b12] p-[3px] shadow-[0_0_28px_rgba(228,176,56,0.45)] active:scale-95 transition-transform disabled:opacity-65"
          >
            <span className="w-full h-full rounded-full bg-gradient-to-b from-rose-700 to-rose-950 border border-amber-200/70 flex flex-col items-center justify-center text-white">
              <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase leading-none">
                {isSpinning ? "…" : "GIRAR"}
              </span>
              <span className="text-[9px] text-amber-200 font-bold mt-0.5">
                1 PERSONA
              </span>
            </span>
          </button>
        </div>

        {/* Warning banner if insufficient active participants */}
        {warningMsg && (
          <div className="w-full p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              {warningMsg}
            </span>
            <button
              onClick={handleActivateAll}
              className="px-3 py-1 rounded-full bg-rose-600 text-white font-bold text-xs shrink-0"
            >
              Activar todos
            </button>
          </div>
        )}

        {/* 3 Clean Gala Action Buttons */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={handleSpinSingle}
            disabled={isSpinning}
            className="min-h-[58px] px-4 py-3 rounded-2xl bg-gradient-to-br from-rose-800 to-rose-950 hover:from-rose-700 hover:to-rose-900 border border-amber-400/35 text-left flex sm:flex-col items-center sm:items-start justify-between gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <span className="flex items-center gap-2 text-sm sm:text-base font-black text-white font-display">
              <UserCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span>1 Persona</span>
            </span>
            <span className="text-[11px] text-amber-200/80 font-semibold">
              {activeMode === "single" ? "Girando…" : "1 al azar"}
            </span>
          </button>

          <button
            onClick={handleDrawTeams6v6}
            disabled={isSpinning}
            className="min-h-[58px] px-4 py-3 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 hover:from-emerald-700 hover:to-emerald-900 border border-amber-400/35 text-left flex sm:flex-col items-center sm:items-start justify-between gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <span className="flex items-center gap-2 text-sm sm:text-base font-black text-white font-display">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <span>2 Equipos (6 vs 6)</span>
            </span>
            <span className="text-[11px] text-emerald-200/80 font-semibold">
              {activeMode === "teams6v6" ? "Armando…" : "6 y 6 rápido"}
            </span>
          </button>

          <button
            onClick={handleDrawGroup10}
            disabled={isSpinning}
            className="min-h-[58px] px-4 py-3 rounded-2xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] hover:brightness-105 text-left flex sm:flex-col items-center sm:items-start justify-between gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <span className="flex items-center gap-2 text-sm sm:text-base font-black text-stone-950 font-display">
              <Flame className="w-4 h-4 text-stone-950 shrink-0" />
              <span>10 Personas</span>
            </span>
            <span className="text-[11px] text-stone-950/80 font-bold">
              {activeMode === "group10" ? "Sacando…" : "Selección exprés"}
            </span>
          </button>
        </div>

        {/* Clean Last Result Strip (only shown after a draw) */}
        {currentResult && (
          <article className="w-full rounded-2xl bg-[#100b09] border border-amber-500/25 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400 font-bold">
                Último sorteo · {currentResult.timestamp}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyResultText(currentResult)}
                  className="text-xs font-bold text-amber-200/80 hover:text-amber-200 inline-flex items-center gap-1"
                >
                  {copiedResult ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedResult ? "Copiado" : "Copiar"}</span>
                </button>
                <button
                  onClick={() => setShowResultModal(true)}
                  className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-[11px] font-bold text-amber-200"
                >
                  Ver grande
                </button>
              </div>
            </div>

            {currentResult.type === "single" && (
              <p className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-white to-amber-300 font-display">
                🎉 {currentResult.winner.name}
              </p>
            )}

            {currentResult.type === "teams6v6" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <ol className="space-y-1 bg-rose-950/35 border border-rose-500/25 rounded-xl p-3">
                  <li className="text-[10px] font-black uppercase tracking-wider text-rose-300 mb-1.5">
                    🔴 Equipo Rojo (6)
                  </li>
                  {currentResult.teamA.map((p, i) => (
                    <li key={p.id} className="font-semibold text-amber-50">
                      {i + 1}. {p.name}
                    </li>
                  ))}
                </ol>
                <ol className="space-y-1 bg-emerald-950/35 border border-emerald-500/25 rounded-xl p-3">
                  <li className="text-[10px] font-black uppercase tracking-wider text-emerald-300 mb-1.5">
                    🟢 Equipo Verde (6)
                  </li>
                  {currentResult.teamB.map((p, i) => (
                    <li key={p.id} className="font-semibold text-amber-50">
                      {i + 1}. {p.name}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {currentResult.type === "group10" && (
              <ol className="grid grid-cols-2 gap-1.5 text-xs sm:text-sm">
                {currentResult.members.map((p, i) => (
                  <li
                    key={p.id}
                    className="px-3 py-1.5 rounded-lg bg-[#17100c] border border-amber-500/20 font-semibold text-amber-50 truncate"
                  >
                    <span className="text-amber-400 font-black mr-1.5">
                      {i + 1}.
                    </span>
                    {p.name}
                  </li>
                ))}
              </ol>
            )}
          </article>
        )}
      </section>

      {/* ============================================================ */}
      {/* COLUMNA DERECHA (5 cols): PARTICIPANTES E HISTORIAL LIMPIO */}
      {/* ============================================================ */}
      <aside className="lg:col-span-5 rounded-2xl bg-[#100b09] border border-amber-500/20 p-4 sm:p-5 space-y-4">
        {/* Clean Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/15 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRightTab("participants")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                rightTab === "participants"
                  ? "bg-gradient-to-r from-[#f7d774] to-[#c98e1e] text-stone-950"
                  : "text-amber-200/70 hover:text-amber-100"
              }`}
            >
              Participantes ({activeParticipants.length}/{participants.length})
            </button>
            <button
              onClick={() => setRightTab("history")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                rightTab === "history"
                  ? "bg-gradient-to-r from-[#f7d774] to-[#c98e1e] text-stone-950"
                  : "text-amber-200/70 hover:text-amber-100"
              }`}
            >
              Historial ({history.length})
            </button>
          </div>
        </div>

        {rightTab === "participants" ? (
          <>
            {/* Compact controls: Auto-exclude + Add */}
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-amber-100/80 font-medium">
                No repetir ganador (1 persona)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={autoExcludeSingle}
                onClick={() => setAutoExcludeSingle((v) => !v)}
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${
                  autoExcludeSingle ? "bg-amber-400" : "bg-stone-800"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-stone-950 transition-transform ${
                    autoExcludeSingle ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>

            <form onSubmit={handleAddParticipant} className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Agregar nombre…"
                className="flex-1 min-w-0 rounded-xl bg-[#090605] border border-amber-500/25 focus:border-amber-300 px-3 py-2 text-xs sm:text-sm text-amber-50 placeholder:text-stone-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 disabled:opacity-40 text-amber-200 text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </button>
            </form>

            {/* Quick restore row */}
            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span>Toca un nombre para pausar</span>
              <div className="flex items-center gap-2.5">
                {activeParticipants.length < participants.length && (
                  <button
                    onClick={handleActivateAll}
                    className="text-emerald-300 font-bold hover:underline"
                  >
                    Activar todos
                  </button>
                )}
                <button
                  onClick={handleResetDefaultList}
                  className="text-amber-300/80 hover:text-amber-200 inline-flex items-center gap-1 font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reiniciar ({INITIAL_PARTICIPANTS_NAMES.length})</span>
                </button>
              </div>
            </div>

            {/* Clean 2-column participant list */}
            <div className="grid grid-cols-2 gap-1.5 max-h-[420px] overflow-y-auto pr-0.5">
              {participants.map((p, idx) => {
                const dotColor =
                  WHEEL_SLICE_COLORS[idx % WHEEL_SLICE_COLORS.length].bg;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl border text-xs transition-colors ${
                      p.active
                        ? "bg-[#16100c] border-amber-500/20 text-amber-50"
                        : "bg-[#0a0706] border-stone-900 text-stone-500 opacity-60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleParticipant(p.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: p.active ? dotColor : "#44403c",
                        }}
                      />
                      <span
                        className={`font-semibold truncate ${
                          !p.active ? "line-through" : ""
                        }`}
                      >
                        {p.name}
                      </span>
                    </button>
                    {p.id.startsWith("custom-") && (
                      <button
                        type="button"
                        onClick={() => handleDeleteParticipant(p.id)}
                        className="text-rose-400 hover:text-rose-300 shrink-0"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : history.length === 0 ? (
          <p className="text-center text-xs text-stone-500 py-10">
            Aún no hay sorteos registrados.
          </p>
        ) : (
          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {history.map((item, idx) => (
              <button
                key={`${item.timestamp}-${idx}`}
                onClick={() => {
                  setCurrentResult(item);
                  setShowResultModal(true);
                }}
                className="w-full text-left p-3 rounded-xl bg-[#16100c] hover:bg-[#1e1510] border border-amber-500/20 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-amber-400/80 uppercase">
                  <span>
                    {item.type === "single"
                      ? "1 Persona"
                      : item.type === "teams6v6"
                      ? "6 vs 6"
                      : "10 Personas"}
                  </span>
                  <span>{item.timestamp}</span>
                </div>
                <p className="text-xs font-bold text-amber-50 line-clamp-2">
                  {item.type === "single"
                    ? `🎉 ${item.winner.name}`
                    : item.type === "teams6v6"
                    ? `Rojo: ${item.teamA
                        .map((p) => p.name)
                        .join(", ")} · Verde: ${item.teamB
                        .map((p) => p.name)
                        .join(", ")}`
                    : item.members.map((p) => p.name).join(", ")}
                </p>
              </button>
            ))}
          </div>
        )}
      </aside>

      {/* ============================================================ */}
      {/* MODAL DE RESULTADOS EN PANTALLA GRANDE (ESTILO GALA) */}
      {/* ============================================================ */}
      {showResultModal && currentResult && (
        <div
          onClick={() => setShowResultModal(false)}
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-[#100a08] border border-amber-400/50 shadow-2xl p-5 sm:p-8 relative my-auto space-y-5"
          >
            <button
              onClick={() => setShowResultModal(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-stone-900 border border-amber-500/30 text-amber-200 flex items-center justify-center"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>

            {currentResult.type === "single" && (
              <div className="text-center py-4 space-y-5">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-400">
                  ¡Elegido por la Ruleta!
                </p>
                <p className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display">
                  {currentResult.winner.name}
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  {!autoExcludeSingle &&
                    participants.find((p) => p.id === currentResult.winner.id)
                      ?.active && (
                      <button
                        onClick={() => {
                          handleExcludeList([currentResult.winner.id]);
                          setShowResultModal(false);
                        }}
                        className="px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <UserMinus className="w-3.5 h-3.5 text-rose-400" />
                        <span>Sacar de la ruleta</span>
                      </button>
                    )}
                  <button
                    onClick={() => {
                      setShowResultModal(false);
                      setTimeout(() => handleSpinSingle(), 80);
                    }}
                    className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Girar de nuevo</span>
                  </button>
                </div>
              </div>
            )}

            {currentResult.type === "teams6v6" && (
              <div className="space-y-5">
                <h3 className="text-center text-2xl sm:text-3xl font-black text-amber-100 font-display">
                  Duelo 6 vs 6
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <ol className="rounded-2xl bg-rose-950/40 border border-rose-500/40 p-4 space-y-1.5">
                    <li className="text-xs font-black uppercase tracking-wider text-rose-300 pb-1.5 border-b border-rose-500/25">
                      🔴 Equipo Rojo (6)
                    </li>
                    {currentResult.teamA.map((p, i) => (
                      <li
                        key={p.id}
                        className="text-sm sm:text-base font-bold text-white"
                      >
                        <span className="text-rose-300 mr-2">{i + 1}.</span>
                        {p.name}
                      </li>
                    ))}
                  </ol>
                  <ol className="rounded-2xl bg-emerald-950/40 border border-emerald-500/40 p-4 space-y-1.5">
                    <li className="text-xs font-black uppercase tracking-wider text-emerald-300 pb-1.5 border-b border-emerald-500/25">
                      🟢 Equipo Verde (6)
                    </li>
                    {currentResult.teamB.map((p, i) => (
                      <li
                        key={p.id}
                        className="text-sm sm:text-base font-bold text-white"
                      >
                        <span className="text-emerald-300 mr-2">{i + 1}.</span>
                        {p.name}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => {
                      handleExcludeList([
                        ...currentResult.teamA.map((p) => p.id),
                        ...currentResult.teamB.map((p) => p.id),
                      ]);
                      setShowResultModal(false);
                    }}
                    className="px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <UserMinus className="w-3.5 h-3.5 text-rose-400" />
                    <span>Descartar estos 12</span>
                  </button>
                  <button
                    onClick={() => handleCopyResultText(currentResult)}
                    className="px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {copiedResult ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span>{copiedResult ? "Copiado" : "Copiar"}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowResultModal(false);
                      setTimeout(() => handleDrawTeams6v6(), 80);
                    }}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Otros 6 vs 6</span>
                  </button>
                </div>
              </div>
            )}

            {currentResult.type === "group10" && (
              <div className="space-y-5">
                <h3 className="text-center text-2xl sm:text-3xl font-black text-amber-100 font-display">
                  10 Seleccionados
                </h3>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentResult.members.map((p, i) => (
                    <li
                      key={p.id}
                      className="px-4 py-2.5 rounded-xl bg-[#18110c] border border-amber-400/30 text-sm sm:text-base font-bold text-white"
                    >
                      <span className="text-amber-300 font-black mr-2">
                        {i + 1}.
                      </span>
                      {p.name}
                    </li>
                  ))}
                </ol>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => {
                      handleExcludeList(currentResult.members.map((p) => p.id));
                      setShowResultModal(false);
                    }}
                    className="px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <UserMinus className="w-3.5 h-3.5 text-rose-400" />
                    <span>Descartar estos 10</span>
                  </button>
                  <button
                    onClick={() => handleCopyResultText(currentResult)}
                    className="px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {copiedResult ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span>{copiedResult ? "Copiado" : "Copiar"}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowResultModal(false);
                      setTimeout(() => handleDrawGroup10(), 80);
                    }}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Otros 10</span>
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
