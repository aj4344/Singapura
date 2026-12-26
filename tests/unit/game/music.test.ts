// The background tune is composed in code, a bar at a time.
import { describe, expect, it } from 'vitest';
import { BAR_SECONDS, phrase } from '../../../src/audio/music';

const TIMES = ['morning', 'afternoon', 'evening', 'night'] as const;

describe('background music', () => {
  it('gives the same bar for the same place in the tune', () => {
    expect(phrase(3, 'morning')).toEqual(phrase(3, 'morning'));
  });

  it('does not repeat one bar forever', () => {
    expect(phrase(0, 'morning')).not.toEqual(phrase(1, 'morning'));
  });

  it('keeps every note inside its bar and in a gentle range', () => {
    for (const time of TIMES)
      for (let bar = 0; bar < 64; bar++)
        for (const note of phrase(bar, time)) {
          expect(note.freq).toBeGreaterThanOrEqual(110);
          expect(note.freq).toBeLessThanOrEqual(1000);
          expect(note.at).toBeGreaterThanOrEqual(0);
          expect(note.at + note.length).toBeLessThanOrEqual(BAR_SECONDS + 1e-9);
        }
  });

  it('is sparser at night', () => {
    const notes = (time: (typeof TIMES)[number]) =>
      Array.from({ length: 16 }, (_, i) => phrase(i, time).length).reduce((a, b) => a + b);
    expect(notes('night')).toBeLessThan(notes('morning'));
  });
});
