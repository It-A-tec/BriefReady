'use client';
import { useEffect, useRef, useState } from 'react';

const DURATION = 1400;

/** A ring counts in, then folds into the header logo. Click or press a key to skip. */
export function Intro() {
  const [on, setOn] = useState(true);
  const [fold, setFold] = useState('');
  const [count, setCount] = useState(0);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.location.hash) return setOn(false);
    let frame = 0, timer = 0, start = 0;
    const skip = () => setOn(false);
    const step = (now: number) => {
      start ||= now;
      const p = Math.min(1, (now - start) / DURATION);
      setCount(Math.round(100 * (1 - (1 - p) ** 3)));
      if (p < 1) { frame = requestAnimationFrame(step); return; }
      const from = ring.current?.getBoundingClientRect();
      const to = document.querySelector('header svg')?.getBoundingClientRect();
      if (from && to) setFold(`translate(${to.x + to.width / 2 - from.x - from.width / 2}px, ${to.y + to.height / 2 - from.y - from.height / 2}px) scale(${to.width / from.width})`);
      timer = window.setTimeout(skip, 750);
    };
    frame = requestAnimationFrame(step);
    window.addEventListener('keydown', skip, { once: true });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); window.removeEventListener('keydown', skip); };
  }, []);

  if (!on) return null;
  return (
    <div data-testid="intro" onClick={() => setOn(false)}
      className={`fixed inset-0 z-50 grid cursor-pointer place-items-center transition-colors duration-700 ${fold ? 'pointer-events-none bg-transparent' : 'bg-obsidian'}`}>
      <div ref={ring} className="relative grid size-44 place-items-center transition-transform duration-700 ease-[cubic-bezier(.7,0,.2,1)]" style={{ transform: fold }}>
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--color-line)" strokeWidth="3" />
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--color-ice)" strokeWidth="7" pathLength="100" strokeDasharray={`${count} 100`} />
        </svg>
        <span className={`text-4xl font-semibold tabular-nums transition-opacity ${fold ? 'opacity-0' : ''}`}>{count}</span>
      </div>
      {!fold && <button type="button" className="absolute bottom-8 cursor-pointer text-sm text-mist underline underline-offset-4">Skip intro animation</button>}
    </div>
  );
}
