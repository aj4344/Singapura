// Load content/ through Vite. Everything except tile maps is bundled eagerly (it is small);
// maps are split into their own chunks and loaded when a district is entered.
import { parseContent, type ParseResult, type RawContent } from '../shared/content';
import { TiledMapSchema } from '../shared/schemas';
import type { TiledMap } from '../shared/types';
import { ICON_KEYS } from '../art/sprites/icons';

type JsonModules = Record<string, unknown>;

const districtFiles = import.meta.glob('/content/districts/*/district.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const spotFiles = import.meta.glob('/content/districts/*/spots.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const mapFiles = import.meta.glob('/content/districts/*/map.json', { import: 'default' }) as Record<
  string,
  () => Promise<unknown>
>;
const residentFiles = import.meta.glob('/content/residents/*.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const dialogueFiles = import.meta.glob('/content/dialogue/*.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const cardFiles = import.meta.glob('/content/culture/cards.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const mrtFiles = import.meta.glob('/content/transit/mrt.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const psychFiles = import.meta.glob('/content/psychology/residents.json', {
  eager: true,
  import: 'default',
}) as JsonModules;
const stringFiles = import.meta.glob('/content/strings/en.json', {
  eager: true,
  import: 'default',
}) as JsonModules;

const folderOf = (path: string) => path.split('/').at(-2)!;
const stemOf = (path: string) =>
  path
    .split('/')
    .at(-1)!
    .replace(/\.json$/, '');
const only = (mods: JsonModules) => Object.values(mods)[0];

export function loadContent(): ParseResult {
  const districts: RawContent['districts'] = {};
  for (const [path, value] of Object.entries(districtFiles)) {
    const folder = folderOf(path);
    districts[folder] = {
      district: value,
      spots: spotFiles[`/content/districts/${folder}/spots.json`],
    };
  }
  const byStem = (mods: JsonModules) =>
    Object.fromEntries(Object.entries(mods).map(([p, v]) => [stemOf(p), v]));
  const raw: RawContent = {
    districts,
    residents: byStem(residentFiles),
    dialogues: byStem(dialogueFiles),
    cards: only(cardFiles),
    mrt: only(mrtFiles),
    psychology: only(psychFiles),
    strings: only(stringFiles),
  };
  return parseContent(raw, { iconKeys: ICON_KEYS });
}

const mapCache = new Map<string, TiledMap>();

export async function loadMap(districtId: string): Promise<TiledMap> {
  const cached = mapCache.get(districtId);
  if (cached) return cached;
  const loader = mapFiles[`/content/districts/${districtId}/map.json`];
  if (!loader) throw new Error(`No map for district ${districtId}`);
  const map = TiledMapSchema.parse(await loader()) as TiledMap;
  mapCache.set(districtId, map);
  return map;
}

export function hasMap(districtId: string): boolean {
  return `/content/districts/${districtId}/map.json` in mapFiles;
}
