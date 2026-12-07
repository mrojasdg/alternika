"use client";

import { useEffect, useRef } from "react";

interface ConfettiOverlayProps {
  burstKey: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  opacity: number;
}

const CONFETTI_COLORS = [
  "#fbbf24",
  "#f43f5e",
  "#10b981",
  "#38bdf8",
  "#ffffff",
  "#f59e0b",
];

/**
 * Lightweight, zero-idle-cost confetti burst (only runs for ~2s when triggered)
 */
export function ConfettiOverlay({ burstKey }: ConfettiOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (burstKey === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    // 1x pixel ratio for confetti is imperceptible and 4x faster on Retina displays
    canvas.width = width;
    canvas.height = height;

    const count = width < 640 ? 40 : 65;
    const particles: ConfettiParticle[] = [];

    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const originX = fromLeft ? width * 0.28 : width * 0.72;
      const originY = height * 0.42;
      const angle = Math.random() * Math.PI * 2;
      const speed = 4.5 + Math.random() * 9.5;

      particles.push({
        x: originX + (Math.random() - 0.5) * 100,
        y: originY + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6,
        size: 5 + Math.random() * 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * 6.28,
        vRot: (Math.random() - 0.5) * 0.25,
        opacity: 1,
      });
    }

    let animId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      let alive = false;
      for (const p of particles) {
        p.vy += 0.28;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (elapsed > 1100) {
          p.opacity -= 0.04;
        }

        if (p.opacity > 0 && p.y < height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
          ctx.restore();
        }
      }

      if (alive && elapsed < 2400) {
        animId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[80] pointer-events-none w-full h-full"
    />
  );
}
