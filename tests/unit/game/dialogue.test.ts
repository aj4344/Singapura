import { describe, expect, it } from 'vitest';
import { Conversation, type TalkContext } from '../../../src/dialogue/runner';
import type { Dialogue } from '../../../src/shared/types';

const dialogue: Dialogue = {
  id: 'a',
  start: [
    { node: 'intro', if: { met: false } },
    { node: 'rainy', if: { weather: ['rain'] } },
    { node: 'again' },
  ],
  nodes: {
    intro: {
      lines: ['Hello.', { text: 'Early!', if: { time: ['morning'] } }],
      choices: [
        { text: 'Teach me', next: 'teach' },
        { text: 'Secret', next: 'secret', if: { hasCards: ['c1'] } },
        { text: 'Bye', next: 'end' },
      ],
    },
    teach: { lines: ['A fact.'], unlock: 'c1', next: 'after' },
    after: { lines: ['Done.'] },
    secret: { lines: ['Psst.'] },
    rainy: { lines: ['Wet.'] },
    again: { lines: ['Again.'] },
  },
  chatter: ['x', 'y'],
};

const ctx = (over: Partial<TalkContext> = {}): TalkContext => ({
  time: 'morning',
  weather: 'clear',
  district: 'teck_lim',
  weekend: false,
  cards: new Set<string>(),
  met: false,
  ...over,
});

describe('Conversation', () => {
  it('opens on the first start node whose condition passes', () => {
    expect(new Conversation(dialogue, ctx()).lines).toEqual(['Hello.', 'Early!']);
    expect(new Conversation(dialogue, ctx({ met: true, weather: 'rain' })).lines).toEqual(['Wet.']);
    expect(new Conversation(dialogue, ctx({ met: true })).lines).toEqual(['Again.']);
  });

  it('drops conditional lines and choices that do not apply', () => {
    const c = new Conversation(dialogue, ctx({ time: 'evening' }));
    expect(c.lines).toEqual(['Hello.']);
    expect(c.choices).toEqual(['Teach me', 'Bye']);
  });

  it('follows a choice and reports the card it unlocks', () => {
    const cards = new Set<string>();
    const c = new Conversation(dialogue, ctx({ cards }));
    expect(c.unlock).toBeNull();
    c.choose(0);
    expect(c.lines).toEqual(['A fact.']);
    expect(c.unlock).toBe('c1');
    c.advance();
    expect(c.lines).toEqual(['Done.']);
    c.advance();
    expect(c.done).toBe(true);
  });

  it('ends on an "end" choice, and ignores advance while a choice is pending', () => {
    const c = new Conversation(dialogue, ctx());
    c.advance();
    expect(c.lines[0]).toBe('Hello.');
    c.choose(1);
    expect(c.done).toBe(true);
  });
});
