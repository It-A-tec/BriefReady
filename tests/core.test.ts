import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/analyze/route';
import { geminiProvider, type AIProvider } from '@/lib/ai-provider';
import { analyze, parseModelOutput, responseSchema } from '@/lib/analyzer';
import { buildSections, formatBrief } from '@/lib/brief';
import { findQuote, validateEvidence } from '@/lib/evidence-validator';
import { allow } from '@/lib/rate-limit';
import type { ModelOutput } from '@/lib/schemas';

const SOURCE = 'Build a modern website for my business.\n  Make it   attractive and finish it quickly. We’re happy.';
const output = (over: Partial<ModelOutput> = {}): ModelOutput => ({
  projectTitle: 'Website', projectOverview: 'A business website.',
  confirmed: [{ requirement: 'A website is required', category: 'deliverable', evidence: 'website for my business' }],
  unclear: [], missing: [{ item: 'Budget', importance: 'critical', reason: 'Not stated' }],
  deliverables: [], questions: [], ...over,
});
const fixed = (...replies: (string | Error)[]) => {
  let calls = 0;
  const provider: AIProvider & { calls: () => number } = {
    calls: () => calls,
    async generateJson() {
      const reply = replies[Math.min(calls++, replies.length - 1)];
      if (reply instanceof Error) throw reply;
      return reply;
    },
  };
  return provider;
};

describe('quotation matching', () => {
  it('ignores whitespace, case and curly apostrophes', () => {
    expect(findQuote(SOURCE, 'make it attractive')).not.toBeNull();
    expect(findQuote(SOURCE, "We're happy")).not.toBeNull();
  });
  it('accepts quote marks wrapped around the quotation', () => expect(findQuote(SOURCE, '"modern website"')).not.toBeNull());
  it.each(['mobile app', 'busines', 'odern', '', '...', 'modern...website'])('rejects %j', (q) => expect(findQuote(SOURCE, q)).toBeNull());
  it('treats regex characters literally', () => expect(findQuote('Budget is $500 (max).', '$500 (max)')).not.toBeNull());
  it('handles non-Latin text', () => expect(findQuote('मुझे एक वेबसाइट चाहिए', 'वेबसाइट चाहिए')).not.toBeNull());
});

describe('evidence validation', () => {
  it('never shows an unsupported finding as confirmed', () => {
    const result = validateEvidence(SOURCE, output({ confirmed: [{ requirement: 'Online payments', category: 'feature', evidence: 'accept payments' }] }));
    expect(result.confirmed).toEqual([]);
    expect(result.unverified[0]).toMatchObject({ statement: 'Online payments', claimedAs: 'confirmed' });
  });
  it('returns the wording from the request, not from the model', () => {
    const result = validateEvidence(SOURCE, output({ confirmed: [{ requirement: 'x', category: 'other', evidence: 'MAKE IT ATTRACTIVE' }] }));
    expect(result.confirmed[0].evidence).toBe('Make it   attractive');
  });
  it('downgrades an explicit deliverable without a real quotation', () => {
    const result = validateEvidence(SOURCE, output({ deliverables: [
      { item: 'Website', status: 'explicit', evidence: 'modern website' },
      { item: 'Logo', status: 'explicit', evidence: 'design a logo' },
    ] }));
    expect(result.deliverables.map((d) => d.status)).toEqual(['explicit', 'suggested']);
  });
  it('removes duplicate questions and sorts by priority', () => {
    const q = (question: string, priority: 'critical' | 'optional') => ({ question, priority, reason: 'r' });
    const result = validateEvidence(SOURCE, output({ questions: [q('Colours?', 'optional'), q('Budget?', 'critical'), q('budget', 'optional')] }));
    expect(result.questions.map((x) => x.question)).toEqual(['Budget?', 'Colours?']);
  });
});

describe('model output handling', () => {
  it('rejects invalid JSON and wrong shapes', () => {
    expect(() => parseModelOutput('not json')).toThrow();
    expect(() => parseModelOutput('{"confirmed":[]}')).toThrow();
  });
  it('sends a JSON schema without length keywords', () => {
    const schema = JSON.stringify(responseSchema());
    expect(schema).toContain('"confirmed"');
    expect(schema).not.toMatch(/maxLength|maxItems|\$schema/);
  });
  it('retries invalid output once', async () => {
    const provider = fixed('oops', JSON.stringify(output()));
    await expect(analyze(SOURCE, provider)).resolves.toMatchObject({ projectTitle: 'Website' });
    expect(provider.calls()).toBe(2);
  });
  it('gives up after two bad replies', async () => {
    const provider = fixed('oops');
    await expect(analyze(SOURCE, provider)).rejects.toMatchObject({ code: 'invalid_output' });
    expect(provider.calls()).toBe(2);
  });
  it('reports an empty result', async () => {
    await expect(analyze(SOURCE, fixed(JSON.stringify(output({ confirmed: [], missing: [] }))))).rejects.toMatchObject({ code: 'empty' });
  });
});

describe('provider errors', () => {
  afterEach(() => vi.unstubAllGlobals());
  const run = (impl: () => Promise<Response>) => {
    vi.stubGlobal('fetch', vi.fn(impl));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    return geminiProvider('secret-key', 'm', 'http://x').generateJson({ system: '', prompt: '', schema: {}, signal: new AbortController().signal });
  };
  it.each([[429, 'rate_limit'], [401, 'config'], [500, 'provider']])('maps HTTP %i to %s', async (status, code) => {
    await expect(run(async () => new Response('secret detail', { status }))).rejects.toMatchObject({ code });
  });
  it('maps a network failure', async () => {
    await expect(run(async () => { throw new TypeError('down'); })).rejects.toMatchObject({ code: 'network' });
  });
  it('maps blocked and unexpected responses', async () => {
    await expect(run(async () => Response.json({ promptFeedback: { blockReason: 'SAFETY' } }))).rejects.toMatchObject({ code: 'blocked' });
    await expect(run(async () => Response.json({ hello: 1 }))).rejects.toMatchObject({ code: 'invalid_output' });
  });
});

describe('API route', () => {
  let ip = 0;
  const post = (body: string, headers: Record<string, string> = {}) => POST(new Request('http://x/api/analyze', {
    method: 'POST', body, headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip}`, ...headers },
  }));
  afterEach(() => vi.unstubAllEnvs());

  it.each([['{"request":""}', 400], ['{"request":"   "}', 400], ['nope', 400], [JSON.stringify({ request: 'a'.repeat(5001) }), 400], ['x'.repeat(50_000), 413]])(
    'rejects bad input (%#)', async (body, status) => expect((await post(body)).status).toBe(status));
  it('explains a missing key without leaking details', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const response = await post(JSON.stringify({ request: 'Build me a website please' }));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('GEMINI');
  });
  it('limits repeated requests', () => {
    const results = Array.from({ length: 12 }, () => allow('same', 10, 1000, 5));
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(allow('same', 10, 1000, 2000)).toBe(true);
  });
});

describe('brief', () => {
  it('has nine sections, marks ticks and works with nothing confirmed', () => {
    const a = validateEvidence(SOURCE, output({ confirmed: [], deliverables: [{ item: 'Sitemap', status: 'suggested', evidence: '' }] }));
    const sections = buildSections(a, new Set([0]));
    expect(sections).toHaveLength(9);
    const text = formatBrief(a.projectTitle, sections);
    expect(text).toContain('[x] Sitemap (suggested, needs client confirmation)');
    expect(text).toContain('Nothing is confirmed yet.');
  });
});
