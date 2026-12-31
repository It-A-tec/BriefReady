import { getProvider } from '@/lib/ai-provider';
import { analyze } from '@/lib/analyzer';
import { AnalysisError } from '@/lib/errors';
import { allow } from '@/lib/rate-limit';
import { requestSchema } from '@/lib/schemas';

export const runtime = 'nodejs';
export const maxDuration = 60;
const MAX_BODY_BYTES = 40_000;

const fail = (status: number, message: string) =>
  Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!allow(ip)) return fail(429, 'Too many requests. Wait a minute and try again.');

  if (!req.headers.get('content-type')?.includes('application/json')) return fail(415, 'Send the request as JSON.');
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return fail(413, 'The request is too large.');
  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return fail(413, 'The request is too large.');

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, 'The request was not valid JSON.');
  }
  const input = requestSchema.safeParse(body);
  if (!input.success) return fail(400, input.error.issues[0]?.message ?? 'Invalid request.');

  try {
    const analysis = await analyze(input.data.request, getProvider());
    return Response.json({ analysis, request: input.data.request }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof AnalysisError) return fail(error.status, error.message);
    console.error('Unexpected analysis failure', error instanceof Error ? error.name : 'unknown');
    return fail(500, 'Something went wrong. Try again.');
  }
}
