import { useEffect, useRef } from 'react';

type ParticleMode = 'void' | 'bubbles' | 'spores' | 'mineral' | 'pollen' | 'embers';

interface AmbientCanvasProps {
  mode: ParticleMode;
  className?: string;
  density?: number;
  paused?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  color: string;
}

const MODE_PALETTES: Record<ParticleMode, string[]> = {
  void: ['46, 230, 214', '125, 211, 252', '196, 181, 253'],
  bubbles: ['56, 189, 248', '46, 230, 214', '186, 230, 253'],
  spores: ['46, 230, 214', '94, 234, 212', '125, 211, 252'],
  mineral: ['125, 211, 252', '165, 180, 252', '207, 234, 246'],
  pollen: ['196, 181, 253', '94, 234, 212', '224, 242, 254'],
  embers: ['103, 232, 249', '196, 181, 253', '147, 197, 253'],
};

export function AmbientCanvas({
  mode,
  className = '',
  density = 42,
  paused = false,
}: AmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let isVisible = true;
    let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: e.clientX / Math.max(window.innerWidth, 1),
        y: e.clientY / Math.max(window.innerHeight, 1),
      };
    };
    if (!prefersReduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const palette = MODE_PALETTES[mode];
    const particles: Particle[] = Array.from({ length: density }, () => {
      const baseVy =
        mode === 'bubbles'
          ? -(0.18 + Math.random() * 0.35)
          : mode === 'mineral'
            ? 0.08 + Math.random() * 0.18
            : (Math.random() - 0.5) * 0.22;

      return {
        x: Math.random() * Math.max(width, 300),
        y: Math.random() * Math.max(height, 300),
        vx: (Math.random() - 0.5) * 0.22,
        vy: baseVy,
        radius: 0.9 + Math.random() * 2.1,
        alpha: 0.16 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    });

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const driftX = (pointerRef.current.x - 0.5) * 0.16;
      const driftY = (pointerRef.current.y - 0.5) * 0.12;

      for (const p of particles) {
        if (!prefersReduced) {
          p.phase += 0.012;
          p.x += p.vx + Math.sin(p.phase) * 0.12 + driftX;
          p.y += p.vy + Math.cos(p.phase * 0.8) * 0.08 + driftY;

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }

        const pulse = prefersReduced ? 1 : 0.65 + 0.35 * Math.sin(time * 0.0014 + p.phase);
        const currentAlpha = p.alpha * pulse;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${currentAlpha})`;
        ctx.fill();

        if (p.radius > 2.1) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.color}, ${currentAlpha * 0.18})`;
          ctx.fill();
        }
      }

      if (!prefersReduced && isVisible && !isPageHidden && !paused) {
        animId = window.requestAnimationFrame(renderFrame);
      } else {
        animId = 0;
      }
    };

    const syncLoop = () => {
      if (prefersReduced) return;
      if (isVisible && !isPageHidden && !paused) {
        if (!animId) {
          animId = window.requestAnimationFrame(renderFrame);
        }
      } else if (animId) {
        window.cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          syncLoop();
        },
        { threshold: 0 }
      );
      intersectionObserver.observe(canvas);
    }

    const onVisibilityChange = () => {
      isPageHidden = document.hidden;
      syncLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (prefersReduced) {
      renderFrame(0);
    } else {
      syncLoop();
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
      if (intersectionObserver) {
        intersectionObserver.disconnect();
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (!prefersReduced) {
        window.removeEventListener('pointermove', onPointerMove);
      }
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [mode, density, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
