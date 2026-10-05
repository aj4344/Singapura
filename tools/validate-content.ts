// npm run validate: schema-check every content file and every cross-reference.
import { ICON_KEYS } from '../src/art/sprites/icons';
import { parseContent } from '../src/shared/content';
import { loadRawContent } from './lib/load-content';

const raw = loadRawContent({ maps: true });
const { bundle, maps, errors } = parseContent(raw, { iconKeys: ICON_KEYS });

if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const b = bundle!;
console.log(
  `Content OK: ${Object.keys(b.districts).length} districts (${Object.keys(maps).length} maps), ` +
    `${b.residents.length} residents, ${Object.keys(b.dialogues).length} dialogues, ` +
    `${b.cards.length} cards, ${b.mrt.lines.length} MRT lines, ${b.mrt.stations.length} stations.`,
);
