// Read content/ from disk into RawContent (Node only).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RawContent } from '../../src/shared/content';

export const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const CONTENT_DIR = join(ROOT, 'content');

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    throw new Error(`Could not parse ${path}: ${(e as Error).message}`, { cause: e });
  }
}

function readDir(dir: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!existsSync(dir)) return out;
  for (const file of readdirSync(dir).sort()) {
    if (file.endsWith('.json')) out[file.slice(0, -5)] = readJson(join(dir, file));
  }
  return out;
}

export function loadRawContent(opts: { maps?: boolean } = {}): RawContent {
  const districtsDir = join(CONTENT_DIR, 'districts');
  const districts: RawContent['districts'] = {};
  for (const folder of readdirSync(districtsDir).sort()) {
    const dir = join(districtsDir, folder);
    if (!existsSync(join(dir, 'district.json'))) continue;
    districts[folder] = {
      district: readJson(join(dir, 'district.json')),
      spots: readJson(join(dir, 'spots.json')),
      map:
        opts.maps && existsSync(join(dir, 'map.json'))
          ? readJson(join(dir, 'map.json'))
          : undefined,
    };
  }
  return {
    districts,
    residents: readDir(join(CONTENT_DIR, 'residents')),
    dialogues: readDir(join(CONTENT_DIR, 'dialogue')),
    cards: readJson(join(CONTENT_DIR, 'culture', 'cards.json')),
    mrt: readJson(join(CONTENT_DIR, 'transit', 'mrt.json')),
    psychology: readJson(join(CONTENT_DIR, 'psychology', 'residents.json')),
    strings: readJson(join(CONTENT_DIR, 'strings', 'en.json')),
  };
}
