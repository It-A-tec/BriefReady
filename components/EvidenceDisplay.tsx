'use client';
export function EvidenceDisplay({ quote, tone, onShow }: { quote: string; tone: 'ok' | 'warn'; onShow: (q: string) => void }) {
  return (
    <button type="button" onClick={() => onShow(quote)} title="Show in the original request"
      className={`mt-2 block w-full cursor-pointer rounded-r-lg border-l-2 px-3 py-1.5 text-left text-sm text-slate-200 italic transition-colors ${tone === 'ok' ? 'border-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20' : 'border-amber-300 bg-amber-300/10 hover:bg-amber-300/20'}`}>
      “{quote}”
    </button>
  );
}
