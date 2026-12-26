import { describe, expect, it } from 'vitest';
import { dayTint, lightLevel } from '../../../src/game/daylight';

const at = (h: number, m = 0) => h * 60 + m;
const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;

describe('daylight', () => {
  it('leaves noon untouched and turns night blue', () => {
    expect(dayTint(at(12), 0)).toBe(0xffffff);
    const [r, g, b] = rgb(dayTint(at(23), 0));
    expect(b).toBeGreaterThan(r + 60);
    expect(b).toBeGreaterThan(g + 40);
  });

  it('changes smoothly, with no jumps across the whole day', () => {
    let prev = rgb(dayTint(at(23, 59), 0));
    for (let m = 0; m < 1440; m++) {
      const next = rgb(dayTint(m, 0));
      next.forEach((v, i) => expect(Math.abs(v - prev[i]!)).toBeLessThanOrEqual(4));
      prev = next;
    }
  });

  it('gets darker in rain', () => {
    const [r] = rgb(dayTint(at(12), 1));
    expect(r).toBeLessThan(180);
  });

  it('turns lights on at night only', () => {
    expect(lightLevel(at(12), 0)).toBe(0);
    expect(lightLevel(at(22), 0)).toBe(1);
    expect(lightLevel(at(12), 1)).toBe(0);
  });
});
