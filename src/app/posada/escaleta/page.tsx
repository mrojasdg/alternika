"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Radio,
  RotateCcw,
  ExternalLink,
} from "lucide-react";

interface EscaletaItem {
  id: string;
  number: number;
  title: string;
  emoji: string;
  href?: string;
}

const ESCALETA_ITEMS: EscaletaItem[] = [
  { id: "01", number: 1, title: "Posada original", emoji: "🕯️" },
  {
    id: "02",
    number: 2,
    title: "El trineo",
    emoji: "🛷",
    href: "/posada/trineo",
  },
  { id: "03", number: 3, title: "Piñata Caliente", emoji: "🪅" },
  { id: "04", number: 4, title: "Bomba Navideña", emoji: "💣" },
  {
    id: "05",
    number: 5,
    title: "Navidad Pineda Awards",
    emoji: "🏆",
    href: "/posada/premios",
  },
  { id: "06", number: 6, title: "Sillas musicales", emoji: "🪑" },
  { id: "07", number: 7, title: "Juego perdedor de perdedores", emoji: "🎲" },
  { id: "08", number: 8, title: "Palabras de agradecimiento", emoji: "🎙️" },
  { id: "09", number: 9, title: "Abrazo", emoji: "🤗" },
];

const STORAGE_KEY = "posada_escaleta_done_v1";

export default function PosadaEscaletaPage() {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setCompleted(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // Ignore storage errors
    }
  }, [completed, hydrated]);

  const toggleItem = (id: string) => {
    setCompleted((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetAll = () => {
    setCompleted({});
  };

  const doneCount = ESCALETA_ITEMS.filter((item) => completed[item.id]).length;

  return (
    <div
      className="min-h-[100dvh] bg-[#070506] text-amber-50 font-sans selection:bg-amber-400 selection:text-stone-950"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 35% at 50% 0%, rgba(212,162,56,0.14), transparent 70%)",
      }}
    >
      <header className="sticky top-0 z-40 bg-[#070506]/90 backdrop-blur-md border-b border-amber-500/15 px-4 h-14 flex items-center justify-between gap-2">
        <Link
          href="/posada"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200/90 hover:text-amber-100"
        >
          <ArrowLeft className="w-4 h-4 text-amber-400" />
          <span>Posada Pineda 2026</span>
        </Link>

        <Link
          href="/posada/control"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-200 text-xs font-bold hover:bg-amber-400/20 transition-colors"
        >
          <Radio className="w-3.5 h-3.5 text-amber-300" />
          <span>Control TV</span>
        </Link>
      </header>

      <main className="max-w-lg mx-auto px-4 py-7 pb-14 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300/85">
            Posada Pineda 2026
          </p>
          <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fff3c4] via-[#e8b949] to-[#b8821d]">
            Escaleta de la Noche
          </h1>
          <div className="flex items-center justify-center gap-3 pt-1">
            <span className="text-xs font-semibold text-stone-400">
              {doneCount} de {ESCALETA_ITEMS.length} actividades
            </span>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-300/80 hover:text-amber-200"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>
        </div>

        <ol className="space-y-2.5">
          {ESCALETA_ITEMS.map((item) => {
            const isDone = Boolean(completed[item.id]);
            return (
              <li
                key={item.id}
                className={`rounded-2xl border transition-colors ${
                  isDone
                    ? "bg-emerald-950/20 border-emerald-500/30"
                    : "bg-[#100b09] border-amber-500/20"
                }`}
              >
                <div className="flex items-center gap-3 p-3.5 sm:p-4">
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="flex-1 flex items-center gap-3.5 text-left min-w-0 active:scale-[0.99] transition-transform"
                  >
                    <span
                      className={`w-9 h-9 rounded-xl font-mono font-black text-sm flex items-center justify-center shrink-0 border transition-colors ${
                        isDone
                          ? "bg-emerald-500 border-emerald-400 text-stone-950"
                          : "bg-amber-400/10 border-amber-400/35 text-amber-300"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : item.number}
                    </span>

                    <span className="text-xl shrink-0">{item.emoji}</span>

                    <span
                      className={`text-base sm:text-lg font-bold leading-snug transition-colors ${
                        isDone
                          ? "text-stone-500 line-through"
                          : "text-amber-50"
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>

                  {item.href && (
                    <Link
                      href={item.href}
                      className="w-9 h-9 rounded-xl bg-[#18110c] border border-amber-500/25 text-amber-300 hover:border-amber-400/60 flex items-center justify-center shrink-0"
                      title={`Abrir ${item.title}`}
                      aria-label={`Abrir ${item.title}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
