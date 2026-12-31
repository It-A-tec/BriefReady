'use client';
import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

import { tilt, untilt } from '../useEffects';

const STAGES = ['Client request', 'Analysis', 'Structured brief'];

export function HeroPreview() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPlaying(false); setStage(2); }
  }, []);
  useEffect(() => {
    if (!playing || hover) return;
    const id = setInterval(() => setStage((s) => (s + 1) % 3), 3200);
    return () => clearInterval(id);
  }, [playing, hover]);

  const panel = (i: number) => `glass min-w-0 p-4 transition-[opacity,translate,border-color] duration-500 ${stage === i ? 'border-ice/50! lg:-translate-y-2' : 'opacity-60'}`;
  const vague = (word: string) => <span className={`-mx-0.5 rounded px-0.5 transition-colors duration-500 ${stage > 0 ? 'bg-amber-300/20 text-amber-200' : ''}`}>{word}</span>;

  return (
    <figure data-tilt onPointerMove={tilt} onPointerEnter={() => setHover(true)} onPointerLeave={(e) => { setHover(false); untilt(e); }} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {STAGES.map((name, i) => (
          <button key={name} type="button" aria-pressed={stage === i} onClick={() => { setStage(i); setPlaying(false); }}
            className={`cursor-pointer rounded-full px-2 py-1.5 text-xs transition-colors sm:px-3 sm:text-sm ${stage === i ? 'bg-white/10 text-white' : 'text-mist hover:text-white'}`}>
            {name}
          </button>
        ))}
        <button type="button" className="btn btn-quiet ml-auto min-h-8! px-3!" onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{playing ? 'Pause' : 'Play'}
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1.15fr] lg:items-stretch lg:gap-0">
        <div className={panel(0)}>
          <p className="text-sm font-semibold">Unstructured request</p>
          <p className="mt-3 text-base leading-8 text-slate-300">“Build a {vague('modern')} website for my business. Make it {vague('attractive')} and finish it {vague('quickly')}.”</p>
        </div>
        <Trail on={stage === 1} />
        <div className={`${panel(1)} relative overflow-hidden`}>
          <p className="text-sm font-semibold">Analysis</p>
          {stage === 1 && <span aria-hidden className="scan absolute inset-x-4 top-11 h-px bg-linear-to-r from-transparent via-ice to-transparent" />}
          <svg viewBox="0 0 220 130" className="mt-2 w-full" role="img" aria-label="The request splits into confirmed, unclear and missing">
            {[['Confirmed', 25, '#6ee7a8'], ['Unclear', 65, '#fcd34d'], ['Missing', 105, '#7aa2ff']].map(([name, y, colour]) => (
              <g key={name as string}>
                <path d={`M22 65 C 70 65, 60 ${y}, 108 ${y}`} fill="none" stroke={colour as string} strokeWidth="1.5" className={stage === 1 ? 'flow' : ''} />
                <circle cx="112" cy={y as number} r="4" fill={colour as string} />
                <text x="124" y={(y as number) + 4} fill="#e8edf7" fontSize="13">{name}</text>
              </g>
            ))}
            <circle cx="18" cy="65" r="7" fill="#9b87f5" />
          </svg>
        </div>
        <Trail on={stage === 2} />
        <div className={panel(2)}>
          <p className="text-sm font-semibold">Structured brief</p>
          <dl key={stage === 2 ? 'on' : 'off'} className="mt-3 space-y-2 text-sm">
            {[['Confirmed', 'A website, for the client’s business', 'border-emerald-400'], ['Unclear', 'What does “modern” look like?', 'border-amber-300'], ['Missing', 'Budget, pages, content, deadline', 'border-blue-400']].map(([term, text, colour], i) => (
              <div key={term} className={`border-l-2 pl-3 ${colour} ${stage === 2 ? 'panel-in' : ''}`} style={{ '--d': `${i * 0.12}s` } as React.CSSProperties}>
                <dt className="font-semibold">{term}</dt><dd className="text-mist">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-mist">Illustrative product preview. This is sample content written for this page, not a live Gemini response.</figcaption>
    </figure>
  );
}

function Trail({ on }: { on: boolean }) {
  return (
    <svg aria-hidden width="28" height="20" className="hidden self-center lg:block">
      <path d="M0 10H28" stroke={on ? '#86e9f7' : '#273049'} strokeWidth="2" className={on ? 'flow' : ''} />
    </svg>
  );
}
