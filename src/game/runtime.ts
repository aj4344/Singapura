// The game's non-Phaser state holder: content, and the current play-through.
import type { ContentBundle } from '../shared/types';
import type { GameSession } from './session';

export interface Runtime {
  content: ContentBundle | null;
  session: GameSession | null;
}

export const runtime: Runtime = {
  content: null,
  session: null,
};

/** The running session. Only scenes started after the title screen may call this. */
export function session(): GameSession {
  if (!runtime.session) throw new Error('no game session yet');
  return runtime.session;
}
