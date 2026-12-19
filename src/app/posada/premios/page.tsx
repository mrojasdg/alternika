"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Trophy,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  X,
  Lock,
  Unlock,
  Copy,
  Check,
  RotateCcw,
  ChevronDown,
  RefreshCw,
  Eye,
  EyeOff,
  MailOpen,
  Tv,
} from "lucide-react";
import {
  AWARD_CATEGORIES,
  AWARD_NOMINEES_SORTED,
} from "@/components/posada/awardsData";
import { ConfettiOverlay } from "@/components/posada/FestiveEffects";
import { playTickSound, playWinFanfare } from "@/components/posada/posadaSounds";
import { PosadaTVButton } from "@/components/posada/PosadaTVButton";
import {
  PosadaRemoteCommand,
  PosadaTVState,
  readTVRemotePassword,
  usePosadaTVRemote,
} from "@/lib/posada-remote";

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

const CATEGORY_IMAGE_MAP: Record<string, string> = Object.fromEntries(
  AWARD_CATEGORIES.map((c) => [c.id, c.image])
);

export default function PosadaPremiosPage() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [confettiKey, setConfettiKey] = useState(0);

  // Voting states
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

  // Ceremony Mode (Event Day)
  const [ceremonyIndex, setCeremonyIndex] = useState<number | null>(null);
  const [ceremonyRevealed, setCeremonyRevealed] = useState<
    Record<string, boolean>
  >({});

  // Public vote submission (unlimited votes)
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

      if (soundEnabled) playTickSound(0.15);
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

  // Admin results fetch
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
      window.scrollTo({ top: 0, behavior: "smooth" });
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
        "¿Seguro que deseas borrar todos los votos y reiniciar la votación a 0?"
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
    const medals = ["🥇", "🥈", "🥉"];
    const lines = [
      `🏆 NAVIDAD PINEDA AWARDS 2026 (${resultsData.totalVotes} votos)`,
      "",
      ...resultsData.categories.map((cat) => {
        if (cat.top3.length === 0) {
          return `${cat.number}. ${cat.title}\n   Sin votos aún`;
        }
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

  // Ceremony Mode navigation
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

  const handleRevealCeremony = useCallback(
    (catId: string) => {
      setCeremonyRevealed((prev) => ({ ...prev, [catId]: true }));
      setConfettiKey((k) => k + 1);
      if (soundEnabled) playWinFanfare();
    },
    [soundEnabled]
  );

  // Keep latest Premios state for TV Remote sync
  const stateRef = useRef<PosadaTVState>({
    route: "premios",
    soundEnabled: true,
    updatedAt: 0,
    premios: {
      unlocked: false,
      totalVotes: 0,
      ceremonyOpen: false,
      ceremonyIndex: 0,
      categoryCount: AWARD_CATEGORIES.length,
    },
  });

  stateRef.current = {
    route: "premios",
    soundEnabled,
    updatedAt: Date.now(),
    premios: {
      unlocked: Boolean(adminPassword && resultsData),
      totalVotes: resultsData?.totalVotes ?? 0,
      ceremonyOpen: ceremonyIndex !== null,
      ceremonyIndex: ceremonyIndex ?? 0,
      categoryCount: resultsData?.categories.length ?? AWARD_CATEGORIES.length,
      currentCategoryTitle: activeCeremonyCat?.title,
      currentCategoryNumber: activeCeremonyCat?.number,
      currentRevealed: activeCeremonyCat
        ? Boolean(ceremonyRevealed[activeCeremonyCat.categoryId])
        : false,
      currentTop1: activeCeremonyCat?.top3[0]?.name,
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
        case "premios:unlock": {
          const pass = cmd.password || readTVRemotePassword();
          if (pass) {
            void fetchResults(pass).then((r) => {
              if (r.ok) {
                setAdminPassword(pass);
                setShowPasswordModal(false);
              }
            });
          }
          break;
        }
        case "premios:refresh": {
          const pass = adminPassword || cmd.password || readTVRemotePassword();
          if (pass) {
            void fetchResults(pass).then((r) => {
              if (r.ok && !adminPassword) setAdminPassword(pass);
            });
          }
          break;
        }
        case "premios:ceremony-open": {
          const targetIdx = typeof cmd.index === "number" ? cmd.index : 0;
          if (resultsData) {
            setCeremonyIndex(targetIdx);
          } else {
            const pass = adminPassword || cmd.password || readTVRemotePassword();
            if (pass) {
              void fetchResults(pass).then((r) => {
                if (r.ok) {
                  setAdminPassword(pass);
                  setShowPasswordModal(false);
                  setCeremonyIndex(targetIdx);
                }
              });
            }
          }
          break;
        }
        case "premios:ceremony-close":
          setCeremonyIndex(null);
          break;
        case "premios:ceremony-next":
          handleCeremonyNext();
          break;
        case "premios:ceremony-prev":
          handleCeremonyPrev();
          break;
        case "premios:ceremony-goto":
          if (resultsData && cmd.index >= 0 && cmd.index < resultsData.categories.length) {
            setCeremonyIndex(cmd.index);
          }
          break;
        case "premios:ceremony-reveal":
          if (activeCeremonyCat) {
            handleRevealCeremony(activeCeremonyCat.categoryId);
          }
          break;
      }
    },
    [
      adminPassword,
      resultsData,
      activeCeremonyCat,
      fetchResults,
      handleCeremonyNext,
      handleCeremonyPrev,
      handleRevealCeremony,
    ]
  );

  const { tvMode, status, enableTVMode, disableTVMode, broadcastState } =
    usePosadaTVRemote("premios", handleRemoteCommand, getLatestState);

  // Auto-load results when TV arrives on /posada/premios from remote with verified password
  const autoUnlockedRef = useRef(false);
  useEffect(() => {
    if (!tvMode || adminPassword || autoUnlockedRef.current) return;
    const savedPass = readTVRemotePassword();
    if (savedPass) {
      autoUnlockedRef.current = true;
      void fetchResults(savedPass).then((r) => {
        if (r.ok) setAdminPassword(savedPass);
      });
    }
  }, [tvMode, adminPassword, fetchResults]);

  // Push live state to phone whenever awards/ceremony state changes
  useEffect(() => {
    if (tvMode) {
      broadcastState(stateRef.current);
    }
  }, [
    tvMode,
    adminPassword,
    resultsData,
    ceremonyIndex,
    ceremonyRevealed,
    soundEnabled,
    broadcastState,
  ]);

  return (
    <div className="min-h-screen bg-[#070506] text-amber-50 font-sans selection:bg-amber-400 selection:text-stone-950">
      <ConfettiOverlay burstKey={confettiKey} />

      {/* ============================================================ */}
      {/* BARRA SUPERIOR MINIMALISTA (MÓVIL PRIMERO) */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#070506]/90 backdrop-blur-md border-b border-amber-500/15">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <Link
            href="/posada"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200/90 hover:text-amber-200 transition-colors"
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

            {adminPassword ? (
              <button
                onClick={handleLockResults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setPasswordError(null);
                  setShowPasswordModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-200 text-xs font-bold transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>Resultados</span>
              </button>
            )}

            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className="w-9 h-9 rounded-full bg-stone-900/90 border border-amber-500/20 text-amber-300 flex items-center justify-center"
              aria-label="Sonido"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-stone-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* PANEL DE RESULTADOS (CONTRASEÑA: batmanabrira) */}
      {/* ============================================================ */}
      {adminPassword && resultsData ? (
        <main className="max-w-5xl mx-auto px-4 py-6 pb-20 space-y-6">
          {/* Header & Actions */}
          <section className="space-y-4 pb-5 border-b border-amber-500/20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-400">
                  Resultados en Vivo · Top 3
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-amber-100 font-display">
                  Navidad Pineda Awards 2026
                </h1>
              </div>
              <p className="text-sm text-amber-200/80">
                Total:{" "}
                <strong className="text-amber-300 text-lg">
                  {resultsData.totalVotes}
                </strong>{" "}
                {resultsData.totalVotes === 1 ? "voto" : "votos"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setCeremonyIndex(0)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-stone-950 font-black text-xs uppercase tracking-wider active:scale-95"
              >
                <Tv className="w-4 h-4" />
                <span>Modo Ceremonia</span>
              </button>

              <button
                onClick={() => fetchResults(adminPassword)}
                disabled={loadingResults}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/30 text-amber-200 text-xs font-bold"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    loadingResults ? "animate-spin" : ""
                  }`}
                />
                <span>Actualizar</span>
              </button>

              <button
                onClick={handleCopyTop3Summary}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-stone-900 border border-amber-500/30 text-amber-200 text-xs font-bold"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Top 3</span>
                  </>
                )}
              </button>

              <button
                onClick={handleResetAllVotes}
                disabled={resettingVotes}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{resettingVotes ? "Borrando…" : "Reiniciar"}</span>
              </button>
            </div>
          </section>

          {/* 10 Category Top-3 Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resultsData.categories.map((cat, idx) => {
              const medals = ["🥇", "🥈", "🥉"];
              const barColors = [
                "from-amber-300 to-amber-500",
                "from-slate-200 to-slate-400",
                "from-orange-400 to-amber-700",
              ];
              const showAll = Boolean(expandedAllCat[cat.categoryId]);

              return (
                <article
                  key={cat.categoryId}
                  className="rounded-2xl overflow-hidden bg-[#0e0a09] border border-amber-500/25 flex flex-col"
                >
                  {/* Illustrated Category Banner */}
                  <div className="relative aspect-[16/7] w-full bg-[#090605] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={CATEGORY_IMAGE_MAP[cat.categoryId]}
                      alt={cat.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-right"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#090605] via-[#090605]/85 to-transparent" />
                    <div className="absolute inset-0 p-4 flex flex-col justify-between max-w-[70%]">
                      <span className="text-[10px] font-mono font-black tracking-[0.2em] uppercase text-amber-400">
                        {cat.number} · {cat.totalVotes}{" "}
                        {cat.totalVotes === 1 ? "voto" : "votos"}
                      </span>
                      <h2 className="text-base sm:text-lg font-black text-amber-50 font-display leading-tight">
                        {cat.title}
                      </h2>
                    </div>
                    <button
                      onClick={() => setCeremonyIndex(idx)}
                      className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 border border-amber-400/40 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-stone-950 transition-colors"
                    >
                      Presentar
                    </button>
                  </div>

                  {/* Top 3 List */}
                  <div className="p-4 space-y-2.5 flex-1">
                    {cat.top3.length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-4">
                        Sin votos aún
                      </p>
                    ) : (
                      cat.top3.map((entry, rIdx) => {
                        const pct =
                          cat.totalVotes > 0
                            ? Math.round((entry.votes / cat.totalVotes) * 100)
                            : 0;
                        return (
                          <div key={entry.name} className="space-y-1">
                            <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                              <span className="font-bold text-amber-50 truncate">
                                {medals[rIdx]} {entry.name}
                              </span>
                              <span className="font-black text-amber-300 shrink-0">
                                {entry.votes}{" "}
                                <span className="text-[11px] font-mono text-amber-200/60">
                                  ({pct}%)
                                </span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-stone-900 overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${barColors[rIdx]}`}
                                style={{ width: `${Math.max(pct, 4)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}

                    {cat.allVotes.length > 3 && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAllCat((prev) => ({
                              ...prev,
                              [cat.categoryId]: !prev[cat.categoryId],
                            }))
                          }
                          className="text-[11px] font-bold text-amber-300/80 hover:text-amber-200 inline-flex items-center gap-1"
                        >
                          <span>
                            {showAll
                              ? "Ocultar resto"
                              : `Ver ${cat.allVotes.length - 3} más`}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              showAll ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {showAll && (
                          <ul className="mt-2 space-y-1 text-xs text-amber-100/70">
                            {cat.allVotes.slice(3).map((e, i) => (
                              <li
                                key={e.name}
                                className="flex justify-between py-0.5 border-b border-amber-500/10 last:border-0"
                              >
                                <span>
                                  {i + 4}. {e.name}
                                </span>
                                <span className="font-mono text-amber-300">
                                  {e.votes}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </main>
      ) : (
        /* ============================================================ */
        /* VISTA PÚBLICA MÓVIL-FIRST: HERO LIMPIO + 10 TARJETAS CON ARTE */
        /* ============================================================ */
        <>
          {/* CLEAN FULL-BLEED THEATER GALA HERO */}
          <section className="relative overflow-hidden">
            {/* Seamless Generated Stage Backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/posada/navidad-pineda-awards-hero.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-90 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070506]/35 via-[#070506]/25 to-[#070506] pointer-events-none" />

            <div className="relative z-10 max-w-3xl mx-auto px-5 pt-12 pb-10 sm:pt-20 sm:pb-16 text-center">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.35em] text-amber-300/90 mb-3">
                Gala Oficial · Posada Pineda
              </p>

              <h1 className="font-display font-black uppercase tracking-tight leading-[0.95] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
                <span className="block text-4xl sm:text-6xl md:text-7xl text-transparent bg-clip-text bg-gradient-to-b from-[#fff3c4] via-[#e8b949] to-[#a67418]">
                  NAVIDAD
                </span>
                <span className="block text-5xl sm:text-7xl md:text-8xl text-transparent bg-clip-text bg-gradient-to-b from-[#fff5cc] via-[#f0c451] to-[#9e6b12] -mt-0.5">
                  PINEDA
                </span>
                <span className="block text-lg sm:text-2xl md:text-3xl tracking-[0.28em] text-amber-200 mt-2 font-bold">
                  AWARDS 2026
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-amber-100/80 max-w-sm mx-auto mt-5 leading-relaxed">
                Elige a tus favoritos en las {AWARD_CATEGORIES.length} categorías.
                Puedes votar las veces que quieras.
              </p>

              <a
                href="#categorias"
                className="mt-6 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] hover:brightness-110 text-stone-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_8px_30px_rgba(228,176,56,0.35)] active:scale-95 transition-transform"
              >
                <Trophy className="w-4 h-4" />
                <span>Empezar a Votar</span>
              </a>
            </div>
          </section>

          {/* 10 CATEGORÍAS CON ILUSTRACIÓN DEDICADA (LIMPIO, SIN DIVS EXTRA) */}
          <main
            id="categorias"
            className="max-w-5xl mx-auto px-4 pt-2 pb-16 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
          >
            {AWARD_CATEGORIES.map((category) => {
              const selectedName = selectedByCat[category.id] || "";
              const isSubmitting = submittingCat === category.id;
              const feedback = lastVoteFeedback[category.id];
              const isGridOpen = expandedGridCat === category.id;

              return (
                <article
                  key={category.id}
                  className="rounded-2xl overflow-hidden bg-[#100b09] border border-amber-500/20 shadow-[0_12px_32px_rgba(0,0,0,0.5)] flex flex-col"
                >
                  {/* Custom Illustrated Category Graphic Header */}
                  <div className="relative aspect-[16/8.2] sm:aspect-[16/8] w-full bg-[#090605] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={category.image}
                      alt={category.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-right block"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#090605] via-[#090605]/80 to-transparent" />
                    <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-center max-w-[66%]">
                      <span className="text-[11px] font-mono font-bold tracking-[0.22em] text-amber-400/90 uppercase mb-1">
                        Categoría {category.number}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-50 via-amber-100 to-amber-300 font-display leading-snug drop-shadow">
                        {category.title}
                      </h2>
                    </div>
                  </div>

                  {/* Clean Single-Row Mobile-First Voting Controls */}
                  <div className="p-3.5 sm:p-4 space-y-2.5 bg-[#0e0908] border-t border-amber-500/15">
                    <div className="flex gap-2">
                      <select
                        value={selectedName}
                        onChange={(e) =>
                          setSelectedByCat((prev) => ({
                            ...prev,
                            [category.id]: e.target.value,
                          }))
                        }
                        aria-label={`Elegir nominado para ${category.title}`}
                        className="flex-1 min-w-0 min-h-[46px] rounded-xl bg-[#18110d] border border-amber-500/30 focus:border-amber-300 px-3 text-sm font-semibold text-amber-50 focus:outline-none"
                      >
                        <option value="">Elige un nombre…</option>
                        {AWARD_NOMINEES_SORTED.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={!selectedName || isSubmitting}
                        onClick={() => castVote(category.id, selectedName)}
                        className="min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] disabled:opacity-35 text-stone-950 font-black text-xs uppercase tracking-wider active:scale-95 transition-transform shrink-0"
                      >
                        {isSubmitting ? "…" : "Votar"}
                      </button>
                    </div>

                    {/* Minimal inline toggle for 1-tap name list */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGridCat(isGridOpen ? null : category.id)
                      }
                      className="w-full flex items-center justify-between text-[11px] font-semibold text-amber-200/70 hover:text-amber-200 px-1 py-0.5"
                    >
                      <span>
                        {isGridOpen
                          ? "Ocultar nombres"
                          : `Ver los ${AWARD_NOMINEES_SORTED.length} nombres para votar con 1 toque`}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-amber-400 transition-transform ${
                          isGridOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isGridOpen && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 max-h-56 overflow-y-auto">
                        {AWARD_NOMINEES_SORTED.map((name) => (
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
                            className={`px-2.5 py-2 rounded-lg text-xs font-semibold text-left truncate border active:scale-95 transition-colors ${
                              selectedName === name
                                ? "bg-amber-400/20 border-amber-400 text-amber-100"
                                : "bg-[#150f0c] border-amber-500/15 hover:border-amber-400/50 text-amber-50/90"
                            }`}
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Minimal vote confirmation line */}
                    {feedback && (
                      <p
                        className={`text-xs font-semibold px-1 pt-0.5 ${
                          feedback.error
                            ? "text-rose-300"
                            : "text-emerald-300"
                        }`}
                      >
                        {feedback.error
                          ? `⚠️ ${feedback.error}`
                          : `✓ Voto registrado para ${feedback.name} (+${feedback.count})`}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </main>

          {/* Clean Footer Action */}
          <footer className="pb-12 px-4 text-center">
            <button
              onClick={() => {
                setPasswordError(null);
                setShowPasswordModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#120d0a] border border-amber-500/25 text-amber-200/80 hover:text-amber-200 text-xs font-bold"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Ver Resultados (Admin)</span>
            </button>
          </footer>
        </>
      )}

      {/* ============================================================ */}
      {/* MODAL DE CONTRASEÑA (batmanabrira) */}
      {/* ============================================================ */}
      {showPasswordModal && (
        <div
          onClick={() => setShowPasswordModal(false)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handlePasswordSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#130d0a] border border-amber-400/40 p-6 space-y-4 relative shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              className="absolute top-4 right-4 text-amber-200/70 hover:text-white"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <Lock className="w-6 h-6 text-amber-400 mx-auto mb-2" />
              <h3 className="text-lg font-black text-white font-display">
                Ver Resultados
              </h3>
              <p className="text-xs text-amber-100/65">
                Ingresa la contraseña de administrador
              </p>
            </div>

            <div className="relative">
              <input
                type={showPasswordText ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError(null);
                }}
                placeholder="Contraseña…"
                autoFocus
                className="w-full rounded-xl bg-[#090605] border border-amber-500/35 focus:border-amber-300 pl-4 pr-11 py-3 text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPasswordText((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-300/70"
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
              <p className="text-xs font-semibold text-rose-300 text-center">
                {passwordError}
              </p>
            )}

            <button
              type="submit"
              disabled={!passwordInput.trim() || checkingPassword}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] disabled:opacity-40 text-stone-950 font-black text-xs uppercase tracking-wider"
            >
              {checkingPassword ? "Verificando…" : "Entrar"}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL DE CEREMONIA (DÍA DEL EVENTO) */}
      {/* ============================================================ */}
      {ceremonyIndex !== null && activeCeremonyCat && (
        <div
          onClick={() => setCeremonyIndex(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl overflow-hidden bg-[#100a08] border border-amber-400/50 shadow-2xl my-auto"
          >
            {/* Illustrated Banner */}
            <div className="relative aspect-[16/7] w-full bg-[#090605]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CATEGORY_IMAGE_MAP[activeCeremonyCat.categoryId]}
                alt={activeCeremonyCat.title}
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090605] via-[#090605]/80 to-transparent" />
              <div className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center max-w-[70%]">
                <span className="text-xs font-mono font-bold tracking-[0.22em] text-amber-400 uppercase mb-1">
                  Premio {activeCeremonyCat.number} / {AWARD_CATEGORIES.length}
                </span>
                <h3 className="text-xl sm:text-3xl font-black text-amber-50 font-display leading-tight">
                  {activeCeremonyCat.title}
                </h3>
              </div>
              <button
                onClick={() => setCeremonyIndex(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 border border-amber-400/35 text-amber-200 flex items-center justify-center"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stage Body */}
            <div className="p-5 sm:p-7 space-y-5">
              {activeCeremonyCat.top3.length === 0 ? (
                <p className="text-center text-sm text-stone-400 py-8">
                  Todavía no hay votos en esta categoría.
                </p>
              ) : ceremonyRevealed[activeCeremonyCat.categoryId] ? (
                <div className="space-y-4">
                  <div className="text-center py-4 space-y-1">
                    <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-400">
                      🥇 1.º Lugar · Ganador 2026
                    </p>
                    <p className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 font-display">
                      {activeCeremonyCat.top3[0].name}
                    </p>
                    <p className="text-sm font-bold text-amber-300">
                      {activeCeremonyCat.top3[0].votes}{" "}
                      {activeCeremonyCat.top3[0].votes === 1 ? "voto" : "votos"}
                    </p>
                  </div>

                  {activeCeremonyCat.top3.length > 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-amber-500/20">
                      {activeCeremonyCat.top3.slice(1).map((runner, rIdx) => (
                        <div
                          key={runner.name}
                          className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#17100c] border border-amber-500/20"
                        >
                          <span className="font-bold text-sm text-white truncate">
                            {rIdx === 0 ? "🥈" : "🥉"} {runner.name}
                          </span>
                          <span className="text-xs font-black text-amber-300 shrink-0">
                            {runner.votes}{" "}
                            {runner.votes === 1 ? "voto" : "votos"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6 space-y-4">
                  <p className="text-sm text-amber-100/75">
                    {activeCeremonyCat.totalVotes}{" "}
                    {activeCeremonyCat.totalVotes === 1
                      ? "voto recibido"
                      : "votos recibidos"}
                  </p>
                  <button
                    onClick={() =>
                      handleRevealCeremony(activeCeremonyCat.categoryId)
                    }
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs sm:text-sm uppercase tracking-wider active:scale-95"
                  >
                    <MailOpen className="w-4 h-4" />
                    <span>Abrir el Sobre Dorado</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-amber-500/15">
                <button
                  onClick={handleCeremonyPrev}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-stone-900 border border-amber-500/25 text-amber-200 text-xs font-bold"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                <button
                  onClick={handleCeremonyNext}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs font-bold"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
