"use client";

import { useState } from "react";
import { Radio, Copy, Check, X, Smartphone, Power } from "lucide-react";
import { RealtimeStatus } from "@/lib/posada-remote";
import { unlockPosadaAudio, playTickSound } from "./posadaSounds";

interface PosadaTVButtonProps {
  tvMode: boolean;
  status: RealtimeStatus;
  onEnable: () => void;
  onDisable: () => void;
}

export function PosadaTVButton({
  tvMode,
  status,
  onEnable,
  onDisable,
}: PosadaTVButtonProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [copied, setCopied] = useState(false);

  const controlUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/posada/control`
      : "https://www.alternika.com.mx/posada/control";

  const handleClick = () => {
    if (!tvMode) {
      // Unlock Web Audio in this user gesture so remote commands can play sound on TV!
      unlockPosadaAudio();
      playTickSound(0.14);
      onEnable();
      setShowInfo(true);
    } else {
      unlockPosadaAudio();
      setShowInfo(true);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(controlUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-full border text-xs font-bold transition-colors ${
          tvMode
            ? status === "connected"
              ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/25"
              : "bg-amber-500/15 border-amber-400/50 text-amber-200"
            : "bg-[#120d0a] border-amber-500/25 text-amber-200 hover:border-amber-400/60"
        }`}
        title={
          tvMode
            ? "Modo TV activo — ver enlace del control remoto"
            : "Activar Modo TV para controlar desde tu celular"
        }
      >
        <span className="relative flex h-2 w-2">
          {tvMode && status === "connected" && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          )}
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              !tvMode
                ? "bg-stone-500"
                : status === "connected"
                ? "bg-emerald-400"
                : "bg-amber-400"
            }`}
          />
        </span>
        <Radio className="w-3.5 h-3.5 hidden sm:inline" />
        <span>
          {!tvMode
            ? "Modo TV"
            : status === "connected"
            ? "TV Activa"
            : "Conectando…"}
        </span>
      </button>

      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#100b09] border border-amber-400/40 p-6 space-y-4 text-center shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-stone-900 border border-amber-500/25 text-amber-200 flex items-center justify-center"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
              <Smartphone className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                {status === "connected"
                  ? "🟢 Pantalla lista para control remoto"
                  : "🟡 Conectando canal en vivo…"}
              </p>
              <h3 className="text-xl font-black text-amber-50 font-display">
                Controla desde tu celular
              </h3>
              <p className="text-xs text-stone-400">
                Abre esta dirección en cualquier teléfono e ingresa tu contraseña
                para manejar Ruleta, Trineo y Premios en esta pantalla:
              </p>
            </div>

            <div className="rounded-2xl bg-[#090605] border border-amber-500/25 p-3 space-y-2.5">
              <p className="font-mono text-xs sm:text-sm font-bold text-amber-200 break-all select-all">
                {controlUrl}
              </p>
              <button
                type="button"
                onClick={handleCopy}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#f7d774] via-[#e4b038] to-[#c98e1e] text-stone-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Enlace copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar enlace</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-stone-500">
              El sonido y las animaciones saldrán por esta computadora. Modo TV se
              mantendrá activo al cambiar entre juegos.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDisable();
                  setShowInfo(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-rose-950/80"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Apagar Modo TV</span>
              </button>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="flex-1 py-2.5 rounded-xl bg-stone-900 border border-amber-500/25 text-amber-100 text-xs font-bold"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
