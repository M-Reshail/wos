"use client";

import { useEffect, useRef } from "react";

interface SnowflakeParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  radius: number;
  alpha: number;
  isCrystal: boolean;
}

const FOV = 520;
const MAX_DEPTH = 900;

export function Snowfall3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    const count = width < 640 ? 55 : 90;

    function createFlake(randomY: boolean): SnowflakeParticle {
      const z = Math.random() * MAX_DEPTH;
      return {
        x: (Math.random() - 0.5) * width * 1.8,
        y: randomY
          ? (Math.random() - 0.5) * height * 1.6
          : -height * 0.85 - Math.random() * 140,
        z,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.65 + Math.random() * 1.35,
        vz: (Math.random() - 0.5) * 0.35,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 0.025,
        vry: (Math.random() - 0.5) * 0.025,
        vrz: (Math.random() - 0.5) * 0.02,
        radius: 3.5 + Math.random() * 7.5,
        alpha: 0.42 + Math.random() * 0.52,
        isCrystal: z < MAX_DEPTH * 0.52,
      };
    }

    const flakes: SnowflakeParticle[] = Array.from({ length: count }, () =>
      createFlake(true)
    );

    function drawCrystal(
      context: CanvasRenderingContext2D,
      size: number,
      rx: number,
      ry: number,
      rz: number,
      alpha: number
    ) {
      const scaleX = Math.max(0.22, Math.abs(Math.cos(ry)));
      const scaleY = Math.max(0.22, Math.abs(Math.cos(rx)));

      context.save();
      context.rotate(rz);
      context.scale(scaleX, scaleY);
      context.globalAlpha = alpha;
      context.strokeStyle = "rgba(255, 255, 255, 0.95)";
      context.shadowColor = "rgba(125, 211, 252, 0.75)";
      context.shadowBlur = 8;
      context.lineWidth = Math.max(1, size * 0.13);
      context.lineCap = "round";

      for (let i = 0; i < 6; i++) {
        context.save();
        context.rotate((Math.PI / 3) * i);
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(0, -size);
        // Side crystal barbs
        context.moveTo(0, -size * 0.55);
        context.lineTo(-size * 0.28, -size * 0.78);
        context.moveTo(0, -size * 0.55);
        context.lineTo(size * 0.28, -size * 0.78);
        context.stroke();
        context.restore();
      }
      context.restore();
    }

    let animId = 0;
    let time = 0;

    function renderFrame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      time += 0.012;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReducedMotion) {
          f.x += f.vx + Math.sin(time + f.z * 0.01) * 0.35;
          f.y += f.vy;
          f.z += f.vz;
          f.rx += f.vrx;
          f.ry += f.vry;
          f.rz += f.vrz;
        }

        if (f.z < 10) f.z = MAX_DEPTH;
        if (f.z > MAX_DEPTH) f.z = 10;

        const perspective = FOV / (FOV + f.z);
        const screenX = width * 0.5 + f.x * perspective;
        const screenY = height * 0.5 + f.y * perspective;
        const projectedSize = f.radius * perspective * 1.45;

        if (screenY > height + 40 || screenX < -120 || screenX > width + 120) {
          flakes[i] = createFlake(false);
          continue;
        }

        const depthFade = Math.min(1, perspective * 1.35);
        const finalAlpha = f.alpha * depthFade;

        ctx.save();
        ctx.translate(screenX, screenY);

        if (f.isCrystal && projectedSize >= 3.2) {
          drawCrystal(ctx, projectedSize, f.rx, f.ry, f.rz, finalAlpha);
        } else {
          ctx.globalAlpha = finalAlpha * 0.85;
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, projectedSize);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
          grad.addColorStop(0.5, "rgba(224, 242, 254, 0.65)");
          grad.addColorStop(1, "rgba(186, 230, 253, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, projectedSize, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();

    return () => {
      window.removeEventListener("resize", resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
}
