// t(key) lookup over content/strings/<lang>.json. Every on-screen UI string goes through here.
import type { StringTree } from '../shared/types';

const table = new Map<string, string>();
const warned = new Set<string>();

/** Flatten a nested string tree into dotted keys. */
export function flattenStrings(
  tree: StringTree,
  prefix = '',
  out = new Map<string, string>(),
): Map<string, string> {
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.set(key, v);
    else flattenStrings(v, key, out);
  }
  return out;
}

export function loadStrings(tree: StringTree): void {
  table.clear();
  for (const [k, v] of flattenStrings(tree)) table.set(k, v);
}

export function hasString(key: string): boolean {
  return table.has(key);
}

/** Look up a UI string. `{name}` placeholders are filled from params. */
export function t(key: string, params?: Record<string, string | number>): string {
  const s = table.get(key);
  if (s === undefined) {
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`[i18n] missing string "${key}"`);
    }
    return key;
  }
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}
