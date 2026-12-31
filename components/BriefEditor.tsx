'use client';
import { FileText, RotateCcw } from 'lucide-react';
import { formatBrief, type Section } from '@/lib/brief';
import { CopyButton } from './CopyButton';

export function BriefEditor({ title, sections, edits, onEdit }: {
  title: string; sections: Section[]; edits: Record<string, string>; onEdit: (id: string, text: string | null) => void;
}) {
  const current = sections.map((s) => ({ ...s, text: edits[s.id] ?? s.text }));
  const count = Object.keys(edits).length;
  return (
    <section id="draft" className="card scroll-mt-32 p-4 sm:p-8" aria-label="Draft project brief">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-xl font-semibold"><FileText size={20} className="text-ice" aria-hidden />Draft project brief</h3>
          <p className="text-sm text-mist" aria-live="polite">
            {count ? `${count} section${count > 1 ? 's' : ''} edited. Copying uses your edits.` : 'Click into any section to edit it.'}
          </p>
        </div>
        <CopyButton primary label="Copy entire brief" text={() => formatBrief(title, current)} />
      </div>
      <div className="mt-6 space-y-6 border-t border-line pt-6">
        {current.map((s, i) => {
          const edited = s.id in edits;
          return (
            <div key={s.id}>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={`brief-${s.id}`} className="font-semibold">{i + 1}. {s.title}</label>
                {edited && <span className="rounded bg-ice/15 px-2 py-0.5 text-xs font-medium text-ice">Edited</span>}
                <span className="ml-auto flex gap-2">
                  {edited && (
                    <button type="button" className="btn btn-quiet" onClick={() => onEdit(s.id, null)}>
                      <RotateCcw size={14} aria-hidden /> Reset
                    </button>
                  )}
                  <CopyButton label="Copy" text={() => `${s.title}\n${s.text}`} />
                </span>
              </div>
              {edited && s.id === 'deliverables' && <p className="mt-1 text-xs text-amber-200">Checklist ticks no longer update this section. Reset to sync it.</p>}
              <textarea
                id={`brief-${s.id}`} value={s.text}
                rows={Math.min(14, Math.max(3, s.text.split('\n').reduce((n, l) => n + Math.ceil((l.length || 1) / 90), 0)))}
                onChange={(e) => onEdit(s.id, e.target.value === sections[i].text ? null : e.target.value)}
                className="field mt-2 [field-sizing:content]"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
