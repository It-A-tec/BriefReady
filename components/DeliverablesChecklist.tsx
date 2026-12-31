'use client';
import { Check, ListChecks } from 'lucide-react';
import type { Deliverable } from '@/types/brief';
import { EvidenceDisplay } from './EvidenceDisplay';
import { Panel } from './RequirementCard';

export function DeliverablesChecklist({ items, ticked, onToggle, onShow }: {
  items: Deliverable[]; ticked: ReadonlySet<number>; onToggle: (i: number) => void; onShow: (q: string) => void;
}) {
  const group = (status: Deliverable['status'], heading: string) => (
    <div>
      <h4 className="text-sm font-semibold">{heading}</h4>
      <ul className="mt-2 space-y-2">
        {items.map((d, i) => d.status === status && (
          <li key={i}>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-sm hover:bg-white/5">
              <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
                <input type="checkbox" className="peer size-5 cursor-pointer appearance-none rounded-md border border-slate-500 transition-colors checked:border-ice checked:bg-ice" checked={ticked.has(i)} onChange={() => onToggle(i)} />
                <Check size={14} strokeWidth={3.5} aria-hidden className="peer-checked:pop pointer-events-none absolute text-obsidian opacity-0 peer-checked:opacity-100" />
              </span>
              <span className={`transition-colors ${ticked.has(i) ? 'text-slate-400 line-through' : ''}`}>{d.item}</span>
            </label>
            {d.evidence && <div className="ml-9"><EvidenceDisplay quote={d.evidence} tone="ok" onShow={onShow} /></div>}
          </li>
        ))}
        {!items.some((d) => d.status === status) && <li className="text-sm text-mist">None.</li>}
      </ul>
    </div>
  );
  return (
    <Panel id="deliverables" title="Deliverables checklist" note="Ticking an item marks it in your brief. It does not record client approval."
      icon={<ListChecks size={18} className="text-ice" />} count={items.length}>
      <div className="space-y-4">
        {group('explicit', 'Explicitly requested')}
        {group('suggested', 'Suggested: needs client confirmation')}
      </div>
    </Panel>
  );
}
