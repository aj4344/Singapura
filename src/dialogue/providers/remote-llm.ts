// Posts the conversation to a URL you control. Never put an API key here: a proxy holds it.
import { ScriptedProvider } from './scripted';
import type { ChatProvider, ChatRequest } from './types';

const TIMEOUT_MS = 8000;
const MAX_REPLY = 400;

export class RemoteLLMProvider implements ChatProvider {
  readonly freeText = true;
  private readonly fallback = new ScriptedProvider();

  constructor(
    private readonly endpoint: string,
    private readonly fetcher: typeof fetch = (...args) => fetch(...args),
  ) {}

  async reply(request: ChatRequest): Promise<string> {
    const { resident, history, message } = request;
    try {
      const res = await this.fetcher(this.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ resident, history, message }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        const body = (await res.json()) as { reply?: unknown };
        if (typeof body.reply === 'string' && body.reply.trim())
          return body.reply.trim().slice(0, MAX_REPLY);
      }
    } catch {
      // offline, timed out or not JSON: the scripted line below
    }
    return this.fallback.reply(request);
  }
}
