// Teck Lim, the fictional heartland home base and the golden district (PRD §3.2). North to
// south: MRT entrance and two HDB blocks with void decks, a covered walkway, the open-air hawker
// centre, then a third block, a small park, the provision shop, the playground and the bus stop.
import { MapBuilder, type MapFiles } from './lib';

const W = 30;
const H = 48;

/** Stall banks: left x, sign and colour. Queues form southwards from the counter. */
const STALLS = [
  { id: 'kopi', x: 3, colour: 'red', sign: 'sign_kopi' },
  { id: 'rice', x: 6, colour: 'teal', sign: 'sign_rice' },
  { id: 'noodle', x: 9, colour: 'kaya', sign: 'sign_noodle' },
  { id: 'coconut', x: 18, colour: 'mint', sign: 'sign_coconut' },
  { id: 'prata', x: 21, colour: 'orchid', sign: 'sign_prata' },
  { id: 'dessert', x: 24, colour: 'pink', sign: 'sign_dessert' },
] as const;
const STALL_Y = 18;

const TABLES = [
  [5, 26],
  [10, 26],
  [19, 26],
  [24, 26],
  [5, 30],
  [10, 30],
  [19, 30],
] as const;

export function teckLim(): MapFiles {
  const m = new MapBuilder('teck_lim', W, H, 'grass');
  m.fill(0, 0, W, H, 'grass', 'grass2', 'grass', 'grass2', 'grass_flowers');

  // ---------------------------------------------------------------- paths
  m.fill(10, 1, 10, 5, 'plaza');
  m.fill(12, 3, 7, 3, 'peranakan');
  m.fill(13, 6, 4, 12, 'pave');
  m.fill(1, 33, 28, 1, 'pave');
  m.fill(9, 34, 1, 9, 'pave');
  m.fill(20, 34, 1, 9, 'pave');
  m.fill(1, 42, 28, 2, 'pave');

  // ---------------------------------------------------------------- HDB blocks and void decks
  m.fill(2, 9, 8, 4, 'void_floor');
  m.fill(20, 9, 8, 4, 'void_floor');
  m.fill(1, 40, 8, 2, 'void_floor');
  m.decor('hdb_block_mint', 2, 3);
  m.decor('hdb_block_pink', 20, 3);
  m.decor('hdb_block_kaya', 1, 34);
  for (const x of [2, 4, 7, 9]) m.decor('hdb_pillar', x, 11);
  for (const x of [20, 22, 25, 27]) m.decor('hdb_pillar', x, 11);
  for (const x of [1, 8]) m.decor('hdb_pillar', x, 40);
  m.spot('a_door_1', 5, 9, 'door', { shelter: true });
  m.spot('a_door_2', 6, 9, 'door', { shelter: true });
  m.spot('b_door_1', 23, 9, 'door', { shelter: true });
  m.spot('b_door_2', 24, 9, 'door', { shelter: true });
  m.spot('c_door_1', 4, 40, 'door', { shelter: true });
  m.spot('c_door_2', 5, 40, 'door', { shelter: true });

  // chess corner under block A, community corner under block B
  const stoneSet = (name: string, x: number, y: number) => {
    m.decor('stone_table', x, y);
    m.decor('stone_stool', x - 1, y);
    m.decor('stone_stool', x + 1, y);
    m.spot(`${name}_w`, x - 1, y, 'bench', { shelter: true, facing: 'right' });
    m.spot(`${name}_e`, x + 1, y, 'bench', { shelter: true, facing: 'left' });
  };
  stoneSet('chess_1', 3, 10);
  stoneSet('chess_2', 8, 10);
  stoneSet('deck_b', 21, 10);
  m.spot('deck_a_1', 3, 12, 'shelter', { shelter: true });
  m.spot('deck_a_2', 6, 11, 'shelter', { shelter: true });
  m.spot('deck_b_1', 26, 10, 'shelter', { shelter: true });
  m.spot('deck_b_2', 24, 11, 'shelter', { shelter: true });
  m.spot('deck_c_1', 3, 41, 'shelter', { shelter: true });
  m.spot('deck_c_2', 6, 41, 'shelter', { shelter: true });

  // ---------------------------------------------------------------- covered walkway
  m.fill(1, 13, 28, 2, 'walkway');
  m.roof(1, 13, 28, 1, 'roof_walk');
  for (const x of [1, 5, 8, 12, 17, 21, 24, 28]) m.decor('walkway_post', x, 13);
  for (const [i, x] of [3, 7, 11, 18, 22, 26].entries())
    m.spot(`walk_${i + 1}`, x, 14, 'shelter', { shelter: true });

  // ---------------------------------------------------------------- MRT station
  m.decor('mrt_entrance', 14, 1);
  m.spot('station', 15, 3, 'station', { shelter: true });
  m.spot('station_exit', 15, 4, 'spawn');
  m.spot('station_staff', 17, 4, 'work', { facing: 'down' });
  m.decor('planter', 11, 1);
  m.decor('planter', 17, 1);
  m.decor('palm', 10, 0);
  m.decor('palm', 19, 0);
  m.decor('bicycle', 11, 4);
  m.decor('bicycle', 11, 5);

  // ---------------------------------------------------------------- hawker centre
  m.fill(2, 18, 26, 15, 'hawker_floor');
  m.fill(12, 17, 6, 1, 'mosaic');
  m.fill(14, 18, 2, 15, 'peranakan');
  m.fill(2, 32, 26, 1, 'mosaic');
  for (const s of STALLS) {
    m.decor(`stall_back_${s.colour}`, s.x, STALL_Y);
    m.decor(s.sign, s.x, STALL_Y);
    m.decor(`stall_counter_${s.colour}`, s.x, STALL_Y + 1);
    m.light(s.x + 1, STALL_Y + 3, 4);
    m.spot(`stall_${s.id}`, s.x + 1, STALL_Y + 1, 'stall', { shelter: true, facing: 'down' });
    for (let q = 0; q < 4; q++)
      m.spot(`queue_${s.id}_${q}`, s.x + 1, STALL_Y + 3 + q, 'queue', {
        shelter: true,
        facing: 'up',
      });
  }
  TABLES.forEach(([x, y], i) => {
    m.decor('round_table', x, y);
    for (const [side, dx, dy, facing] of [
      ['n', 0, -1, 'down'],
      ['e', 1, 0, 'left'],
      ['s', 0, 1, 'up'],
      ['w', -1, 0, 'right'],
    ] as const) {
      m.decor('stool', x + dx, y + dy);
      m.spot(`seat_${i + 1}_${side}`, x + dx, y + dy, 'seat', { shelter: true, facing });
    }
  });
  m.decor('tray_return', 24, 29);
  m.spot('tray_return', 24, 31, 'tray_return', { shelter: true, facing: 'up' });
  m.spot('hawker_entry', 14, 22, 'hawker_entry', { shelter: true });
  m.spot('hawker_wait', 15, 24, 'poi', { shelter: true });
  m.spot('clean_1', 14, 28, 'work', { shelter: true, facing: 'down' });
  m.spot('clean_2', 22, 28, 'work', { shelter: true, facing: 'down' });
  m.spot('clean_3', 7, 28, 'work', { shelter: true, facing: 'down' });
  for (const [i, [x, y]] of (
    [
      [26, 31],
      [22, 31],
      [27, 28],
      [15, 31],
      [13, 31],
    ] as const
  ).entries())
    m.spot(`linger_${i + 1}`, x, y, 'shelter', { shelter: true });
  for (const x of [2, 12, 17, 27]) m.decor('hdb_pillar', x, 31);
  for (const x of [4, 8, 20, 24]) m.decor('planter', x, 32);
  m.decor('bin', 27, 25);
  m.decor('bin', 2, 25);

  // ---------------------------------------------------------------- greenery north of the stalls
  m.decor('tree_rain', 1, 14);
  m.decor('tree_small', 6, 15);
  m.decor('tree_small', 22, 15);
  m.decor('tree_rain', 25, 14);
  m.decor('bench', 9, 16);
  m.decor('bench', 19, 16);
  m.spot('bench_nw_1', 9, 16, 'bench', { facing: 'down' });
  m.spot('bench_nw_2', 10, 16, 'bench', { facing: 'down' });
  m.spot('bench_ne_1', 19, 16, 'bench', { facing: 'down' });
  m.spot('bench_ne_2', 20, 16, 'bench', { facing: 'down' });
  m.decor('tree_small', 10, 8);
  m.decor('tree_small', 18, 8);
  m.decor('bush', 12, 6);
  m.decor('bush', 17, 6);
  m.decor('bush', 12, 11);
  m.decor('bush', 17, 11);
  for (const [x, y] of [
    [12, 7],
    [17, 7],
    [12, 14],
    [17, 14],
    [9, 33],
    [20, 33],
    [10, 40],
    [19, 40],
  ] as const) {
    m.decor('lamp_post', x, y);
    m.light(x, y + 2, 4);
  }

  // ---------------------------------------------------------------- park
  m.fill(12, 36, 6, 4, 'plaza');
  m.fill(13, 34, 4, 2, 'pave');
  m.fill(14, 40, 2, 2, 'pave');
  m.decor('tree_rain', 10, 33);
  m.decor('tree_rain', 17, 33);
  m.decor('tree_small', 10, 38);
  m.decor('tree_small', 18, 38);
  m.decor('bench', 11, 40);
  m.decor('bench', 16, 40);
  m.spot('bench_park_1', 11, 40, 'bench', { facing: 'down' });
  m.spot('bench_park_2', 12, 40, 'bench', { facing: 'down' });
  m.spot('bench_park_3', 16, 40, 'bench', { facing: 'down' });
  m.spot('bench_park_4', 17, 40, 'bench', { facing: 'down' });
  m.spot('park_1', 13, 37, 'poi', { facing: 'down' });
  m.spot('park_2', 16, 37, 'poi', { facing: 'down' });
  m.spot('park_3', 14, 39, 'poi', { facing: 'down' });

  // ---------------------------------------------------------------- provision shop, playground
  m.fill(21, 37, 7, 1, 'pave');
  m.decor('provision_shop', 22, 34);
  m.spot('shop_front', 23, 37, 'poi', { facing: 'up' });
  m.spot('shop_counter', 25, 37, 'work', { facing: 'down' });
  m.decor('cat', 26, 36);
  m.fill(21, 38, 7, 4, 'rubber');
  m.decor('playground', 22, 38);
  m.spot('play_1', 23, 41, 'poi', { facing: 'down' });
  m.spot('play_2', 26, 40, 'poi', { facing: 'down' });
  m.decor('bush', 28, 34);
  m.decor('bush', 28, 38);

  // ---------------------------------------------------------------- bus stop and road
  m.decor('bus_stop', 13, 42);
  m.spot('bus_stop', 14, 43, 'poi', { shelter: true, facing: 'down' });
  m.decor('bicycle', 7, 43);
  m.fill(0, 44, W, 1, 'road');
  m.fill(0, 45, W, 1, 'road_line_h');
  m.fill(0, 46, W, 1, 'road');
  m.block(0, 44, W, 3);

  // jogging loop
  m.spot('loop_ne', 28, 33, 'route');
  m.spot('loop_se', 27, 43, 'route');
  m.spot('loop_sw', 2, 43, 'route');
  m.spot('loop_nw', 1, 33, 'route');

  // ---------------------------------------------------------------- edges
  m.fill(0, 0, W, 1, 'hedge').block(0, 0, W, 1);
  m.fill(0, 47, W, 1, 'hedge').block(0, 47, W, 1);
  m.fill(0, 1, 1, 43, 'hedge_side').block(0, 1, 1, 43);
  m.fill(W - 1, 1, 1, 43, 'hedge_side').block(W - 1, 1, 1, 43);

  return m.export();
}
