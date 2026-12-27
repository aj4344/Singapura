import { describe, expect, it } from 'vitest';
import { clearSave, migrate, readSave, SAVE_VERSION, writeSave } from '../../src/save/save';

const settings = {
  sound: true,
  music: false,
  volume: 0.7,
  textSize: 'normal',
  reduceMotion: false,
} as const;
const save = {
  saveVersion: SAVE_VERSION,
  seed: '42',
  tick: 9000,
  district: 'teck_lim',
  player: { x: 14, y: 40, facing: 'up' },
  cards: ['chope'],
  met: ['rachel'],
  flags: ['intro_done'],
  settings,
} as const;

function memory(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe('save and continue', () => {
  it('reads back what it wrote, and nothing after clearing', () => {
    const store = memory();
    expect(readSave(store)).toBeNull();
    writeSave(store, structuredClone(save) as never);
    expect(readSave(store)).toEqual(save);
    clearSave(store);
    expect(readSave(store)).toBeNull();
  });

  it('upgrades a save from before versions, keeping cards and district', () => {
    const old = { seed: '7', tick: 100, district: 'orchard', cards: ['kopi'] };
    expect(migrate(old)).toMatchObject({
      saveVersion: SAVE_VERSION,
      seed: '7',
      district: 'orchard',
      cards: ['kopi'],
      player: null,
      met: [],
      flags: [],
      settings: { sound: true, textSize: 'normal' },
    });
  });

  it('turns music on for a save made before there was any, keeping the rest', () => {
    const { music: _, ...before } = settings;
    expect(migrate({ ...save, settings: before })).toMatchObject({
      cards: ['chope'],
      settings: { music: true, sound: true, volume: 0.7 },
    });
  });

  it('refuses a damaged save or one from a newer version', () => {
    expect(migrate('nonsense')).toBeNull();
    expect(migrate({ ...save, tick: -5 })).toBeNull();
    expect(migrate({ ...save, saveVersion: SAVE_VERSION + 1 })).toBeNull();
    const store = memory();
    store.setItem('chope.save', '{not json');
    expect(readSave(store)).toBeNull();
  });

  it('does not throw when storage is unavailable or full', () => {
    const broken = {
      ...memory(),
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(readSave(broken)).toBeNull();
    expect(writeSave(broken, structuredClone(save) as never)).toBe(false);
  });
});
