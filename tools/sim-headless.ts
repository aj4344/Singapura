// npm run sim:headless -- --seed 42 --days 2 [--decisions] [--out out]
// Runs the whole city in Node with no graphics (PRD §11.2), prints a summary and writes the
// full event log as JSON. Phase 2 (psychology research mode) builds on this.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createSim } from '../src/sim';
import { formatTime, START_TICK, TICKS_PER_DAY } from '../src/sim/clock';
import { parseContent } from '../src/shared/content';
import { toSimContent } from '../src/shared/types';
import { loadRawContent, ROOT } from './lib/load-content';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

const seed = arg('seed', '42');
const days = Math.max(1, Number(arg('days', '1')));
const outDir = join(ROOT, arg('out', 'out'));
const logDecisions = process.argv.includes('--decisions');

const { bundle, errors } = parseContent(loadRawContent());
if (!bundle || errors.length > 0) {
  console.error('Content is invalid; run npm run validate.');
  for (const e of errors.slice(0, 20)) console.error(`  - ${e}`);
  process.exit(1);
}

const started = performance.now();
const sim = createSim(seed, toSimContent(bundle), { startTick: START_TICK, logDecisions });
sim.run(days * TICKS_PER_DAY);
const ms = performance.now() - started;
const s = sim.state.summary;

const rows: [string, string | number][] = [
  ['seed', seed],
  ['days simulated', days],
  ['residents', sim.world.residentIds.length],
  ['storm days', s.storms],
  ['meals started', s.mealsStarted],
  ['meals eaten', s.mealsEaten],
  ['chope events (tissue placed)', s.chopes],
  ['choped seats respected', s.chopesRespected],
  ['choped seats ignored', s.chopesIgnored],
  ['trays returned', s.traysReturned],
  ['takeaways (no seat)', s.takeaways],
  ['meals skipped', s.mealsSkipped],
  ['rain shelters', s.rainShelters],
  ['MRT trips', s.mrtTrips],
  ...Object.entries(s.mrtTripsByLine)
    .sort()
    .map(([line, n]): [string, number] => [`  trips using ${line.toUpperCase()}`, n]),
  ['ambient chatters', s.chatters],
  ['events logged', sim.events.length],
  ['wall time', `${ms.toFixed(0)} ms`],
];
const w = Math.max(...rows.map(([k]) => k.length));
console.log(
  `\nChope headless simulation (no graphics), from day 0 ${formatTime(START_TICK / 20)}\n`,
);
for (const [k, v] of rows) console.log(`  ${k.padEnd(w)}  ${v}`);

mkdirSync(outDir, { recursive: true });
const file = join(outDir, `sim-seed${seed}-${days}d.json`);
writeFileSync(
  file,
  JSON.stringify(
    { seed, days, startTick: START_TICK, summary: s, inputs: sim.inputs, events: sim.events },
    null,
    0,
  ),
);
console.log(`\n  event log → ${file.slice(ROOT.length + 1)}\n`);
