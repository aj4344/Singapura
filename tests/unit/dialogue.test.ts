import { describe, expect, it } from 'vitest';
import { passes, type DialogueContext } from '../../src/dialogue/conditions';
import { DialogueRunner } from '../../src/dialogue/runner';
import { parseContent } from '../../src/shared/content';
import { TIMES_OF_DAY, WEATHER_KINDS } from '../../src/shared/ids';
import type { Dialogue } from '../../src/shared/types';
import { paginate } from '../../src/ui/paginate';
import { measureLine } from '../../src/art/font';
import { loadRawContent } from '../../tools/lib/load-content';

const ctx = (over: Partial<DialogueContext> = {}): DialogueContext => ({
  time: 'morning',
  weather: 'clear',
  district: 'teck_lim',
  weekend: false,
  cards: new Set(),
  met: false,
  ...over,
});

const SAMPLE: Dialogue = {
  id: 'x',
  start: [{ node: 'intro', if: { met: false } }, { node: 'again' }],
  nodes: {
    intro: {
      lines: ['one', { text: 'rainy', if: { weather: ['rain'] } }, 'two'],
      choices: [
        { text: 'teach', next: 'teach' },
        { text: 'secret', next: 'again', if: { hasCards: ['chope'] } },
        { text: 'bye', next: 'end' },
      ],
    },
    teach: { lines: ['a', 'b'], unlock: 'chope', next: 'again' },
    again: { lines: ['hello again'] },
  },
  chatter: ['x', 'y'],
};

describe('dialogue conditions', () => {
  it('checks every kind of condition', () => {
    expect(passes(undefined, ctx())).toBe(true);
    expect(passes({ time: ['night'] }, ctx())).toBe(false);
    expect(passes({ weather: ['rain'] }, ctx({ weather: 'rain' }))).toBe(true);
    expect(passes({ district: ['orchard'] }, ctx())).toBe(false);
    expect(passes({ weekend: true }, ctx())).toBe(false);
    expect(passes({ hasCards: ['a', 'b'] }, ctx({ cards: new Set(['a']) }))).toBe(false);
    expect(passes({ lacksCards: ['a'] }, ctx({ cards: new Set(['a']) }))).toBe(false);
    expect(passes({ met: true }, ctx({ met: true }))).toBe(true);
  });
});

describe('dialogue runner', () => {
  it('skips lines whose condition fails and offers choices only on the last line', () => {
    const r = new DialogueRunner(SAMPLE, () => ctx());
    expect(r.view()).toEqual({ text: 'one', choices: [] });
    r.advance();
    expect(r.view()!.text).toBe('two');
    expect(r.view()!.choices.map((c) => c.text)).toEqual(['teach', 'bye']);
    r.advance(); // waits for a choice
    expect(r.view()!.text).toBe('two');
  });

  it('shows conditional lines when they apply', () => {
    const r = new DialogueRunner(SAMPLE, () => ctx({ weather: 'rain' }));
    r.advance();
    expect(r.view()!.text).toBe('rainy');
  });

  it('unlocks a card only when its whole explanation has been given', () => {
    const got: string[] = [];
    const r = new DialogueRunner(
      SAMPLE,
      () => ctx(),
      (c) => got.push(c),
    );
    r.advance();
    r.choose(0);
    expect([r.view()!.text, got]).toEqual(['a', []]);
    r.advance();
    expect([r.view()!.text, got]).toEqual(['b', ['chope']]);
    r.advance();
    expect(r.view()!.text).toBe('hello again');
    r.advance();
    expect(r.ended).toBe(true);
    expect(r.view()).toBeNull();
  });

  it('opens differently once you have met, and ends on "end"', () => {
    expect(new DialogueRunner(SAMPLE, () => ctx({ met: true })).node).toBe('again');
    const r = new DialogueRunner(SAMPLE, () => ctx());
    r.advance();
    r.choose(1);
    expect(r.ended).toBe(true);
  });
});

describe('every resident conversation', () => {
  const { bundle } = parseContent(loadRawContent());
  const dialogues = Object.values(bundle!.dialogues);

  it('can always be finished, in every weather, at every time of day', () => {
    for (const d of dialogues) {
      for (const time of TIMES_OF_DAY)
        for (const weather of WEATHER_KINDS)
          for (const met of [false, true])
            for (let pick = 0; pick < 3; pick++) {
              const r = new DialogueRunner(d, () => ctx({ time, weather, met }));
              let steps = 0;
              while (!r.ended && steps++ < 60) {
                const v = r.view()!;
                if (v.choices.length > 0) r.choose(Math.min(pick, v.choices.length - 1));
                else r.advance();
              }
              expect(r.ended, `${d.id} ${time} ${weather} ${met} ${pick}`).toBe(true);
            }
    }
  });
});

describe('pagination', () => {
  it('fits every page into the box and loses no words', () => {
    const text = 'Kopi is with condensed milk and sugar. Kopi-O: no milk. Kopi-C: evaporated milk.';
    const pages = paginate(text, 200, 2, 3);
    expect(pages.length).toBeGreaterThan(1);
    for (const p of pages) {
      expect(p.split('\n').length).toBeLessThanOrEqual(3);
      for (const l of p.split('\n')) expect(measureLine(l, 2)).toBeLessThanOrEqual(200);
    }
    expect(pages.join('\n').replace(/\n/g, ' ')).toBe(text);
  });
});
