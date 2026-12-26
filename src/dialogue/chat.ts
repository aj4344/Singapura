// Optional free-text chat (off by default). The game is complete with scripted dialogue; if
// VITE_CHAT_ENDPOINT is set at build time, the player may also type to a resident and the
// conversation is posted to that URL. Never put an API key here: a proxy holds it.
export interface ChatTurn {
  from: 'player' | 'resident';
  text: string;
}

export interface ChatRequest {
  resident: { id: string; name: string; title: string; bio: string };
  /** The resident's own short lines, used by the scripted fallback. */
  chatter: readonly string[];
  history: readonly ChatTurn[];
  message: string;
}

export interface ChatProvider {
  /** Whether the player may type their own words. */
  readonly freeText: boolean;
  reply(request: ChatRequest): Promise<string>;
}

export class ScriptedProvider implements ChatProvider {
  readonly freeText: boolean = false;

  reply({ chatter, history }: ChatRequest): Promise<string> {
    return Promise.resolve(chatter[history.length % chatter.length] ?? '');
  }
}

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

export function chatProvider(endpoint: string | undefined): ChatProvider {
  return endpoint ? new RemoteLLMProvider(endpoint) : new ScriptedProvider();
}
