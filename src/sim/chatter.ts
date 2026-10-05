// Ambient chatter (PRD §4): two idle residents standing near each other sometimes exchange a
// line each. The sim picks who and which line index; the game shows the text as speech bubbles.
import type { SimContext } from './context';
import { ticksFor } from './clock';
import type { Action, ResidentState } from './residents/resident';

const CHAT_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'stand',
  'sit',
  'chess',
  'read',
  'phone',
  'chat',
  'sightsee',
  'eat',
  'wait',
  'sell',
  'guard',
  'work',
  'queue',
]);

/** Tiles between two residents for them to count as "near". */
export const CHATTER_RANGE = 3;
/** Minutes before the same resident chats again. */
export const CHATTER_COOLDOWN_MINUTES = 45;
/** Chance per eligible pair per minute (the default the psychology hook receives). */
export const CHATTER_CHANCE = 0.15;

function available(ctx: SimContext, r: ResidentState): boolean {
  return (
    r.district !== null &&
    !r.hidden &&
    !r.move &&
    !r.talking &&
    CHAT_ACTIONS.has(r.action) &&
    (ctx.world.chatterCounts[r.id] ?? 0) > 0 &&
    ctx.state.tick - r.lastChatTick >= ticksFor(CHATTER_COOLDOWN_MINUTES)
  );
}

/** Run once per game minute. */
export function updateChatter(ctx: SimContext): void {
  const { state, world, rng } = ctx;
  const byDistrict = new Map<string, ResidentState[]>();
  for (const id of world.residentIds) {
    const r = state.residents[id]!;
    if (!available(ctx, r)) continue;
    const list = byDistrict.get(r.district!) ?? [];
    list.push(r);
    byDistrict.set(r.district!, list);
  }
  for (const district of [...byDistrict.keys()].sort()) {
    const list = byDistrict.get(district)!;
    const used = new Set<string>();
    for (let i = 0; i < list.length; i++) {
      const a = list[i]!;
      if (used.has(a.id)) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]!;
        if (used.has(b.id) || Math.hypot(a.x - b.x, a.y - b.y) > CHATTER_RANGE) continue;
        const defaultChoice = rng.chance(CHATTER_CHANCE);
        if (!ctx.decide(a.id, { kind: 'startChatter', partner: b.id, defaultChoice })) continue;
        const lineA = rng.int(0, world.chatterCounts[a.id]! - 1);
        const lineB = rng.int(0, world.chatterCounts[b.id]! - 1);
        a.lastChatTick = b.lastChatTick = state.tick;
        used.add(a.id);
        used.add(b.id);
        ctx.emit({ type: 'chatter', district, a: a.id, b: b.id, lineA, lineB });
        break;
      }
    }
  }
}
