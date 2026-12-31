import type { ModelOutput } from './schemas';
import type { Analysis, Priority } from '@/types/brief';

// Every replacement is one character for one character, so positions stay aligned.
const fold = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORD = '[\\p{L}\\p{N}]';

/**
 * Returns where `quotation` occurs in `source`, or null. Differences in whitespace,
 * letter case and curly/straight quote marks are ignored. The match may not start
 * or end inside a word ("app" does not match "happy").
 */
export function findQuote(source: string, quotation: string): { start: number; end: number } | null {
  const needle = fold(quotation).trim().replace(/^["'\s]+|["'\s]+$/g, '');
  if (!new RegExp(WORD, 'u').test(needle)) return null;
  const words = needle.split(/\s+/).map(escapeRegExp).join('\\s+');
  const head = new RegExp(`^${WORD}`, 'u').test(needle) ? `(?<!${WORD})` : '';
  const tail = new RegExp(`${WORD}$`, 'u').test(needle) ? `(?!${WORD})` : '';
  const match = new RegExp(head + words + tail, 'iu').exec(fold(source));
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

/** The text as it is actually written in the request, or '' if not found. */
function verified(source: string, quotation: string): string {
  const hit = findQuote(source, quotation);
  return hit ? source.slice(hit.start, hit.end) : '';
}

const RANK: Record<Priority, number> = { critical: 0, important: 1, optional: 2 };
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function unique<T>(items: T[], by: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((i) => !seen.has(key(by(i))) && !!seen.add(key(by(i))));
}

export function validateEvidence(source: string, output: ModelOutput): Analysis {
  const analysis: Analysis = {
    projectTitle: output.projectTitle || 'Untitled project',
    projectOverview: output.projectOverview,
    confirmed: [], unclear: [], unverified: [],
    missing: unique(output.missing, (m) => m.item).sort((a, b) => RANK[a.importance] - RANK[b.importance]),
    questions: unique(output.questions, (q) => q.question).sort((a, b) => RANK[a.priority] - RANK[b.priority]),
    deliverables: [],
  };

  for (const item of unique(output.confirmed, (c) => c.requirement)) {
    const evidence = verified(source, item.evidence);
    if (evidence) analysis.confirmed.push({ ...item, evidence });
    else analysis.unverified.push({ statement: item.requirement, claimedAs: 'confirmed', claimedQuote: item.evidence });
  }
  for (const item of unique(output.unclear, (u) => u.statement)) {
    const evidence = verified(source, item.evidence);
    if (evidence) analysis.unclear.push({ ...item, evidence, conflictingEvidence: verified(source, item.conflictingEvidence) });
    else analysis.unverified.push({ statement: item.statement, claimedAs: 'unclear', claimedQuote: item.evidence });
  }
  analysis.deliverables = unique(output.deliverables, (d) => d.item).map((d) => {
    const evidence = d.status === 'explicit' ? verified(source, d.evidence) : '';
    return { item: d.item, status: evidence ? 'explicit' : 'suggested', evidence };
  });
  return analysis;
}
