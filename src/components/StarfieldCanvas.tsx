import { useEffect, useRef } from 'react';

interface StarfieldCanvasProps {
  warpActive: boolean;
  onFpsSample?: (fps: number, frameTimeMs: number) => void;
}

interface Star {
  x: number;
  y: number;
  z: number;
  color: string;
}

const STAR_COLORS = ['#ffffff', '#d6f0ff', '#99ddff', '#ffeedd', '#ffd8a8'];
const STAR_COUNT = 540;

export function StarfieldCanvas({ warpActive, onFpsSample }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const warpRef = useRef(warpActive);
  const fpsCallbackRef = useRef(onFpsSample);

  useEffect(() => {
    warpRef.current = warpActive;
  }, [warpActive]);

  useEffect(() => {
    fpsCallbackRef.current = onFpsSample;
  }, [onFpsSample]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let cx = 0;
    let cy = 0;
    let currentSpeed = warpRef.current ? 30 : 1.5;
    let animId = 0;

    const stars: Star[] = [];

    const resetStar = (s: Star, randomDepth: boolean) => {
      s.x = (Math.random() - 0.5) * w * 2;
      s.y = (Math.random() - 0.5) * h * 2;
      s.z = randomDepth ? Math.random() * w + 1 : w;
      s.color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cx = w / 2;
      cy = h / 2;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    for (let i = 0; i < STAR_COUNT; i++) {
      const s: Star = { x: 0, y: 0, z: 1, color: '#fff' };
      resetStar(s, true);
      stars.push(s);
    }

    window.addEventListener('resize', resize);

    let frameCount = 0;
    let lastFpsTs = performance.now();
    let lastFrameTs = performance.now();
    let accumFrameMs = 0;

    const renderFrame = (now: number) => {
      const dtMs = Math.max(0.1, now - lastFrameTs);
      lastFrameTs = now;
      frameCount++;
      accumFrameMs += dtMs;

      if (now - lastFpsTs >= 1000) {
        const fps = Math.round((frameCount * 1000) / (now - lastFpsTs));
        const avgMs = Number((accumFrameMs / frameCount).toFixed(1));
        fpsCallbackRef.current?.(fps, avgMs);
        frameCount = 0;
        accumFrameMs = 0;
        lastFpsTs = now;
      }

      const isWarp = warpRef.current && !prefersReducedMotion;
      const targetSpeed = prefersReducedMotion ? 0.25 : isWarp ? 34 : 1.55;
      currentSpeed += (targetSpeed - currentSpeed) * 0.055;

      // Fond avec traînée douce en mode Warp
      ctx.fillStyle = isWarp ? 'rgba(0, 4, 15, 0.34)' : 'rgba(0, 0, 0, 0.68)';
      ctx.fillRect(0, 0, w, h);

      const fov = w * 0.45;
      const factor = Math.min(2.2, dtMs / 16.667);

      for (let i = 0; i < STAR_COUNT; i++) {
        const s = stars[i];
        s.z -= currentSpeed * factor;

        if (s.z <= 1) {
          resetStar(s, false);
          continue;
        }

        const sx = (s.x / s.z) * fov + cx;
        const sy = (s.y / s.z) * fov + cy;

        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) {
          resetStar(s, false);
          continue;
        }

        const trailZ = Math.min(w, s.z + currentSpeed * (isWarp ? 3.5 : 1.25));
        const px = (s.x / trailZ) * fov + cx;
        const py = (s.y / trailZ) * fov + cy;

        const size = Math.max(0.6, (1 - s.z / w) * (isWarp ? 2.7 : 2.1));

        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      animId = window.requestAnimationFrame(renderFrame);
    };

    animId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background: 'radial-gradient(circle at 50% 50%, #060d1f 0%, #000000 76%)',
      }}
    />
  );
}
