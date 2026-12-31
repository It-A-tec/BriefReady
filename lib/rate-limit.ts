const hits = new Map<string, number[]>();

/** Best-effort, per server instance. It slows abuse of the API key but is not a hard quota. */
export function allow(id: string, limit = 10, windowMs = 60_000, now = Date.now()): boolean {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  const ok = recent.length < limit;
  if (ok) recent.push(now);
  hits.set(id, recent);
  return ok;
}
