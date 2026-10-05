import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flattenStrings } from '../../src/i18n';
import type { StringTree } from '../../src/shared/types';
import { CONTENT_DIR, ROOT } from '../../tools/lib/load-content';

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('i18n', () => {
  const strings = flattenStrings(
    JSON.parse(readFileSync(join(CONTENT_DIR, 'strings', 'en.json'), 'utf8')) as StringTree,
  );

  it('every literal t("key") used in src exists in en.json', () => {
    const missing: string[] = [];
    for (const file of sources(join(ROOT, 'src'))) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
        if (!strings.has(m[1]!)) missing.push(`${m[1]} (${file.slice(ROOT.length)})`);
      }
    }
    expect(missing).toEqual([]);
  });
});
