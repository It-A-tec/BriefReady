import { AnalysisError } from './errors';

/** To change AI vendor, implement this interface and return it from getProvider(). */
export interface AIProvider {
  generateJson(input: {
    system: string;
    prompt: string;
    schema: object;
    signal: AbortSignal;
  }): Promise<string>;
}

export function geminiProvider(
  apiKey: string,
  model: string,
  baseUrl: string
): AIProvider {
  const modelId = model.replace(/^models\//, '');
  const apiBase = baseUrl.replace(/\/+$/, '');

  return {
    async generateJson({ system, prompt, schema, signal }) {
      let response: Response;

      try {
        response = await fetch(
          `${apiBase}/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
          {
            method: 'POST',
            signal,
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: system }],
              },
              contents: [
                {
                  role: 'user',
                  parts: [{ text: prompt }],
                },
              ],
              generationConfig: {
                responseMimeType: 'application/json',
                responseJsonSchema: schema,
                temperature: 0.1,
              },
            }),
          }
        );
      } catch {
        throw new AnalysisError(
          signal.aborted ? 'timeout' : 'network'
        );
      }

      if (!response.ok) {
        const detail = process.env.NODE_ENV === 'development' ? await response.text().catch(() => '') : '';
        console.error(`AI provider responded with HTTP ${response.status}`, detail);

        if (response.status === 429) {
          throw new AnalysisError('rate_limit');
        }

        if ([400, 401, 403, 404].includes(response.status)) {
          throw new AnalysisError('config');
        }

        throw new AnalysisError('provider');
      }

      let body: {
        candidates?: Array<{
          finishReason?: string;
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
        promptFeedback?: { blockReason?: string };
      };

      try {
        body = await response.json();
      } catch {
        throw new AnalysisError('invalid_output');
      }

      const candidate = body?.candidates?.[0];

      if (
        body?.promptFeedback?.blockReason ||
        (candidate?.finishReason != null &&
          ['SAFETY', 'PROHIBITED_CONTENT'].includes(candidate.finishReason))
      ) {
        throw new AnalysisError('blocked');
      }

      const text = (candidate?.content?.parts ?? [])
        .filter(
          (part) =>
            !part?.thought &&
            typeof part?.text === 'string'
        )
        .map((part) => part.text ?? '')
        .join('');

      if (!text) {
        throw new AnalysisError('invalid_output');
      }

      return text;
    },
  };
}

export function getProvider(): AIProvider {
  const key = process.env.GEMINI_API_KEY?.trim();

  if (!key) {
    throw new AnalysisError('config');
  }

  return geminiProvider(
    key,
    process.env.GEMINI_MODEL?.trim() || 'gemini-3.6-flash',
    process.env.GEMINI_BASE_URL?.trim() ||
      'https://generativelanguage.googleapis.com'
  );
}