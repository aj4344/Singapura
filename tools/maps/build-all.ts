// npm run maps: regenerate every district's map.json and spots.json from its generator.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { CONTENT_DIR } from '../lib/load-content';
import { changiAirport } from './changi_airport';
import type { MapFiles } from './lib';
import { teckLim } from './teck_lim';

const GENERATORS: readonly (() => MapFiles)[] = [changiAirport, teckLim];

for (const generate of GENERATORS) {
  const { id, map, spots } = generate();
  const dir = join(CONTENT_DIR, 'districts', id);
  writeFileSync(join(dir, 'map.json'), `${JSON.stringify(map)}\n`);
  const file = join(dir, 'spots.json');
  const config = await resolveConfig(file);
  writeFileSync(file, await format(JSON.stringify(spots), { ...config, parser: 'json' }));
  console.log(`${id}: ${spots.length} spots`);
}
