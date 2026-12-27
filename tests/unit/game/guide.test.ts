// Finding the people who can still teach a card.
import { describe, expect, it } from 'vitest';
import { Conversation, teachable, type TalkContext } from '../../../src/dialogue/runner';
import { cardsLeft, findLead, type LeadOptions } from '../../../src/game/guide';
import { parseContent } from '../../../src/shared/content';
import type { Dialogue } from '../../../src/shared/types';
import { loadRawContent } from '../../../tools/lib/load-content';

const content = parseContent(loadRawContent()).bundle!;

const talk = (over: Partial<TalkContext> = {}): TalkContext => ({
  time: 'morning',
  weather: 'clear',
  district: 'teck_lim',
  weekend: false,
  cards: new Set(),
  met: false,
  ...over,
});

const TOY: Dialogue = {
  id: 'toy',
  start: [{ node: 'rainy', if: { weather: ['rain'] } }, { node: 'hello' }],
  nodes: {
    hello: {
      lines: ['Hello.'],
      choices: [
        { text: 'Teach me', next: 'lesson' },
        { text: 'Bye', next: 'end' },
      ],
    },
    lesson: { lines: ['So.'], unlock: 'chope', next: 'end' },
    rainy: { lines: ['Wet, ah.'] },
  },
  chatter: ['Hi.'],
};

describe('teachable', () => {
  it('finds a card behind a choice', () => {
    expect(teachable(TOY, talk())).toEqual(['chope']);
  });

  it('drops a card already held', () => {
    expect(teachable(TOY, talk({ cards: new Set(['chope']) }))).toEqual([]);
  });

  it('follows the opening that applies right now', () => {
    expect(teachable(TOY, talk({ weather: 'rain' }))).toEqual([]);
  });

  it('agrees with what a conversation really unlocks', () => {
    const c = new Conversation(TOY, talk());
    c.choose(0);
    expect(c.unlock).toBe('chope');
  });
});

describe('findLead', () => {
  const card = content.cards.find((c) => c.id === 'chope')!;
  const teachers = content.residents.filter((r) =>
    teachable(content.dialogues[r.dialogueId]!, talk()).includes(card.id),
  );

  const options = (where: LeadOptions['where'], over: Partial<LeadOptions> = {}): LeadOptions => ({
    content,
    cards: new Set(),
    met: new Set(),
    playerDistrict: 'teck_lim',
    now: { time: 'morning', weather: 'clear', weekend: false },
    where,
    ...over,
  });

  it('has someone to teach the first card', () => {
    expect(teachers.length).toBeGreaterThan(0);
  });

  it('prefers a teacher in the same district', () => {
    const near = teachers[teachers.length - 1]!.id;
    const lead = findLead(
      card,
      options((id) => ({ district: id === near ? 'teck_lim' : 'bugis_elsewhere', hidden: false })),
    );
    expect(lead).toEqual({ resident: near, district: 'teck_lim', state: 'here' });
  });

  it('then names a teacher in another district', () => {
    const far = teachers[0]!.id;
    const lead = findLead(
      card,
      options((id) => ({ district: 'orchard', hidden: id !== far })),
    );
    expect(lead).toEqual({ resident: far, district: 'orchard', state: 'elsewhere' });
  });

  it('says a teacher at home or on the train is away', () => {
    const lead = findLead(
      card,
      options(() => ({ district: null, hidden: true })),
    );
    expect(lead.state).toBe('away');
    expect(lead.district).toBeNull();
  });

  it('says to try later when nobody can teach it now', () => {
    const lead = findLead(
      card,
      options(() => ({ district: 'teck_lim', hidden: false }), {
        content: { ...content, residents: [] },
      }),
    );
    expect(lead).toEqual({ resident: card.taughtBy, district: null, state: 'later' });
  });

  it('can point to someone for every card at some time of day', () => {
    for (const c of content.cards) {
      const times = ['morning', 'afternoon', 'evening', 'night'] as const;
      const found = times.some((time) =>
        (['clear', 'rain'] as const).some((weather) =>
          [false, true].some(
            (weekend) =>
              findLead(
                c,
                options(() => ({ district: 'teck_lim', hidden: false }), {
                  now: { time, weather, weekend },
                }),
              ).state !== 'later',
          ),
        ),
      );
      expect(found, c.id).toBe(true);
    }
  });
});

describe('cardsLeft', () => {
  it('counts the cards still to find in each district, leaving out finished ones', () => {
    expect(cardsLeft(content.cards, new Set())).toMatchObject({ teck_lim: 8, orchard: 3 });
    const teckLim = content.cards.filter((c) => c.district === 'teck_lim').map((c) => c.id);
    expect(cardsLeft(content.cards, new Set(teckLim))).not.toHaveProperty('teck_lim');
    expect(cardsLeft(content.cards, new Set(teckLim.slice(1)))).toMatchObject({ teck_lim: 1 });
  });
});
