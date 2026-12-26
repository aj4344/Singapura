// Who can teach a card, and where they are now, so the Culture Book and the markers over
// residents can point the player somewhere. Pure: the scenes pass in what the sim says.
import { teachable, type TalkContext } from '../dialogue/runner';
import type { Card, ContentBundle } from '../shared/types';

export interface Lead {
  resident: string;
  /** Where they are, when that is worth saying. */
  district: string | null;
  /** 'away': at home or riding. 'later': nobody's conversation offers it right now. */
  state: 'here' | 'elsewhere' | 'away' | 'later';
}

export interface LeadOptions {
  content: ContentBundle;
  cards: ReadonlySet<string>;
  met: ReadonlySet<string>;
  playerDistrict: string;
  now: Pick<TalkContext, 'time' | 'weather' | 'weekend'>;
  where: (id: string) => { district: string | null; hidden: boolean };
}

export function findLead(card: Card, opts: LeadOptions): Lead {
  const { content, cards, met, now, where, playerDistrict } = opts;
  const teachers = content.residents
    .map((r) => ({ r, at: where(r.id) }))
    .filter(({ r, at }) =>
      teachable(content.dialogues[r.dialogueId]!, {
        ...now,
        district: at.district ?? r.homeDistrict,
        cards,
        met: met.has(r.id),
      }).includes(card.id),
    )
    // The card's own teacher first among equals.
    .sort((a, b) => Number(b.r.id === card.taughtBy) - Number(a.r.id === card.taughtBy));

  const out = teachers.filter(({ at }) => !at.hidden && at.district !== null);
  const near = out.find(({ at }) => at.district === playerDistrict);
  const pick = near ?? out[0];
  if (pick)
    return {
      resident: pick.r.id,
      district: pick.at.district,
      state: near ? 'here' : 'elsewhere',
    };
  if (teachers[0]) return { resident: teachers[0].r.id, district: null, state: 'away' };
  return { resident: card.taughtBy, district: null, state: 'later' };
}

/** How many cards are still to be found in each district that has any left. */
export function cardsLeft(
  cards: readonly Card[],
  held: ReadonlySet<string>,
): Record<string, number> {
  const left: Record<string, number> = {};
  for (const c of cards) if (!held.has(c.id)) left[c.district] = (left[c.district] ?? 0) + 1;
  return left;
}
