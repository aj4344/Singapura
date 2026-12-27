// Save and continue. The city is rebuilt from the seed and tick (residents return to their
// schedules), so only the player's own progress is stored.
import { z } from 'zod';
import { FACINGS } from '../shared/ids';

export const SAVE_VERSION = 1;
const KEY = 'chope.save';

const SettingsSchema = z.object({
  sound: z.boolean().default(true),
  music: z.boolean().default(true),
  volume: z.number().min(0).max(1).default(0.7),
  textSize: z.enum(['normal', 'large']).default('normal'),
  reduceMotion: z.boolean().default(false),
});

const SaveSchema = z.object({
  saveVersion: z.literal(SAVE_VERSION),
  seed: z.string(),
  tick: z.number().int().min(0),
  district: z.string(),
  player: z
    .object({ x: z.number(), y: z.number(), facing: z.enum(FACINGS) })
    .nullable()
    .default(null),
  cards: z.array(z.string()).default([]),
  met: z.array(z.string()).default([]),
  flags: z.array(z.string()).default([]),
  settings: SettingsSchema.default(SettingsSchema.parse({})),
});

export type SaveData = z.infer<typeof SaveSchema>;

/** Bring any older save up to date; null if it cannot be trusted. */
export function migrate(raw: unknown): SaveData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  // Version 0 had no saveVersion field; everything added since has a default.
  const upgraded = 'saveVersion' in raw ? raw : { ...raw, saveVersion: SAVE_VERSION };
  const parsed = SaveSchema.safeParse(upgraded);
  return parsed.success ? parsed.data : null;
}

export function readSave(store: Storage): SaveData | null {
  try {
    const text = store.getItem(KEY);
    return text === null ? null : migrate(JSON.parse(text));
  } catch {
    return null; // blocked storage or a damaged file: start fresh
  }
}

export function writeSave(store: Storage, data: SaveData): boolean {
  try {
    store.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(store: Storage): void {
  try {
    store.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
