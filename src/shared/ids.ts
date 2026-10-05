// Identifiers and closed vocabularies shared by the sim, the game and the tools.
// This file is imported by src/sim, so it must stay free of Phaser, the DOM and Math.random.

export const ID_PATTERN = /^[a-z][a-z0-9_]*$/;

export type DistrictId = string;
export type SpotId = string;
export type ResidentId = string;
export type CardId = string;
export type StationId = string;
export type LineId = string;

/** The 16 art-palette colour names (hex values live in src/art/palette.ts). */
export const COLOR_NAMES = [
  'ink',
  'night',
  'sky',
  'bone',
  'floor',
  'kaya',
  'leaf',
  'skin1',
  'skin2',
  'skin3',
  'red',
  'pink',
  'orchid',
  'teal',
  'cyan',
  'mint',
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

export const FACINGS = ['down', 'up', 'left', 'right'] as const;
export type Facing = (typeof FACINGS)[number];

/**
 * What a resident is doing at a spot. Hidden activities happen indoors: the resident is
 * not drawn while doing them. `meal` hands the resident to the hawker centre machine.
 */
export const ACTIVITIES = [
  // indoors (not drawn)
  'home',
  'sleep',
  'inside',
  // visible, standing still
  'stand',
  'sit',
  'phone',
  'read',
  'chess',
  'taichi',
  'sweep',
  'sell',
  'work',
  'guard',
  'sightsee',
  'paint',
  'play',
  'chat',
  // visible, moving along options.route
  'jog',
  'stroll',
  // handled by places/hawker.ts
  'meal',
] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const HIDDEN_ACTIVITIES: ReadonlySet<Activity> = new Set<Activity>([
  'home',
  'sleep',
  'inside',
]);
export const SEATED_ACTIVITIES: ReadonlySet<Activity> = new Set<Activity>(['sit', 'chess', 'read']);
export const ROUTE_ACTIVITIES: ReadonlySet<Activity> = new Set<Activity>(['jog', 'stroll']);

/** What a named point on a district map is for. */
export const SPOT_KINDS = [
  'station',
  'spawn',
  'door',
  'seat',
  'queue',
  'stall',
  'tray_return',
  'hawker_entry',
  'shelter',
  'bench',
  'poi',
  'work',
  'route',
] as const;
export type SpotKind = (typeof SPOT_KINDS)[number];

/** A resident's role drives their schedule and dialogue. There is deliberately no ethnicity field. */
export const ROLES = [
  'retiree',
  'hawker',
  'student',
  'cleaner',
  'office_worker',
  'shopkeeper',
  'mrt_staff',
  'airport_staff',
  'security_guard',
  'tourist',
  'garland_seller',
  'textile_seller',
  'cafe_owner',
  'domestic_helper',
  'migrant_worker',
  'nurse',
  'parent',
  'artist',
  'delivery_rider',
  'volunteer',
] as const;
export type Role = (typeof ROLES)[number];

export const HAIR_STYLES = [
  'short',
  'spiky',
  'long',
  'ponytail',
  'bun',
  'bob',
  'bald',
  'cap',
  'headscarf',
  'curly',
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const BOTTOM_STYLES = ['pants', 'shorts', 'skirt', 'dress'] as const;
export type BottomStyle = (typeof BOTTOM_STYLES)[number];

export const PROPS = [
  'none',
  'school_bag',
  'lanyard',
  'cleaner_cart',
  'trolley',
  'delivery_bag',
  'suitcase',
  'apron',
  'camera',
  'tote',
  'broom',
] as const;
export type Prop = (typeof PROPS)[number];

export const BUILDS = ['regular', 'small', 'tall'] as const;
export type Build = (typeof BUILDS)[number];

export const TIMES_OF_DAY = ['morning', 'afternoon', 'evening', 'night'] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export const WEATHER_KINDS = ['clear', 'cloudy', 'rain'] as const;
export type WeatherKind = (typeof WEATHER_KINDS)[number];

export const REVIEW_STATUS = 'needs Singaporean review' as const;
