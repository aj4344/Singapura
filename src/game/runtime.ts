// The game's non-Phaser state holder: content and the current session.
import type { ContentBundle } from '../shared/types';
import type { Session } from './session';

export interface Runtime {
  content: ContentBundle | null;
  session: Session | null;
}

export const runtime: Runtime = {
  content: null,
  session: null,
};
