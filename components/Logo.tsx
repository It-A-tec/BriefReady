/** Three loose strokes resolving into three aligned lines. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" strokeLinecap="round" aria-hidden>
        <path d="M5 8l5 3M4 17l6-1M6 26l4-4" stroke="#9b87f5" strokeWidth="2.4" />
        <path d="M15 9h12" stroke="#86e9f7" strokeWidth="3.2" />
        <path d="M15 16h9" stroke="#4f7cff" strokeWidth="3.2" />
        <path d="M15 23h12" stroke="#f5f7ff" strokeWidth="3.2" />
      </svg>
      <span className="text-lg tracking-tight"><span className="font-light">Brief</span><span className="font-bold">Ready</span></span>
    </span>
  );
}
