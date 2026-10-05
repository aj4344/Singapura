import { describe, expect, it } from 'vitest';
import { createSim } from '../../../src/sim';
import { TICKS_PER_DAY } from '../../../src/sim/clock';
import { parseContent } from '../../../src/shared/content';
import { toSimContent } from '../../../src/shared/types';
import { loadRawContent } from '../../../tools/lib/load-content';

describe('headless run on the real content', () => {
  const { bundle } = parseContent(loadRawContent());

  it('is deterministic: the same seed gives an identical 1-day event log', () => {
    const run = (seed: string) => {
      const sim = createSim(seed, toSimContent(bundle!));
      sim.run(TICKS_PER_DAY);
      return JSON.stringify(sim.events);
    };
    const a = run('42');
    expect(run('42')).toBe(a);
    expect(a.length).toBeGreaterThan(10);
  });
});
