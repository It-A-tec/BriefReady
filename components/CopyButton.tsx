'use client';
import { useState } from 'react';
import { Check, Copy, TriangleAlert } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

export function CopyButton({ text, label, primary }: { text: () => string; label: string; primary?: boolean }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const Icon = state === 'done' ? Check : state === 'failed' ? TriangleAlert : Copy;
  return (
    <button
      type="button"
      className={`btn ${primary ? 'btn-primary' : 'btn-quiet'} ${state === 'done' && !primary ? 'border-emerald-400! text-emerald-300!' : ''}`}
      onClick={async () => {
        setState((await copyText(text())) ? 'done' : 'failed');
        setTimeout(() => setState('idle'), 2500);
      }}
    >
      <Icon key={state} size={16} aria-hidden className={state === 'idle' ? '' : 'pop'} />
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed. Select the text instead.' : label}</span>
    </button>
  );
}
