// The 16-colour art palette (PRD §9). Every sprite, tile, icon and UI element uses only these.
// Each colour has a one-character key used in the character-grid art definitions.
import type { ColorName } from '../shared/ids';

export interface PaletteColor {
  name: ColorName;
  key: string;
  hex: string;
}

export const PALETTE: readonly PaletteColor[] = [
  { name: 'ink', key: 'k', hex: '#05070F' },
  { name: 'night', key: 'n', hex: '#0B1D3A' },
  { name: 'sky', key: 's', hex: '#8FD8EA' },
  { name: 'bone', key: 'b', hex: '#F2E8D5' },
  { name: 'floor', key: 'f', hex: '#FFE9A8' },
  { name: 'kaya', key: 'y', hex: '#FFB703' },
  { name: 'leaf', key: 'l', hex: '#1E9E5A' },
  { name: 'skin1', key: '1', hex: '#F2C6A0' },
  { name: 'skin2', key: '2', hex: '#C98B5A' },
  { name: 'skin3', key: '3', hex: '#8A5A3C' },
  { name: 'red', key: 'r', hex: '#E63946' },
  { name: 'pink', key: 'p', hex: '#FB6F92' },
  { name: 'orchid', key: 'o', hex: '#7B2CBF' },
  { name: 'teal', key: 't', hex: '#2EC4B6' },
  { name: 'cyan', key: 'c', hex: '#00E5FF' },
  { name: 'mint', key: 'm', hex: '#06D6A0' },
];

/** Transparent pixel in character grids. */
export const CLEAR = '.';

export const KEY_TO_HEX: Readonly<Record<string, string>> = Object.fromEntries(
  PALETTE.map((c) => [c.key, c.hex]),
);
export const NAME_TO_KEY: Readonly<Record<ColorName, string>> = Object.fromEntries(
  PALETTE.map((c) => [c.name, c.key]),
) as Record<ColorName, string>;
export const NAME_TO_HEX: Readonly<Record<ColorName, string>> = Object.fromEntries(
  PALETTE.map((c) => [c.name, c.hex]),
) as Record<ColorName, string>;

/** Hex string to 0xRRGGBB for Phaser tints and fills. */
export function hexToInt(hex: string): number {
  return parseInt(hex.slice(1), 16);
}

/** Palette colour as 0xRRGGBB. */
export function col(name: ColorName): number {
  return hexToInt(NAME_TO_HEX[name]);
}

/** UI-only MRT line colours (PRD §3.1): the only colours allowed outside the art palette. */
export const MRT_UI_COLOURS: readonly string[] = ['#009645', '#D42E12', '#9900AA'];

export const VALID_KEYS: ReadonlySet<string> = new Set([CLEAR, ...PALETTE.map((c) => c.key)]);
