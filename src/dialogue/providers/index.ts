// Optional free-text chat (off by default). The game is complete with scripted dialogue; if
// VITE_CHAT_ENDPOINT is set at build time, the player may also type to a resident and the
// conversation is posted to that URL.
import { RemoteLLMProvider } from './remote-llm';
import { ScriptedProvider } from './scripted';
import type { ChatProvider } from './types';

export { RemoteLLMProvider, ScriptedProvider };
export type { ChatProvider, ChatRequest, ChatTurn } from './types';

export function chatProvider(endpoint: string | undefined): ChatProvider {
  return endpoint ? new RemoteLLMProvider(endpoint) : new ScriptedProvider();
}
