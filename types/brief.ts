import type { CATEGORIES, PRIORITIES } from '@/lib/schemas';

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];

export interface Confirmed { requirement: string; category: Category; evidence: string }
export interface Unclear { statement: string; category: Category; evidence: string; conflictingEvidence: string; ambiguity: string }
export interface Missing { item: string; importance: Priority; reason: string }
export interface Deliverable { item: string; status: 'explicit' | 'suggested'; evidence: string }
export interface Question { question: string; priority: Priority; reason: string }
/** A model finding whose quotation was not found in the request. Never shown as Confirmed. */
export interface Unverified { statement: string; claimedAs: 'confirmed' | 'unclear'; claimedQuote: string }

export interface Analysis {
  projectTitle: string;
  projectOverview: string;
  confirmed: Confirmed[];
  unclear: Unclear[];
  missing: Missing[];
  unverified: Unverified[];
  deliverables: Deliverable[];
  questions: Question[];
}
