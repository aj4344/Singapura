// Player settings. Persisted inside the save (src/save/save.ts).
export interface Settings {
  sound: boolean;
  /** The background tune; `sound` still mutes everything. */
  music: boolean;
  volume: number;
  textSize: 'normal' | 'large';
  reduceMotion: boolean;
}

const prefersReducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  music: true,
  volume: 0.7,
  textSize: 'normal',
  reduceMotion: prefersReducedMotion,
};

let current: Settings = { ...DEFAULT_SETTINGS };
const listeners = new Set<(s: Settings) => void>();

export function settings(): Readonly<Settings> {
  return current;
}

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  for (const l of listeners) l(current);
}

export function onSettingsChange(fn: (s: Settings) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Pixel scale for UI text: 2× normal, 3× large (PRD §7: never below 2×). */
export function textScale(): 2 | 3 {
  return current.textSize === 'large' ? 3 : 2;
}

export function reduceMotion(): boolean {
  return current.reduceMotion;
}
