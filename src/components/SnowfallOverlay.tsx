import { useEffect, useRef } from 'react';

interface SnowfallOverlayProps {
  enabled: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  alpha: number;
  swayPhase: number;
}

export function SnowfallOverlay({ enabled }: SnowfallOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    if (!enabled) {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    const flakeCount = width < 768 ? 55 : 95;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const fract = (n: number) => n - Math.floor(n);
      const r1 = fract(Math.sin((idx + 1) * 19.31) * 43758.5453);
      const r2 = fract(Math.sin((idx + 1) * 47.73) * 19341.2314);
      const r3 = fract(Math.sin((idx + 1) * 83.17) * 28411.7712);
      return {
        x: r1 * width,
        y: r2 * height,
        radius: 0.9 + r3 * 2.1,
        speedY: 18 + r3 * 36,
        speedX: (r1 - 0.5) * 12,
        alpha: 0.16 + r3 * 0.42,
        swayPhase: r2 * Math.PI * 2,
      };
    });

    const drawFrame = (timeSec: number, dtSec: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (!prefersReduced) {
          flake.y += flake.speedY * dtSec;
          flake.x +=
            (flake.speedX + Math.sin(timeSec * 0.8 + flake.swayPhase) * 10) *
            dtSec;
          if (flake.y > height + 6) {
            flake.y = -6;
            flake.x = (flake.x + width) % width;
          }
          if (flake.x > width + 6) flake.x = -6;
          if (flake.x < -6) flake.x = width + 6;
        }
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 238, 255, ${flake.alpha.toFixed(2)})`;
        ctx.fill();
      }
    };

    if (prefersReduced) {
      drawFrame(0, 0);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let lastTs = performance.now();
    const tick = (now: number) => {
      const elapsed = now - lastTs;
      if (elapsed >= 33) {
        const dtSec = Math.min(elapsed / 1000, 0.06);
        lastTs = now;
        drawFrame(now / 1000, dtSec);
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="snowfall-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
