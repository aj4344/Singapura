// The game's non-Phaser state holder: content now; sim, progress and save hook in later.
import type { ContentBundle } from '../shared/types';

export interface Runtime {
  content: ContentBundle | null;
}

export const runtime: Runtime = {
  content: null,
};
