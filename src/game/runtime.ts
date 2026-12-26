// The things scenes share: loaded content, the running session and the services around them.
import type { ContentBundle } from '../shared/types';
import { chatProvider, type ChatProvider } from '../dialogue/providers';
import { sound } from '../audio/sfx';
import type { Session } from './session';

export const runtime: {
  content: ContentBundle | null;
  session: Session | null;
  chat: ChatProvider;
  sound: typeof sound;
} = {
  content: null,
  session: null,
  chat: chatProvider(import.meta.env.VITE_CHAT_ENDPOINT as string | undefined),
  sound,
};
