// Saving the running session to the browser.
import { FLAGS } from './flags';
import { runtime } from './runtime';
import { clearSave, readSave, SAVE_VERSION, writeSave, type SaveData } from '../save/save';
import { settings, updateSettings } from './settings';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The stored game, or null. Never read when playing with ?fresh. */
export function loadSave(): SaveData | null {
  const store = storage();
  return store && !FLAGS.fresh ? readSave(store) : null;
}

export function saveNow(): void {
  const store = storage();
  const session = runtime.session;
  if (!store || !session || FLAGS.fresh) return;
  writeSave(store, {
    saveVersion: SAVE_VERSION,
    ...session.snapshot(),
    settings: { ...settings() },
  });
}

export function eraseSave(): void {
  const store = storage();
  if (store) clearSave(store);
  runtime.session = null;
}

export function restoreSettings(): void {
  const saved = loadSave();
  if (saved) updateSettings(saved.settings);
}

/** Save when the tab is hidden or closed. */
export function installAutosave(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow();
  });
  window.addEventListener('pagehide', () => saveNow());
}
