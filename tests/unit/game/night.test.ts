// Skipping the empty night.
import { describe, expect, it } from 'vitest';
import { canSleep, minutesUntilMorning } from '../../../src/game/night';

const at = (h: number, m = 0) => h * 60 + m;

describe('sleeping until morning', () => {
  it('is offered from 20:00 until just before 06:30', () => {
    expect(canSleep(at(19, 59))).toBe(false);
    expect(canSleep(at(20))).toBe(true);
    expect(canSleep(0)).toBe(true);
    expect(canSleep(at(6, 29))).toBe(true);
    expect(canSleep(at(6, 30))).toBe(false);
    expect(canSleep(at(12))).toBe(false);
  });

  it('counts the minutes to the next 06:30', () => {
    expect(minutesUntilMorning(at(22))).toBe(510);
    expect(minutesUntilMorning(at(6))).toBe(30);
  });
});
