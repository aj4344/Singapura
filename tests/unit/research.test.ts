// Batch runs of the headless city, for comparing seeds (and, later, psychology models).
import { describe, expect, it } from 'vitest';
import { parseContent } from '../../src/shared/content';
import { loadRawContent } from '../../tools/lib/load-content';
import { parseSeeds, runBatch, toCsv } from '../../tools/lib/research';

const content = parseContent(loadRawContent()).bundle!;

describe('research runs', () => {
  const rows = runBatch(content, ['7', '8', '7'], 1);

  it('gives one row per seed, and the same seed the same row', () => {
    expect(rows.map((r) => r.seed)).toEqual(['7', '8', '7']);
    expect(rows[0]).toEqual(rows[2]);
    expect(rows[0]).not.toEqual({ ...rows[1], seed: '7' });
  });

  it('counts what residents decided, for each kind of choice', () => {
    const r = rows[0]!;
    expect(r.asked_joinQueue).toBeGreaterThan(0);
    expect(r.asked_chopeSeat).toBeGreaterThan(0);
    // The placeholder always says what the schedule says.
    expect(r.yes_joinQueue).toBe(r.asked_joinQueue);
    for (const kind of ['chopeSeat', 'respectChope', 'joinQueue', 'startChatter', 'seekShelter'])
      expect(r).toHaveProperty(`asked_${kind}`);
  });

  it('writes a header and one line per row, quoting only where needed', () => {
    expect(toCsv([{ seed: 'a', meals: 3 }])).toBe('seed,meals\na,3\n');
    expect(toCsv([{ seed: 'a,"b"', meals: 3 }])).toBe('seed,meals\n"a,""b""",3\n');
  });

  it('reads a count or a list of seeds, and refuses nonsense', () => {
    expect(parseSeeds('3')).toEqual(['1', '2', '3']);
    expect(parseSeeds('5,9')).toEqual(['5', '9']);
    expect(() => parseSeeds('0')).toThrow();
    expect(() => parseSeeds('')).toThrow();
  });
});
