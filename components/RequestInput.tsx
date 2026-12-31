'use client';
import { LoaderCircle, ScanSearch, ShieldAlert, X } from 'lucide-react';
import { MAX_REQUEST_CHARS, MIN_REQUEST_CHARS } from '@/lib/limits';
import { SAMPLES } from '@/lib/samples';
import { magnetic } from './useEffects';

interface Props {
  value: string; loading: boolean; error: string;
  onChange: (value: string) => void; onAnalyse: () => void; onClear: () => void;
}

export function RequestInput({ value, loading, error, onChange, onAnalyse, onClear }: Props) {
  const over = value.length > MAX_REQUEST_CHARS;
  return (
    <form className="card p-4 sm:p-6 focus-within:border-slate-500" noValidate onSubmit={(e) => { e.preventDefault(); onAnalyse(); }}>
      <label htmlFor="request" className="block text-lg font-semibold">Project request</label>
      <p id="request-help" className="mt-1 text-sm text-mist">
        Paste the message exactly as the client sent it, at least {MIN_REQUEST_CHARS} characters.
      </p>
      <textarea
        id="request" rows={7} value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onAnalyse(); } }}
        aria-describedby="request-help privacy" aria-invalid={!!error || over}
        placeholder="e.g. We need a website for our bakery. It should look nice and be ready soon."
        className="field mt-3 min-h-40"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-mist">Try a sample:</span>
          {SAMPLES.map((s) => (
            <button key={s.label} type="button" className="chip" onClick={() => onChange(s.text)}>{s.label}</button>
          ))}
        </div>
        <span className={`text-sm tabular-nums ${over ? 'font-semibold text-red-300' : 'text-mist'}`}>
          {value.length} / {MAX_REQUEST_CHARS}
        </span>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary min-h-12! px-7!" disabled={loading} {...magnetic}>
          {loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <ScanSearch size={18} aria-hidden />}
          {loading ? 'Analysing…' : 'Analyse Request'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onClear} disabled={!value && !loading}>
          <X size={16} aria-hidden /> Clear
        </button>
      </div>
      <p id="privacy" className="mt-4 flex gap-2 border-t border-line pt-3 text-xs text-mist">
        <ShieldAlert size={16} className="shrink-0" aria-hidden />
        Your text is sent to an external AI provider (Google Gemini) for processing. BriefReady does not store it. Do not paste passwords, personal data or confidential client information.
      </p>
    </form>
  );
}
