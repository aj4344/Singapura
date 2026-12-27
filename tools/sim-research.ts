// npm run sim:research -- --seeds 20 --days 3 [--out out/research.csv]
// Runs the headless city once per seed and writes one CSV row per run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseContent } from '../src/shared/content';
import { loadRawContent, ROOT } from './lib/load-content';
import { parseSeeds, runBatch, toCsv } from './lib/research';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

const seeds = parseSeeds(arg('seeds', '10'));
const days = Number(arg('days', '1'));
if (!Number.isInteger(days) || days < 1) throw new Error('--days needs a whole number from 1');
const file = resolve(ROOT, arg('out', 'out/research.csv'));

const { bundle, errors } = parseContent(loadRawContent());
if (!bundle || errors.length > 0) {
  console.error('Content is invalid; run npm run validate.');
  process.exit(1);
}

const rows = runBatch(bundle, seeds, days);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, toCsv(rows));
console.log(`${rows.length} runs of ${days} day(s) → ${file}`);
