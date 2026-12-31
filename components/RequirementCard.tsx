import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export const TONES = {
  ok: 'border-t-emerald-400 text-emerald-300',
  warn: 'border-t-amber-300 text-amber-200',
  info: 'border-t-blue-400 text-blue-300',
};

/** Expandable results section. */
export function Panel({ id, icon, title, note, count, tone, children }: {
  id: string; icon: ReactNode; title: string; note: string; count?: number; tone?: keyof typeof TONES; children: ReactNode;
}) {
  return (
    <section id={id} aria-label={title} className={`card scroll-mt-32 ${tone ? `border-t-2 ${TONES[tone]}` : ''}`}>
      <details open>
        <summary className="flex items-start gap-3 rounded-2xl p-4">
          <span aria-hidden className="mt-0.5">{icon}</span>
          <span className="min-w-0 flex-1">
            <span role="heading" aria-level={3} className="block font-semibold">{title}</span>
            <span className="block text-xs text-mist">{note}</span>
          </span>
          {count !== undefined && <span className="font-semibold tabular-nums">{count}</span>}
          <ChevronDown size={18} aria-hidden className="chev text-mist" />
        </summary>
        <div className="px-4 pb-4 text-slate-100">{children}</div>
      </details>
    </section>
  );
}

export function RequirementCard({ title, tag, children }: { title: string; tag?: string; children?: ReactNode }) {
  return (
    <li className="rounded-xl border border-line bg-obsidian/60 p-3 transition-[translate,border-color] duration-200 hover:-translate-y-0.5 hover:border-slate-500">
      <p className="text-sm font-medium">{title}</p>
      {tag && <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">{tag}</span>}
      {children}
    </li>
  );
}
