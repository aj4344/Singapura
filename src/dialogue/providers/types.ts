// What any chat provider takes and gives back.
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
