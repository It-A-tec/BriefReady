import type { Analysis } from '@/types/brief';

export interface Section { id: string; title: string; text: string }

const list = (lines: string[], none: string) => (lines.length ? lines.map((l) => `- ${l}`).join('\n') : none);
const quote = (s: string) => `"${s.replace(/\s+/g, ' ')}"`;

/** Builds the brief from validated findings only. `ticked` holds checked deliverable indexes. */
export function buildSections(a: Analysis, ticked: ReadonlySet<number>): Section[] {
  const objectives = a.confirmed.filter((c) => c.category === 'objective');
  const limits = ['constraint', 'timeline', 'budget'];
  const constraints = [
    ...a.confirmed.filter((c) => limits.includes(c.category)).map((c) => `${c.requirement} (from ${quote(c.evidence)})`),
    ...a.unclear.filter((u) => limits.includes(u.category)).map((u) => `TO CLARIFY: ${u.statement}: ${u.ambiguity}`),
  ];
  const pending = [
    ...a.unclear.map((u) => `Clarify: ${u.statement}`),
    ...a.missing.filter((m) => m.importance !== 'optional').map((m) => `Provide: ${m.item}`),
    ...a.deliverables.filter((d) => d.status === 'suggested').map((d) => `Approve or reject suggested deliverable: ${d.item}`),
    ...a.unverified.map((u) => `Verify (no matching quotation): ${u.statement}`),
  ];

  return [
    { id: 'overview', title: 'Project overview', text: `${a.projectTitle}\n\n${a.projectOverview || 'No overview available.'}` },
    { id: 'objectives', title: 'Project objectives', text: list(objectives.map((c) => c.requirement), 'No objective was explicitly stated. Ask the client.') },
    { id: 'confirmed', title: 'Confirmed requirements', text: list(a.confirmed.map((c) => `${c.requirement} (from ${quote(c.evidence)})`), 'Nothing is confirmed yet.') },
    { id: 'unclear', title: 'Unclear wording', text: list(a.unclear.map((u) => `${u.statement} (${[u.evidence, u.conflictingEvidence].filter(Boolean).map(quote).join(' vs ')}): ${u.ambiguity}`), 'No ambiguous statements found.') },
    { id: 'missing', title: 'Missing decisions', text: list(a.missing.map((m) => `[${m.importance}] ${m.item}: ${m.reason}`), 'No significant gaps found.') },
    { id: 'deliverables', title: 'Deliverables checklist', text: a.deliverables.length
      ? a.deliverables.map((d, i) => `[${ticked.has(i) ? 'x' : ' '}] ${d.item} (${d.status === 'explicit' ? 'requested' : 'suggested, needs client confirmation'})`).join('\n')
      : 'No deliverables identified yet.' },
    { id: 'questions', title: 'Client questions', text: a.questions.length
      ? a.questions.map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`).join('\n')
      : 'No questions.' },
    { id: 'constraints', title: 'Constraints and timeline', text: list(constraints, 'No constraints, timeline or budget were stated.') },
    { id: 'pending', title: 'Items awaiting confirmation', text: list(pending, 'Nothing is awaiting confirmation.') },
  ];
}

export const formatBrief = (title: string, sections: Section[]) =>
  [`PROJECT BRIEF: ${title}`, ...sections.map((s, i) => `${i + 1}. ${s.title.toUpperCase()}\n${s.text}`)].join('\n\n');
