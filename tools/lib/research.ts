// Run the headless city once per seed and tabulate what happened, one row per run. The columns
// count every decide() call, so a psychology model can be compared with the placeholder.
import { createSim, type SimEvent } from '../../src/sim';
import { START_TICK, TICKS_PER_DAY } from '../../src/sim/clock';
import type { Situation } from '../../src/sim/psychology';
import { toSimContent, type ContentBundle } from '../../src/shared/types';

export type Row = Record<string, string | number>;

const KINDS: Situation['kind'][] = [
  'chopeSeat',
  'respectChope',
  'joinQueue',
  'startChatter',
  'seekShelter',
];

export function runBatch(content: ContentBundle, seeds: string[], days: number): Row[] {
  const sim = toSimContent(content);
  return seeds.map((seed) => {
    const city = createSim(seed, sim, {
      startTick: START_TICK,
      logEvents: false,
      logDecisions: true,
    });
    const asked = new Map<string, number>();
    const yes = new Map<string, number>();
    city.onEvent((e: SimEvent) => {
      if (e.type !== 'decision') return;
      asked.set(e.situation, (asked.get(e.situation) ?? 0) + 1);
      if (e.choice) yes.set(e.situation, (yes.get(e.situation) ?? 0) + 1);
    });
    city.run(days * TICKS_PER_DAY);
    const { mrtTripsByLine: _, ...totals } = city.state.summary;
    return {
      seed,
      ...totals,
      days,
      ...Object.fromEntries(
        KINDS.flatMap((k) => [
          [`asked_${k}`, asked.get(k) ?? 0],
          [`yes_${k}`, yes.get(k) ?? 0],
        ]),
      ),
    };
  });
}

export function toCsv(rows: Row[]): string {
  const columns = Object.keys(rows[0] ?? {});
  const cell = (v: string | number | undefined) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [columns, ...rows.map((r) => columns.map((c) => r[c]))]
    .map((line) => `${line.map(cell).join(',')}\n`)
    .join('');
}

/** "20" means seeds 1 to 20; "5,9" means exactly those. */
export function parseSeeds(text: string): string[] {
  const parts = text.split(',').map((s) => s.trim());
  if (parts.length > 1 && parts.every(Boolean)) return parts;
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--seeds needs a count or a list: "${text}"`);
  return Array.from({ length: n }, (_, i) => String(i + 1));
}
