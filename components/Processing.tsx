'use client';
import { useEffect, useRef, useState } from 'react';

/** The server does not report stages, so this shows what the analysis does and real elapsed time, not progress. */
export function Processing({ onCancel }: { onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }); }, []);
  useEffect(() => { const id = setInterval(() => setSeconds((s) => s + 1), 1000); return () => clearInterval(id); }, []);
  return (
    <div ref={box} className="card panel-in relative scroll-mb-4 overflow-hidden p-5">
      <div className="flex flex-wrap items-center gap-4">
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden>
          {[8, 20, 32].map((y, i) => <path key={y} d={`M4 20C24 20 24 ${y} 52 ${y}`} fill="none" stroke={['#6ee7a8', '#fcd34d', '#7aa2ff'][i]} strokeWidth="2" className="flow" />)}
          <circle cx="5" cy="20" r="4" fill="#9b87f5" />
        </svg>
        <div className="min-w-0 flex-1">
          <p role="status" className="font-semibold">{seconds < 15 ? 'Gemini is analysing your request' : 'This is taking longer than usual'}</p>
          <p className="text-sm text-mist">
            {seconds < 15 ? 'It sorts what is stated, what is vague and what is absent. Quotations are then checked against your text.' : 'Still waiting. The server stops after about 55 seconds, and you can cancel now.'}
          </p>
        </div>
        <span className="text-sm text-mist tabular-nums" aria-hidden>{seconds}s</span>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel analysis</button>
      </div>
      <div aria-hidden className="mt-4 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" style={{ animationDelay: `${i * 0.2}s` }} />)}
      </div>
    </div>
  );
}
