'use client';
import { useRef, useState } from 'react';
import { AnalysisResults } from '@/components/AnalysisResults';
import { Processing } from '@/components/Processing';
import { RequestInput } from '@/components/RequestInput';
import { MAX_REQUEST_CHARS, MIN_REQUEST_CHARS } from '@/lib/limits';
import type { Analysis } from '@/types/brief';

export function Workspace() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ analysis: Analysis; request: string } | null>(null);
  const [ticked, setTicked] = useState<ReadonlySet<number>>(new Set());
  const [edits, setEdits] = useState<Record<string, string>>({});
  const pending = useRef<AbortController | null>(null);

  const reset = () => { setResult(null); setTicked(new Set()); setEdits({}); };

  async function analyse() {
    if (loading) return;
    const request = value.trim();
    if (!request) return setError('Paste a project request first.');
    if (request.length < MIN_REQUEST_CHARS) return setError(`Enter at least ${MIN_REQUEST_CHARS} characters describing the project.`);
    if (request.length > MAX_REQUEST_CHARS) return setError(`Keep the request under ${MAX_REQUEST_CHARS} characters.`);
    if ((Object.keys(edits).length || ticked.size) && !window.confirm('A new analysis will replace your edited brief and ticked deliverables. Continue?')) return;

    const controller = new AbortController();
    pending.current = controller;
    setError(''); setLoading(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ request }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.analysis) throw new Error(body?.error || 'The server returned an unexpected response. Try again.');
      reset();
      setResult(body);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof TypeError ? 'Network error. Check your connection and try again.' : (e as Error).message);
    } finally {
      if (pending.current === controller) setLoading(false);
    }
  }

  function clear() {
    if (Object.keys(edits).length && !window.confirm('Clearing also discards your edited brief. Continue?')) return;
    pending.current?.abort();
    setValue(''); setError(''); setLoading(false); reset();
  }

  return (
    <div className="wrap space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Requirements workspace</h1>
        <p className="mt-1 text-mist">Paste a request, check what it really says, then edit and copy the brief.</p>
      </div>
      <RequestInput value={value} loading={loading} error={error} onChange={(v) => { setValue(v); setError(''); }} onAnalyse={analyse} onClear={clear} />
      {loading && <Processing onCancel={() => { pending.current?.abort(); setLoading(false); }} />}
      {result && value.trim() !== result.request && (
        <p role="status" className="rounded-xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          The request has changed. The results below describe the earlier text. Analyse again to update them.
        </p>
      )}
      {result && !loading && (
        <p role="status" className="sr-only">Analysis ready.</p>
      )}
      {result && (
        <div className={`transition-opacity ${loading ? 'opacity-40' : ''}`}>
          <AnalysisResults
            analysis={result.analysis} request={result.request} ticked={ticked} edits={edits}
            onToggle={(i) => setTicked((old) => { const next = new Set(old); if (!next.delete(i)) next.add(i); return next; })}
            onEdit={(id, text) => setEdits((old) => { const next = { ...old }; if (text === null) delete next[id]; else next[id] = text; return next; })}
          />
        </div>
      )}
      <p className="text-xs text-mist">No account needed. Nothing is saved: refreshing the page clears your work.</p>
    </div>
  );
}
