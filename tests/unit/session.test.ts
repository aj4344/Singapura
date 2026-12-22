import { describe, expect, it } from 'vitest';
import { daylight } from '../../src/game/render/daylight';
import { GameSession } from '../../src/game/session';
import { col } from '../../src/art/palette';
import { parseContent } from '../../src/shared/content';
import { START_TICK, TICKS_PER_REAL_SECOND } from '../../src/sim/clock';
import { loadRawContent } from '../../tools/lib/load-content';

const { bundle } = parseContent(loadRawContent());

describe('game session', () => {
  it('runs the sim at 30 ticks per real second whatever the frame rate', () => {
    for (const fps of [24, 60, 144]) {
      const s = new GameSession(bundle!, 'fps');
      for (let i = 0; i < fps * 10; i++) s.update(1 / fps);
      expect(Math.abs(s.sim.state.tick - START_TICK - 10 * TICKS_PER_REAL_SECOND)).toBeLessThan(2);
    }
  });

  it('stands still while paused and never fast-forwards after a hidden tab', () => {
    const s = new GameSession(bundle!, 'pause');
    s.paused = true;
    expect(s.update(5)).toBe(0);
    s.paused = false;
    expect(s.update(600)).toBeLessThan(10);
  });

  it('draws residents smoothly: never further apart than one tick of walking', () => {
    const s = new GameSession(bundle!, 'smooth');
    const last = new Map<string, { x: number; y: number; d: string | null }>();
    for (let i = 0; i < 60 * 60; i++) {
      s.update(1 / 60);
      for (const r of Object.values(s.sim.state.residents)) {
        const p = s.position(r.id);
        const before = last.get(r.id);
        if (before && before.d === r.district && !r.hidden)
          expect(Math.hypot(p.x - before.x, p.y - before.y), r.id).toBeLessThan(0.3);
        last.set(r.id, { ...p, d: r.district });
      }
    }
  });

  it('unlocks each card once', () => {
    const s = new GameSession(bundle!, 'cards');
    const got: string[] = [];
    s.onCard((c) => got.push(c));
    expect(s.unlock('chope')).toBe(true);
    expect(s.unlock('chope')).toBe(false);
    expect(got).toEqual(['chope']);
  });
});

describe('daylight', () => {
  it('is clear at noon, blue and lit at night, warm at dawn', () => {
    expect(daylight(12 * 60)).toMatchObject({ alpha: 0, glow: 0 });
    const night = daylight(23 * 60);
    expect(night.tint).toBe(col('night'));
    expect(night.alpha).toBeGreaterThan(0.5);
    expect(night.glow).toBe(1);
    expect(daylight(7 * 60).tint).toBe(col('kaya'));
  });

  it('never jumps between neighbouring minutes, including midnight', () => {
    for (let m = 0; m < 1440; m++) {
      const a = daylight(m);
      const b = daylight(m + 1);
      expect(Math.abs(a.alpha - b.alpha), String(m)).toBeLessThan(0.02);
    }
  });

  it('gets darker in the rain', () => {
    expect(daylight(16 * 60, 1).alpha).toBeGreaterThan(daylight(16 * 60).alpha);
  });
});
