// npm run maps: run every generator in tools/maps/<district>.ts and write its map.json.
// A generator default-exports a function that returns a Tiled-compatible map object.
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CONTENT_DIR } from '../lib/load-content';

const dir = fileURLToPath(new URL('.', import.meta.url));
const generators = readdirSync(dir)
  .filter((f) => f.endsWith('.ts') && f !== 'build-all.ts')
  .sort();

for (const file of generators) {
  const district = file.slice(0, -3);
  const mod = (await import(pathToFileURL(join(dir, file)).href)) as { default: () => unknown };
  const out = join(CONTENT_DIR, 'districts', district, 'map.json');
  writeFileSync(out, `${JSON.stringify(mod.default())}\n`);
  console.log(`wrote content/districts/${district}/map.json`);
}

if (generators.length === 0) console.log('No map generators in tools/maps yet. Nothing written.');
