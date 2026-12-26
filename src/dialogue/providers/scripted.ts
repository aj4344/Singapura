// The default: the resident answers with their own scripted lines. No network.
import type { ChatProvider, ChatRequest } from './types';

export class ScriptedProvider implements ChatProvider {
  readonly freeText: boolean = false;

  reply({ chatter, history }: ChatRequest): Promise<string> {
    return Promise.resolve(chatter[history.length % chatter.length] ?? '');
  }
}
