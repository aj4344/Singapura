// A small hand-built world for sim unit tests: two districts on the real MRT network, a hawker
// centre with two stalls and four seats, and a handful of residents.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MrtSchema } from '../../../src/shared/schemas';
import type {
  DistrictBundle,
  Resident,
  ScheduleEntry,
  SimContent,
  Spot,
} from '../../../src/shared/types';
import { CONTENT_DIR } from '../../../tools/lib/load-content';
import { NavGrid } from '../../../src/sim/nav/grid';

export const MRT = MrtSchema.parse(
  JSON.parse(readFileSync(join(CONTENT_DIR, 'transit', 'mrt.json'), 'utf8')),
);

const S = (
  id: string,
  x: number,
  y: number,
  kind: Spot['kind'],
  extra: Partial<Spot> = {},
): Spot => ({ id, x, y, kind, ...extra });

export const TECK_LIM: DistrictBundle = {
  meta: {
    id: 'teck_lim',
    name: 'Teck Lim',
    subtitle: 'test',
    station: 'teck_lim',
    size: { w: 20, h: 20 },
    spawn: 'station_exit',
    stationSpot: 'station',
    explorable: true,
    features: {},
    places: {
      hawker: {
        entry: 'h_entry',
        waitSpot: 'h_wait',
        trayReturn: 'h_tray',
        stalls: [
          {
            id: 's1',
            name: 'Stall One',
            operator: 'op1',
            cookSpot: 's1_cook',
            queueSpots: ['s1_q0', 's1_q1', 's1_q2'],
          },
          {
            id: 's2',
            name: 'Stall Two',
            operator: 'op2',
            cookSpot: 's2_cook',
            queueSpots: ['s2_q0', 's2_q1', 's2_q2'],
          },
        ],
        seats: ['seat_1', 'seat_2', 'seat_3', 'seat_4'],
        servingMinutes: [2, 3],
        eatingMinutes: [12, 15],
      },
    },
  },
  spots: [
    S('station', 10, 1, 'station', { shelter: true }),
    S('station_exit', 10, 2, 'spawn'),
    S('home_a', 2, 2, 'door'),
    S('home_b', 4, 2, 'door'),
    S('home_c', 6, 2, 'door'),
    S('home_op1', 14, 2, 'door'),
    S('home_op2', 16, 2, 'door'),
    S('s1_cook', 5, 6, 'stall', { shelter: true }),
    S('s2_cook', 8, 6, 'stall', { shelter: true }),
    S('s1_q0', 5, 8, 'queue', { shelter: true }),
    S('s1_q1', 5, 9, 'queue', { shelter: true }),
    S('s1_q2', 5, 10, 'queue', { shelter: true }),
    S('s2_q0', 8, 8, 'queue', { shelter: true }),
    S('s2_q1', 8, 9, 'queue', { shelter: true }),
    S('s2_q2', 8, 10, 'queue', { shelter: true }),
    S('h_entry', 10, 12, 'hawker_entry', { shelter: true }),
    S('h_wait', 12, 12, 'poi', { shelter: true }),
    S('h_tray', 14, 12, 'tray_return', { shelter: true }),
    S('seat_1', 5, 14, 'seat', { shelter: true, facing: 'down' }),
    S('seat_2', 7, 14, 'seat', { shelter: true, facing: 'down' }),
    S('seat_3', 5, 16, 'seat', { shelter: true, facing: 'up' }),
    S('seat_4', 7, 16, 'seat', { shelter: true, facing: 'up' }),
    S('void_deck', 2, 10, 'shelter', { shelter: true }),
    S('park', 16, 17, 'poi'),
    S('park2', 12, 17, 'poi'),
  ],
};

export const MARINA_BAY: DistrictBundle = {
  meta: {
    id: 'marina_bay',
    name: 'Marina Bay',
    subtitle: 'test',
    station: 'marina_bay',
    size: { w: 20, h: 20 },
    spawn: 'station_exit',
    stationSpot: 'station',
    explorable: true,
    features: {},
    places: {},
  },
  spots: [
    S('station', 10, 1, 'station', { shelter: true }),
    S('station_exit', 10, 2, 'spawn'),
    S('office', 5, 5, 'door'),
    S('promenade', 10, 15, 'poi'),
    S('walkway', 4, 15, 'shelter', { shelter: true }),
  ],
};

const day = (
  ...entries: [string, string, string, ScheduleEntry['activity'], ScheduleEntry['options']?][]
): ScheduleEntry[] =>
  entries.map(([time, district, spot, activity, options]) => ({
    time,
    district,
    spot,
    activity,
    ...(options ? { options } : {}),
  }));

function resident(id: string, age: number, weekday: ScheduleEntry[], weekend = weekday): Resident {
  return {
    id,
    name: id,
    pronouns: 'they/them',
    age,
    role: 'retiree',
    title: 'Test resident',
    bio: 'A resident who exists only in unit tests.',
    homeDistrict: 'teck_lim',
    homeSpot: weekday[0]!.spot,
    spriteVariant: {
      skin: 1,
      hair: 'short',
      hairColor: 'ink',
      top: 'teal',
      accent: 'kaya',
      bottom: 'night',
      bottomStyle: 'pants',
      shoes: 'ink',
      prop: 'none',
      build: 'regular',
      glasses: false,
    },
    portrait: { background: 'sky', expression: 'smile' },
    voice: { pitch: 1 },
    dialogueId: id,
    psychologyId: id,
    schedule: { weekday, weekend },
  };
}

export const RESIDENTS: Resident[] = [
  resident(
    'op1',
    50,
    day(
      ['00:00', 'teck_lim', 'home_op1', 'sleep'],
      ['06:00', 'teck_lim', 's1_cook', 'sell'],
      ['21:00', 'teck_lim', 'home_op1', 'home'],
    ),
  ),
  resident(
    'op2',
    45,
    day(
      ['00:00', 'teck_lim', 'home_op2', 'sleep'],
      ['06:00', 'teck_lim', 's2_cook', 'sell'],
      ['21:00', 'teck_lim', 'home_op2', 'home'],
    ),
  ),
  resident(
    'diner_a',
    70,
    day(
      ['00:00', 'teck_lim', 'home_a', 'sleep'],
      ['07:30', 'teck_lim', 'h_entry', 'meal', { chope: true, stall: 's1' }],
      ['09:00', 'teck_lim', 'void_deck', 'chess'],
      ['12:00', 'teck_lim', 'h_entry', 'meal', { chope: true }],
      ['13:30', 'teck_lim', 'park', 'stroll', { route: ['park', 'park2'] }],
      ['18:00', 'teck_lim', 'home_a', 'home'],
    ),
  ),
  resident(
    'diner_b',
    30,
    day(
      ['00:00', 'teck_lim', 'home_b', 'sleep'],
      ['07:32', 'teck_lim', 'h_entry', 'meal', { stall: 's1' }],
      ['09:00', 'teck_lim', 'park', 'stand'],
      ['12:00', 'teck_lim', 'h_entry', 'meal'],
      ['13:30', 'teck_lim', 'park2', 'phone'],
      ['18:00', 'teck_lim', 'home_b', 'home'],
    ),
  ),
  resident(
    'diner_c',
    16,
    day(
      ['00:00', 'teck_lim', 'home_c', 'sleep'],
      ['07:31', 'teck_lim', 'h_entry', 'meal', { stall: 's2' }],
      ['09:00', 'teck_lim', 'park2', 'play'],
      ['15:00', 'teck_lim', 'park', 'jog', { route: ['park', 'park2'] }],
      ['18:00', 'teck_lim', 'home_c', 'home'],
    ),
  ),
  resident(
    'commuter',
    35,
    day(
      ['00:00', 'teck_lim', 'home_a', 'sleep'],
      ['08:00', 'marina_bay', 'office', 'inside'],
      ['12:30', 'marina_bay', 'promenade', 'stand'],
      ['13:15', 'marina_bay', 'office', 'inside'],
      ['18:00', 'teck_lim', 'home_a', 'home'],
    ),
    day(
      ['00:00', 'teck_lim', 'home_a', 'sleep'],
      ['10:00', 'teck_lim', 'park', 'stand'],
      ['20:00', 'teck_lim', 'home_a', 'home'],
    ),
  ),
];

export function fixtureContent(residents: Resident[] = RESIDENTS): SimContent {
  return {
    districts: { teck_lim: TECK_LIM, marina_bay: MARINA_BAY },
    residents,
    mrt: MRT,
    psychology: residents.map((r) => ({ id: r.id, traits: {}, notes: 'test' })),
    chatterCounts: Object.fromEntries(residents.map((r) => [r.id, 3])),
  };
}

/** An open 20×20 grid with a wall across row 4 (gap at x=10) and stall counters blocked. */
export function teckLimGrid(): NavGrid {
  const rows: string[] = [];
  for (let y = 0; y < 20; y++) {
    let row = '';
    for (let x = 0; x < 20; x++) {
      const wall = y === 4 && x !== 10 && x !== 3;
      const counter = y === 7 && (x === 5 || x === 8);
      const table = (y === 15 && (x === 5 || x === 7)) || (x === 6 && (y === 14 || y === 16));
      row += wall || counter || table ? '#' : '.';
    }
    rows.push(row);
  }
  return NavGrid.fromRows(rows);
}
