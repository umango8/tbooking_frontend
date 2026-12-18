"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  kind: "flower" | "ribbon" | "sparkle";
  alpha: number;
}

const COLORS = [
  "#174D3A",
  "#C6A46C",
  "#26845B",
  "#E8998D",
  "#F4B942",
  "#D65C5C",
  "#FFFFFF",
];

function drawFlower(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string
) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, size * 0.55, size * 0.34, size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#C6A46C";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

export function CelebrationBurst() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const w = canvas.width;
    const h = canvas.height;
    const particles: Particle[] = [];

    // Launch party-bomb bursts from left, right, and top-center
    const origins = [
      { x: w * 0.18, y: h * 0.72, angleBase: -Math.PI / 3 },
      { x: w * 0.82, y: h * 0.72, angleBase: (-Math.PI * 2) / 3 },
      { x: w * 0.5, y: h * 0.45, angleBase: -Math.PI / 2 },
    ];

    origins.forEach((origin, oIdx) => {
      const count = oIdx === 2 ? 42 : 34;
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 1.35;
        const angle = origin.angleBase + spread;
        const speed = 6 + Math.random() * 11;
        const roll = Math.random();
        particles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 5 + Math.random() * 6,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.18,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          kind: roll < 0.42 ? "flower" : roll < 0.82 ? "ribbon" : "sparkle",
          alpha: 1,
        });
      }
    });

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24; // gentle gravity
        p.vx *= 0.985;
        p.rotation += p.vRot;
        if (elapsed > 2200) {
          p.alpha = Math.max(0, 1 - (elapsed - 2200) / 1400);
        }

        if (p.alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.kind === "flower") {
          drawFlower(ctx, p.size, p.color);
        } else if (p.kind === "ribbon") {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.7, -p.size * 0.28, p.size * 1.4, p.size * 0.56);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < 3700) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
