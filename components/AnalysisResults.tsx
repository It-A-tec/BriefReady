'use client';
import { useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleDashed, CircleHelp, Quote, TriangleAlert } from 'lucide-react';
import { buildSections } from '@/lib/brief';
import { findQuote } from '@/lib/evidence-validator';
import type { Analysis } from '@/types/brief';
import { BriefEditor } from './BriefEditor';
import { ClientQuestions } from './ClientQuestions';
import { DeliverablesChecklist } from './DeliverablesChecklist';
import { EvidenceDisplay } from './EvidenceDisplay';
import { Panel, RequirementCard } from './RequirementCard';

const NAV = [['confirmed', 'Confirmed'], ['unclear', 'Unclear'], ['missing', 'Missing'], ['original', 'Original'], ['deliverables', 'Deliverables'], ['questions', 'Questions'], ['draft', 'Draft brief']];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AnalysisResults({ analysis: a, request, ticked, edits, onToggle, onEdit }: {
  analysis: Analysis; request: string; ticked: ReadonlySet<number>; edits: Record<string, string>;
  onToggle: (i: number) => void; onEdit: (id: string, text: string | null) => void;
}) {
  const [shown, setShown] = useState('');
  const [active, setActive] = useState('confirmed');
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setShown(''); top.current?.focus(); }, [a]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-25% 0px -65% 0px' },
    );
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [a]);

  const reveal = (id: string) => {
    const el = document.getElementById(id);
    const details = el?.querySelector('details');
    if (details) details.open = true;
    el?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    setActive(id);
  };
  const show = (q: string) => { setShown(q); reveal('original'); };
  const hit = shown ? findQuote(request, shown) : null;
  const list = (count: number, items: React.ReactNode) => <ul className="space-y-3">{count ? items : <li className="text-sm text-mist">None found.</li>}</ul>;

  return (
    <div className="panel-in space-y-5">
      <div>
        <h2 ref={top} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl">{a.projectTitle}</h2>
        <p className="mt-1 max-w-3xl text-slate-300">{a.projectOverview}</p>
        <p className="mt-1 text-xs text-mist">
          Title and summary are written by AI. A quotation check confirms the words are in the request, not that the interpretation is right. Review before sending.
        </p>
      </div>

      <nav aria-label="Result sections" className="sticky top-16 z-30 -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-obsidian/90 px-4 py-2 backdrop-blur-md sm:mx-0 sm:px-0">
        {NAV.map(([id, name]) => (
          <button key={id} type="button" onClick={() => reveal(id)} aria-current={active === id ? 'true' : undefined}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm transition-colors ${active === id ? 'bg-electric/25 text-white' : 'text-mist hover:text-white'}`}>
            {name}
          </button>
        ))}
      </nav>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Panel id="confirmed" tone="ok" title="Confirmed requirements" note="Stated in the request." count={a.confirmed.length} icon={<CircleCheck size={18} />}>
          {list(a.confirmed.length, a.confirmed.map((c, i) => (
            <RequirementCard key={i} title={c.requirement} tag={c.category.replace('_', ' ')}>
              <EvidenceDisplay quote={c.evidence} tone="ok" onShow={show} />
            </RequirementCard>
          )))}
        </Panel>
        <Panel id="unclear" tone="warn" title="Unclear wording" note="Mentioned, but open to interpretation." count={a.unclear.length} icon={<CircleHelp size={18} />}>
          {list(a.unclear.length, a.unclear.map((u, i) => (
            <RequirementCard key={i} title={u.statement} tag={u.conflictingEvidence ? 'contradiction' : undefined}>
              <p className="mt-1 text-sm text-mist">{u.ambiguity}</p>
              <EvidenceDisplay quote={u.evidence} tone="warn" onShow={show} />
              {u.conflictingEvidence && <EvidenceDisplay quote={u.conflictingEvidence} tone="warn" onShow={show} />}
            </RequirementCard>
          )))}
        </Panel>
        <Panel id="missing" tone="info" title="Missing decisions" note="Not provided. Ask before assuming." count={a.missing.length} icon={<CircleDashed size={18} />}>
          {list(a.missing.length, a.missing.map((m, i) => (
            <RequirementCard key={i} title={m.item} tag={m.importance}><p className="mt-1 text-sm text-mist">{m.reason}</p></RequirementCard>
          )))}
        </Panel>
      </div>

      {a.unverified.length > 0 && (
        <section className="card border-red-400/50 p-4" aria-label="Unverified findings">
          <h3 className="flex items-center gap-2 font-semibold text-red-300"><TriangleAlert size={18} aria-hidden />Unverified findings ({a.unverified.length})</h3>
          <p className="mt-1 text-sm text-mist">The AI gave a quotation that is not in the request, so these are not treated as requirements.</p>
          <ul className="mt-2 space-y-2 text-sm">
            {a.unverified.map((u, i) => <li key={i}><span className="font-medium">{u.statement}</span> <span className="text-mist">(claimed {u.claimedAs}; quotation given: “{u.claimedQuote}”)</span></li>)}
          </ul>
        </section>
      )}

      <Panel id="original" title="Original client request" note="Select any quotation to highlight it here." icon={<Quote size={18} className="text-ice" />}>
        <p className="whitespace-pre-wrap leading-7 text-slate-300" data-testid="original">
          {hit ? <>{request.slice(0, hit.start)}<mark key={shown} className="rounded bg-ice px-0.5 text-obsidian">{request.slice(hit.start, hit.end)}</mark>{request.slice(hit.end)}</> : request}
        </p>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DeliverablesChecklist items={a.deliverables} ticked={ticked} onToggle={onToggle} onShow={show} />
        <ClientQuestions questions={a.questions} />
      </div>

      <BriefEditor title={a.projectTitle} sections={buildSections(a, ticked)} edits={edits} onEdit={onEdit} />
    </div>
  );
}
