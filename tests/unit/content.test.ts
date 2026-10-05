import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { ICON_KEYS } from '../../src/art/sprites/icons';
import { parseContent } from '../../src/shared/content';
import { ResidentSchema } from '../../src/shared/schemas';
import { loadRawContent } from '../../tools/lib/load-content';

const BANNED_WORDS = new Set([
  'ethnic',
  'ethnicity',
  'race',
  'racial',
  'religion',
  'religious',
  'nationality',
  'caste',
  'tribe',
  'skin_colour',
  'skincolor',
]);

/** Split camelCase / snake_case field names into lower-case words. */
function words(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}
const banned = (key: string) => words(key).some((w) => BANNED_WORDS.has(w));

/** Field names of a zod object schema, recursing into nested object schemas. */
function schemaFields(schema: z.ZodObject): string[] {
  return Object.entries(schema.shape).flatMap(([k, v]) => {
    const inner = v as unknown as { shape?: unknown };
    return inner.shape ? [k, ...schemaFields(v as unknown as z.ZodObject)] : [k];
  });
}

function jsonKeys(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => jsonKeys(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      jsonKeys(v, out);
    }
  }
  return out;
}

describe('content', () => {
  const raw = loadRawContent({ maps: true });
  const result = parseContent(raw, { iconKeys: ICON_KEYS });

  it('passes validation (schemas and cross-references)', () => {
    expect(result.errors).toEqual([]);
    expect(result.bundle).not.toBeNull();
  });

  it('the banned-field detector works', () => {
    expect(banned('ethnicity')).toBe(true);
    expect(banned('raceGroup')).toBe(true);
    expect(banned('trace')).toBe(false);
  });

  it('the resident schema has no ethnicity/race-like field (PRD §13)', () => {
    const fields = schemaFields(ResidentSchema);
    expect(fields).toContain('spriteVariant');
    expect(fields.filter(banned)).toEqual([]);
  });

  it('no resident file contains an ethnicity/race-like field', () => {
    for (const [id, r] of Object.entries(raw.residents))
      expect(jsonKeys(r).filter(banned), id).toEqual([]);
  });
});
