"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Lock,
  Eye,
  EyeOff,
  Radio,
  Volume2,
  VolumeX,
  Sparkles,
  RefreshCw,
  LogOut,
  Play,
  RotateCcw,
  Check,
  SkipForward,
  Square,
  Users,
  UserCheck,
  Shuffle,
  X,
  Tv,
  MailOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Trophy,
  UserMinus,
  ClipboardList,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  POSADA_REMOTE_CHANNEL,
  PosadaRemoteCommand,
  PosadaRouteKey,
  PosadaTVState,
} from "@/lib/posada-remote";
import { AWARD_CATEGORIES } from "@/components/posada/awardsData";

const REMOTE_AUTH_STORAGE = "posada_remote_auth_pass_v1";

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function haptic(ms = 18) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore vibration errors
    }
  }
}

export default function PosadaRemoteControlPage() {
  const [verifiedPassword, setVerifiedPassword] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);

  const [channelReady, setChannelReady] = useState(false);
  const [tvState, setTvState] = useState<PosadaTVState | null>(null);
  const [activeTab, setActiveTab] = useState<PosadaRouteKey>("ruleta");
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore remote session on refresh
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(REMOTE_AUTH_STORAGE);
      if (saved) {
        setVerifiedPassword(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const flashFeedback = useCallback((msg: string) => {
    setLastFeedback(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setLastFeedback(null), 1600);
  }, []);

  const sendCommand = useCallback(
    (cmd: PosadaRemoteCommand, label?: string) => {
      const ch = channelRef.current;
      if (!ch) return;
      haptic(18);
      ch.send({
        type: "broadcast",
        event: "remote:cmd",
        payload: cmd,
      }).catch(() => {});
      if (label) flashFeedback(label);
    },
    [flashFeedback]
  );

  // Connect to Supabase Realtime Broadcast once authenticated
  useEffect(() => {
    if (!verifiedPassword) {
      setChannelReady(false);
      setTvState(null);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(() => {});
        channelRef.current = null;
      }
      return;
    }

    const channel = supabase.channel(POSADA_REMOTE_CHANNEL, {
      config: { broadcast: { self: false } },
    });

    channel.on("broadcast", { event: "tv:state" }, ({ payload }) => {
      const incoming = payload as PosadaTVState | undefined;
      if (!incoming || !incoming.route) return;
      setTvState(incoming);
      setActiveTab(incoming.route);
    });

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        setChannelReady(true);
        channel
          .send({
            type: "broadcast",
            event: "remote:cmd",
            payload: {
              type: "tv:ping",
              password: verifiedPassword,
            } satisfies PosadaRemoteCommand,
          })
          .catch(() => {});
      } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
        setChannelReady(false);
      }
    });

    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel).catch(() => {});
    };
  }, [verifiedPassword]);

  // Periodically ping while waiting for the TV tab to come online
  useEffect(() => {
    if (!verifiedPassword || !channelReady || tvState) return;
    const id = setInterval(() => {
      channelRef.current
        ?.send({
          type: "broadcast",
          event: "remote:cmd",
          payload: {
            type: "tv:ping",
            password: verifiedPassword,
          } satisfies PosadaRemoteCommand,
        })
        .catch(() => {});
    }, 2500);
    return () => clearInterval(id);
  }, [verifiedPassword, channelReady, tvState]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passwordInput.trim();
    if (!cleaned || checkingAuth) return;

    setCheckingAuth(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/posada/remote-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: cleaned }),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setAuthError(data?.error || "Contraseña incorrecta");
        return;
      }

      try {
        window.sessionStorage.setItem(REMOTE_AUTH_STORAGE, cleaned);
      } catch {
        // Ignore storage errors
      }
      setVerifiedPassword(cleaned);
      setPasswordInput("");
      haptic(30);
    } catch {
      setAuthError("Error de conexión. Intenta de nuevo.");
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem(REMOTE_AUTH_STORAGE);
    } catch {
      // Ignore storage errors
    }
    setVerifiedPassword(null);
    setTvState(null);
  };

  const handleSwitchSection = (target: PosadaRouteKey) => {
    setActiveTab(target);
    sendCommand(
      {
        type: "tv:navigate",
        target,
        password: verifiedPassword || undefined,
      },
      target === "ruleta"
        ? "Cambiando TV a Ruleta…"
        : target === "trineo"
        ? "Cambiando TV a Trineo…"
        : "Cambiando TV a Premios…"
    );
  };

  // =========================================================================
  // LOCKED VIEW (PASSWORD GATE)
  // =========================================================================
  if (!verifiedPassword) {
    return (
      <div
        className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans flex items-center justify-center p-4"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 45% at 50% 0%, rgba(212,162,56,0.16), transparent 70%)",
        }}
      >
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl bg-[#100b09] border border-amber-500/30 p-7 space-y-5 text-center shadow-2xl"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
            <Radio className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/80">
              Posada Pineda 2026
            </p>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#fff3c4] via-[#e8b949] to-[#c98e1e] font-display">
              Control Remoto TV
            </h1>
            <p className="text-xs text-stone-400">
              Ingresa tu contraseña para manejar el proyector desde este celular
            </p>
          </div>

          <div className="relative text-left">
            <input
              type={showPasswordText ? "text" : "password"}
              value={passwordInput}
              onChange={(e) => {
                setPasswordInput(e.target.value);
                setAuthError(null);
              }}
              placeholder="Contraseña…"
              autoFocus
              className="w-full rounded-xl bg-[#090605] border border-amber-500/35 focus:border-amber-300 pl-4 pr-11 py-3.5 text-base text-white placeholder:text-stone-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPasswordText((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-300/70"
              aria-label="Mostrar contraseña"
            >
              {showPasswordText ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>

          {authError && (
            <p className="text-xs font-semibold text-rose-300">{authError}</p>
          )}

          <button
            type="submit"
            disabled={!passwordInput.trim() || checkingAuth}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] disabled:opacity-40 text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Lock className="w-4 h-4" />
            <span>{checkingAuth ? "Verificando…" : "Conectar Control"}</span>
          </button>
        </form>
      </div>
    );
  }

  const isTVConnected = Boolean(tvState);
  const soundOn = tvState?.soundEnabled ?? true;
  const ruleta = tvState?.ruleta;
  const trineo = tvState?.trineo;
  const premios = tvState?.premios;

  // =========================================================================
  // REMOTE CONTROL INTERFACE (MOBILE-FIRST ERGONOMIC)
  // =========================================================================
  return (
    <div className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans flex flex-col select-none">
      {/* Top Status & Global Controls Bar */}
      <header className="sticky top-0 z-40 bg-[#0a0706]/95 backdrop-blur-md border-b border-amber-500/20 px-3.5 py-2.5 space-y-2.5">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {isTVConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isTVConnected
                    ? "bg-emerald-400"
                    : channelReady
                    ? "bg-amber-400"
                    : "bg-stone-500"
                }`}
              />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-amber-100 truncate">
                {isTVConnected
                  ? "TV Conectada"
                  : channelReady
                  ? "Esperando TV…"
                  : "Conectando…"}
              </p>
              <p className="text-[10px] text-stone-400 truncate">
                {lastFeedback
                  ? lastFeedback
                  : isTVConnected
                  ? `En pantalla: ${
                      tvState?.route === "ruleta"
                        ? "Ruleta Digital"
                        : tvState?.route === "trineo"
                        ? "Trineo Navideño"
                        : "Navidad Pineda Awards"
                    }`
                  : "Activa 'Modo TV' en la compu"}
              </p>
            </div>
          </div>

          {/* Global Quick Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/posada/escaleta"
              className="w-9 h-9 rounded-full bg-[#140e0a] border border-amber-500/30 text-amber-200 flex items-center justify-center active:scale-90 transition-transform"
              title="Ver Escaleta de la noche"
              aria-label="Ver Escaleta de la noche"
            >
              <ClipboardList className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() =>
                sendCommand(
                  { type: "tv:toggle-sound" },
                  soundOn ? "Sonido silenciado" : "Sonido activado"
                )
              }
              className={`w-9 h-9 rounded-full border flex items-center justify-center active:scale-90 transition-transform ${
                soundOn
                  ? "bg-[#140e0a] border-amber-500/30 text-amber-300"
                  : "bg-stone-900 border-stone-700 text-stone-500"
              }`}
              title="Sonido en TV"
              aria-label="Sonido en TV"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => sendCommand({ type: "tv:confetti" }, "¡Confeti!")}
              className="w-9 h-9 rounded-full bg-[#140e0a] border border-amber-500/30 text-amber-300 flex items-center justify-center active:scale-90 transition-transform"
              title="Lanzar confeti"
              aria-label="Lanzar confeti"
            >
              <Sparkles className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                sendCommand(
                  { type: "tv:ping", password: verifiedPassword },
                  "Sincronizando con TV…"
                )
              }
              className="w-9 h-9 rounded-full bg-[#140e0a] border border-amber-500/30 text-amber-200 flex items-center justify-center active:scale-90 transition-transform"
              title="Sincronizar"
              aria-label="Sincronizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-9 h-9 rounded-full bg-stone-900 border border-stone-800 text-stone-400 hover:text-rose-300 flex items-center justify-center active:scale-90 transition-transform"
              title="Bloquear control"
              aria-label="Bloquear control"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-Section Switcher Tabs (Switches both Phone & Projector!) */}
        <div className="max-w-lg mx-auto grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "ruleta", label: "Ruleta", emoji: "🎡" },
              { id: "trineo", label: "Trineo", emoji: "🛷" },
              { id: "premios", label: "Premios", emoji: "🏆" },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            const isOnTV = tvState?.route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchSection(tab.id)}
                className={`relative py-2.5 px-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                  isSelected
                    ? "bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 border-amber-200 shadow-lg"
                    : "bg-[#120d0a] text-amber-100/80 border-amber-500/20"
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
                {isOnTV && !isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Controller Body */}
      <main className="flex-1 max-w-lg w-full mx-auto px-3.5 py-4 flex flex-col gap-3.5">
        {!isTVConnected && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 text-center space-y-1">
            <p className="text-xs font-bold text-amber-200">
              Enciende la pantalla en tu computadora
            </p>
            <p className="text-[11px] text-amber-100/70">
              Abre <span className="font-mono text-amber-200">/posada</span> en la
              compu del proyector y da un clic en el botón{" "}
              <strong className="text-amber-200">Modo TV</strong> arriba a la
              derecha. Se conectará sola aquí.
            </p>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 1: RULETA DIGITAL REMOTE */}
        {/* =============================================================== */}
        {activeTab === "ruleta" && (
          <div className="flex-1 flex flex-col gap-3.5">
            {/* Live Ruleta Status */}
            <div className="rounded-2xl bg-[#100b09] border border-amber-500/20 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                  Ruleta Digital
                </p>
                <p className="text-sm font-black text-white truncate">
                  {ruleta?.isSpinning
                    ? "Girando la ruleta…"
                    : ruleta?.lastSummary || "Lista para girar"}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-200 text-xs font-black shrink-0">
                {ruleta ? `${ruleta.activeCount}/${ruleta.totalCount}` : "—"}
              </span>
            </div>

            {/* Primary Giant Spin Button */}
            <button
              type="button"
              disabled={ruleta?.isSpinning}
              onClick={() =>
                sendCommand(
                  { type: "ruleta:spin-single" },
                  "Girando 1 persona…"
                )
              }
              className="w-full py-6 rounded-3xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] disabled:opacity-50 text-stone-950 font-display font-black text-xl uppercase tracking-wide shadow-[0_12px_35px_rgba(228,176,56,0.3)] active:scale-95 transition-transform flex items-center justify-center gap-2.5"
            >
              <UserCheck className="w-6 h-6 stroke-[2.5]" />
              <span>Girar 1 Persona</span>
            </button>

            {/* Secondary Draw Modes */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={ruleta?.isSpinning}
                onClick={() =>
                  sendCommand(
                    { type: "ruleta:draw-teams" },
                    "Sorteando 2 equipos (6 vs 6)…"
                  )
                }
                className="py-5 px-3 rounded-3xl bg-[#140d0a] border border-rose-500/35 hover:border-rose-400/60 disabled:opacity-50 text-white font-display font-black text-base active:scale-95 transition-transform flex flex-col items-center justify-center gap-1.5"
              >
                <Users className="w-6 h-6 text-rose-400" />
                <span>2 Equipos</span>
                <span className="text-[11px] font-sans font-semibold text-rose-300/80">
                  6 vs 6
                </span>
              </button>

              <button
                type="button"
                disabled={ruleta?.isSpinning}
                onClick={() =>
                  sendCommand(
                    { type: "ruleta:draw-group10" },
                    "Escogiendo 10 personas…"
                  )
                }
                className="py-5 px-3 rounded-3xl bg-[#140d0a] border border-emerald-500/35 hover:border-emerald-400/60 disabled:opacity-50 text-white font-display font-black text-base active:scale-95 transition-transform flex flex-col items-center justify-center gap-1.5"
              >
                <Shuffle className="w-6 h-6 text-emerald-400" />
                <span>10 Personas</span>
                <span className="text-[11px] font-sans font-semibold text-emerald-300/80">
                  Rápido
                </span>
              </button>
            </div>

            {/* Modal & Pool Helpers */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  sendCommand(
                    { type: "ruleta:close-modal" },
                    "Ventana cerrada en TV"
                  )
                }
                className={`py-3.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform ${
                  ruleta?.modalOpen
                    ? "bg-amber-400/20 border-amber-300 text-amber-100"
                    : "bg-[#100b09] border-amber-500/20 text-stone-300"
                }`}
              >
                <X className="w-4 h-4" />
                <span>Cerrar resultado</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  sendCommand(
                    { type: "ruleta:exclude-last" },
                    "Ganador(es) excluidos"
                  )
                }
                className="py-3.5 px-3 rounded-2xl bg-[#100b09] border border-amber-500/20 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <UserMinus className="w-4 h-4" />
                <span>Excluir ganador</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                sendCommand(
                  { type: "ruleta:activate-all" },
                  "Todos activados de nuevo"
                )
              }
              className="w-full py-3 rounded-2xl bg-[#100b09] border border-emerald-500/25 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Activar a todos los participantes</span>
            </button>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: TRINEO NAVIDEÑO REMOTE (BIG THUMB PADS!) */}
        {/* =============================================================== */}
        {activeTab === "trineo" && (
          <div className="flex-1 flex flex-col gap-3.5">
            {/* Live Clock & Score HUD */}
            <div className="rounded-3xl bg-[#100b09] border border-amber-500/25 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border font-mono font-black text-2xl tracking-wider ${
                    trineo?.phase === "playing" &&
                    (trineo?.secondsLeft ?? 240) <= 10
                      ? "bg-red-600/25 border-red-500 text-red-300 animate-pulse"
                      : "bg-[#18110c] border-amber-400/35 text-amber-300"
                  }`}
                >
                  <Clock className="w-5 h-5" />
                  <span>{formatClock(trineo?.secondsLeft ?? 240)}</span>
                </div>

                <div className="flex items-center gap-2 text-xs font-black">
                  <span className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                    {trineo?.score ?? 0} pts
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300">
                    {trineo?.passedCount ?? 0} pas
                  </span>
                </div>
              </div>

              {/* Current Photo Title on Projector */}
              <div className="rounded-2xl bg-[#090605] border border-amber-500/15 px-4 py-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-0.5">
                  {trineo?.phase === "playing"
                    ? "En pantalla ahora"
                    : trineo?.phase === "finished"
                    ? "Ronda terminada"
                    : "Trineo Navideño"}
                </p>
                <p className="text-xl font-black text-amber-100 font-display truncate">
                  {trineo?.phase === "playing"
                    ? trineo.currentTitle || "Cargando…"
                    : trineo?.phase === "finished"
                    ? `¡Se acabó! ${trineo.score} puntos`
                    : trineo?.totalCards
                    ? `${trineo.totalCards} imágenes listas (4:00)`
                    : "Listo para desbloquear e iniciar"}
                </p>
              </div>
            </div>

            {/* Playing State: MASSIVE PASA / AVANZA THUMB PADS */}
            {trineo?.phase === "playing" ? (
              <>
                <div className="grid grid-cols-2 gap-3.5 flex-1 min-h-[210px]">
                  <button
                    type="button"
                    onClick={() => sendCommand({ type: "trineo:pass" }, "Pasa")}
                    className="rounded-3xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-display font-black text-2xl tracking-wide shadow-[0_12px_35px_rgba(220,38,38,0.4)] transition-transform flex flex-col items-center justify-center gap-2 p-4"
                  >
                    <SkipForward className="w-10 h-10" />
                    <span>PASA</span>
                    <span className="text-xs font-sans font-bold text-red-100/80">
                      0 puntos
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      sendCommand({ type: "trineo:advance" }, "¡+1 Punto!")
                    }
                    className="rounded-3xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-display font-black text-2xl tracking-wide shadow-[0_12px_35px_rgba(5,150,105,0.45)] transition-transform flex flex-col items-center justify-center gap-2 p-4"
                  >
                    <Check className="w-11 h-11 stroke-[3]" />
                    <span>AVANZA</span>
                    <span className="text-xs font-sans font-bold text-emerald-100/90">
                      +1 punto
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    sendCommand({ type: "trineo:stop" }, "Ronda detenida")
                  }
                  className="w-full py-3.5 rounded-2xl bg-[#100b09] border border-amber-500/25 text-amber-200/80 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Detener ronda y volver al menú Trineo</span>
                </button>
              </>
            ) : (
              /* Ready / Locked / Finished State: Giant Start / Restart Button */
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    sendCommand(
                      {
                        type: "trineo:start",
                        password: verifiedPassword,
                      },
                      "¡Iniciando ronda de 4:00!"
                    )
                  }
                  className="w-full py-6 rounded-3xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-display font-black text-xl uppercase tracking-wide shadow-[0_12px_35px_rgba(228,176,56,0.35)] active:scale-95 transition-transform flex items-center justify-center gap-2.5"
                >
                  {trineo?.phase === "finished" ? (
                    <>
                      <RotateCcw className="w-6 h-6 stroke-[2.5]" />
                      <span>Volver a Comenzar (4:00)</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-6 h-6 fill-stone-950" />
                      <span>Comenzar Juego (4:00)</span>
                    </>
                  )}
                </button>

                {trineo?.phase === "locked" && (
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        {
                          type: "trineo:unlock",
                          password: verifiedPassword,
                        },
                        "Desbloqueando Trineo en TV…"
                      )
                    }
                    className="w-full py-3.5 rounded-2xl bg-[#100b09] border border-amber-500/25 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Solo desbloquear pantalla (sin iniciar reloj)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: NAVIDAD PINEDA AWARDS REMOTE (CEREMONY CONTROLLER) */}
        {/* =============================================================== */}
        {activeTab === "premios" && (
          <div className="flex-1 flex flex-col gap-3.5">
            {/* Votes Summary & Refresh */}
            <div className="rounded-2xl bg-[#100b09] border border-amber-500/20 p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                    Navidad Pineda Awards
                  </p>
                  <p className="text-sm font-black text-white">
                    {premios?.unlocked
                      ? `${premios.totalVotes} votos acumulados`
                      : "Resultados cerrados en TV"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  sendCommand(
                    { type: "premios:refresh", password: verifiedPassword },
                    "Actualizando votos…"
                  )
                }
                className="px-3 py-2 rounded-xl bg-[#18110c] border border-amber-500/30 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Actualizar</span>
              </button>
            </div>

            {premios?.ceremonyOpen ? (
              <>
                {/* Active Category Spotlight */}
                <div className="rounded-3xl bg-[#100b09] border border-amber-400/40 p-5 text-center space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-300">
                    Categoría {premios.currentCategoryNumber || "01"} /{" "}
                    {premios.categoryCount || AWARD_CATEGORIES.length}
                  </p>
                  <h2 className="text-xl font-black text-white font-display leading-snug">
                    {premios.currentCategoryTitle || "Ceremonia en vivo"}
                  </h2>
                  <p className="text-xs font-semibold text-stone-400">
                    {premios.currentRevealed
                      ? `🏆 Ganador revelado: ${premios.currentTop1 || "Sin votos"}`
                      : "Sobre cerrado en el proyector"}
                  </p>
                </div>

                {/* Giant Reveal / Confetti Button */}
                {!premios.currentRevealed ? (
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        { type: "premios:ceremony-reveal" },
                        "¡Abriendo sobre y revelando ganadores!"
                      )
                    }
                    className="w-full py-6 rounded-3xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-display font-black text-lg uppercase tracking-wide shadow-[0_12px_35px_rgba(228,176,56,0.35)] active:scale-95 transition-transform flex items-center justify-center gap-2.5"
                  >
                    <MailOpen className="w-6 h-6" />
                    <span>Abrir Sobre y Revelar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand({ type: "tv:confetti" }, "¡Más confeti!")
                    }
                    className="w-full py-5 rounded-3xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-display font-black text-base uppercase tracking-wide active:scale-95 transition-transform flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-5 h-5" />
                    <span>Ganador Revelado · Lanzar Confeti</span>
                  </button>
                )}

                {/* Prev / Next Category */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        { type: "premios:ceremony-prev" },
                        "Categoría anterior"
                      )
                    }
                    className="py-4 rounded-2xl bg-[#140e0a] border border-amber-500/30 text-amber-100 font-black text-sm flex items-center justify-center gap-1.5 active:scale-95"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendCommand(
                        { type: "premios:ceremony-next" },
                        "Siguiente categoría"
                      )
                    }
                    className="py-4 rounded-2xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-sm flex items-center justify-center gap-1.5 active:scale-95"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Direct Jump Pills */}
                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {AWARD_CATEGORIES.map((cat, idx) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        sendCommand(
                          { type: "premios:ceremony-goto", index: idx },
                          `Categoría ${cat.number}`
                        )
                      }
                      className={`py-2.5 rounded-xl text-xs font-black border transition-colors active:scale-95 ${
                        premios.ceremonyIndex === idx
                          ? "bg-amber-400 text-stone-950 border-amber-200"
                          : "bg-[#100b09] text-amber-200/80 border-amber-500/20"
                      }`}
                    >
                      {cat.number}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    sendCommand(
                      { type: "premios:ceremony-close" },
                      "Saliendo de Modo Ceremonia"
                    )
                  }
                  className="w-full py-3 rounded-2xl bg-stone-900 border border-stone-800 text-stone-300 text-xs font-bold active:scale-95"
                >
                  Salir de Modo Ceremonia
                </button>
              </>
            ) : (
              /* Ceremony Not Open Yet */
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    sendCommand(
                      {
                        type: "premios:ceremony-open",
                        index: 0,
                        password: verifiedPassword,
                      },
                      "Abriendo Modo Ceremonia en proyector…"
                    )
                  }
                  className="w-full py-6 rounded-3xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-display font-black text-lg uppercase tracking-wide shadow-[0_12px_35px_rgba(228,176,56,0.35)] active:scale-95 transition-transform flex items-center justify-center gap-2.5"
                >
                  <Tv className="w-6 h-6" />
                  <span>Abrir Modo Ceremonia en TV</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    sendCommand(
                      { type: "premios:unlock", password: verifiedPassword },
                      "Mostrando tablero de resultados en TV…"
                    )
                  }
                  className="w-full py-3.5 rounded-2xl bg-[#100b09] border border-amber-500/25 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 active:scale-95"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>Mostrar tablero Top 3 en TV</span>
                </button>

                {/* Quick Jump directly into any Ceremony Category */}
                <div className="rounded-2xl bg-[#100b09] border border-amber-500/15 p-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 px-1">
                    Saltar directo a una categoría en Ceremonia
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {AWARD_CATEGORIES.map((cat, idx) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          sendCommand(
                            {
                              type: "premios:ceremony-open",
                              index: idx,
                              password: verifiedPassword,
                            },
                            `Abriendo ${cat.number} en TV…`
                          )
                        }
                        className="w-full text-left px-3 py-2.5 rounded-xl bg-[#150f0c] hover:bg-[#1e1510] border border-amber-500/15 flex items-center gap-2.5 text-xs font-bold text-amber-100 active:scale-[0.99]"
                      >
                        <span className="text-base">{cat.emoji}</span>
                        <span className="font-mono text-amber-300">
                          {cat.number}
                        </span>
                        <span className="truncate">{cat.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
