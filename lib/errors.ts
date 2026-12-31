export type ErrorCode =
  | 'config' | 'rate_limit' | 'timeout' | 'network' | 'provider' | 'blocked' | 'invalid_output' | 'empty';

const MESSAGES: Record<ErrorCode, { status: number; message: string }> = {
  config: { status: 503, message: 'The AI service is not configured correctly. The site owner needs to check the server settings.' },
  rate_limit: { status: 429, message: 'The AI service is busy or its usage limit is reached. Wait a minute and try again.' },
  timeout: { status: 504, message: 'The analysis took too long. Try again, or shorten the request.' },
  network: { status: 502, message: 'The server could not reach the AI service. Try again.' },
  provider: { status: 502, message: 'The AI service returned an error. Try again shortly.' },
  blocked: { status: 422, message: 'The AI service declined to analyse this text. Rephrase it and try again.' },
  invalid_output: { status: 502, message: 'The AI returned a response in an unexpected format. Try again.' },
  empty: { status: 422, message: 'No project information could be identified. Describe what you want built.' },
};

export class AnalysisError extends Error {
  readonly status: number;
  constructor(readonly code: ErrorCode) {
    super(MESSAGES[code].message);
    this.status = MESSAGES[code].status;
  }
}
