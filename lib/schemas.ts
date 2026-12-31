import { z } from 'zod';
import { MAX_REQUEST_CHARS, MIN_REQUEST_CHARS } from './limits';

export const CATEGORIES = [
  'project_type', 'objective', 'feature', 'deliverable', 'constraint', 'timeline',
  'responsibility', 'budget', 'audience', 'success_criteria', 'other',
] as const;
export const PRIORITIES = ['critical', 'important', 'optional'] as const;

const text = z.string().trim().min(1).max(600);
const quote = z.string().max(1000);

export const requestSchema = z.object({
  request: z
    .string()
    .trim()
    .min(MIN_REQUEST_CHARS, `Enter at least ${MIN_REQUEST_CHARS} characters describing the project.`)
    .max(MAX_REQUEST_CHARS, `Keep the request under ${MAX_REQUEST_CHARS} characters.`),
});

/** Shape the model must return. Anything else is rejected. */
export const modelOutputSchema = z.object({
  projectTitle: z.string().trim().max(200),
  projectOverview: z.string().trim().max(1500),
  confirmed: z.array(z.object({ requirement: text, category: z.enum(CATEGORIES), evidence: quote })).max(40),
  unclear: z.array(z.object({
    statement: text, category: z.enum(CATEGORIES), evidence: quote,
    conflictingEvidence: quote, ambiguity: text,
  })).max(30),
  missing: z.array(z.object({ item: text, importance: z.enum(PRIORITIES), reason: text })).max(25),
  deliverables: z.array(z.object({ item: text, status: z.enum(['explicit', 'suggested']), evidence: quote })).max(30),
  questions: z.array(z.object({ question: text, priority: z.enum(PRIORITIES), reason: text })).max(30),
});
export type ModelOutput = z.infer<typeof modelOutputSchema>;
