'use client';
import { useEffect, useRef } from 'react';

// Read in threes: stated (confirmed), vague (unclear), not provided (missing). Column = index % 3.
const WORDS = [
  'a website', 'make it modern', 'budget?',
  'for my shop', 'ASAP', 'deadline?',
  'UPI payments', 'premium feel', 'who writes the text?',
  'works on phones', 'not too costly', 'how many pages?',
  'contact form', 'attractive', 'who hosts it?',
];
const COLOURS = ['#6ee7a8', '#fcd34d', '#7aa2ff'];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Loose fragments of a client message drift, then settle into three ordered columns. */
export function Fragments({ settled }: { settled: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const skip = useRef(settled);
  skip.current = settled;

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0, height = 0, frame = 0, visible = true;
    const start = performance.now();
    const count = window.innerWidth < 640 ? 9 : WORDS.length;
    // Deterministic pseudo-random scatter.
    const rand = (i: number, k: number) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = el.clientWidth; height = el.clientHeight;
      el.width = width * dpr; el.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const seconds = (now - start) / 1000;
      const t = calm || skip.current ? 1 : ease(Math.min(1, Math.max(0, (seconds - 1.1) / 1.9)));
      const wide = width >= 900;
      ctx.clearRect(0, 0, width, height);
      ctx.font = `500 ${wide ? 13 : 11}px "Inter Variable", sans-serif`;
      const points = WORDS.slice(0, count).map((word, i) => {
        const column = i % 3, row = Math.floor(i / 3);
        const drift = calm ? 0 : Math.sin(seconds * 0.5 + i) * (7 - t * 4);
        const fromX = rand(i, 1) * width * 0.86 + width * 0.04, fromY = rand(i, 2) * height * 0.9 + height * 0.05;
        // Order forms to the right of the headline on wide screens, and below it on small ones.
        const toX = wide ? width * 0.62 + column * width * 0.125 : width * 0.05 + column * width * 0.32;
        const toY = wide ? height * 0.16 + row * 38 : height - 150 + row * 24;
        return { word, column, x: fromX + (toX - fromX) * t, y: fromY + (toY - fromY) * t + drift };
      });
      ctx.lineWidth = 1;
      points.forEach((p, i) => {
        const next = points[i + 3] ?? null;
        if (next) {
          ctx.strokeStyle = COLOURS[p.column];
          ctx.globalAlpha = 0.08 + 0.3 * t;
          ctx.beginPath(); ctx.moveTo(p.x, p.y + 4); ctx.lineTo(next.x, next.y - 8); ctx.stroke();
        }
        ctx.globalAlpha = wide ? 0.34 + 0.4 * t : 0.3;
        ctx.fillStyle = t > 0.5 ? COLOURS[p.column] : '#a9b4cc';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill();
        ctx.fillText(p.word, p.x + 8, p.y + 4, width * (wide ? 0.115 : 0.28));
      });
      ctx.globalAlpha = 1;
    };

    let last = 0;
    const loop = (now: number) => {
      if (now - last > 32) { draw(now); last = now; } // about 30fps is enough for slow drift
      if (visible) frame = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting;
      if (visible && !calm) frame = requestAnimationFrame(loop);
    });
    const onResize = () => { resize(); draw(performance.now()); };
    resize(); draw(start); observer.observe(el);
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('resize', onResize); };
  }, []);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
