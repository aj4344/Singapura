// Teck Lim, the heartland home base: HDB blocks and their void deck at the top, the hawker
// centre in the middle, and the playground, provision shop and station at the bottom.
import { MapBuilder } from '../lib/map-builder';

export default function teckLim() {
  const m = new MapBuilder('teck_lim', 30, 48, 'grass');

  // grass variety, placed by a fixed pattern
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 30; x++) {
      const n = (x * 7 + y * 13) % 17;
      if (n === 0) m.fill('grass_flowers', x, y, 1, 1);
      else if (n < 5) m.fill('grass2', x, y, 1, 1);
    }

  // ground
  m.fill('void_floor', 0, 6, 30, 6);
  m.fill('walkway', 0, 12, 30, 2);
  m.fill('hawker_floor', 1, 14, 28, 20);
  m.fill('drain', 1, 14, 28, 1);
  m.fill('walkway', 0, 34, 30, 1);
  m.fill('pave', 0, 35, 30, 2);
  m.fill('pave', 13, 37, 5, 9);
  m.fill('pave2', 19, 40, 9, 3);
  m.fill('rubber', 1, 38, 8, 5);
  m.fill('pave', 0, 45, 30, 1);
  m.fill('road_line_h', 0, 46, 30, 1);
  m.fill('road', 0, 47, 30, 1);
  m.fill('zebra_h', 13, 46, 4, 2);
  m.block(0, 46, 30, 2);

  // HDB blocks and void deck
  m.place('hdb_block_mint', 1, 0);
  m.place('hdb_block_pink', 11, 0);
  m.place('hdb_block_kaya', 21, 0);
  m.block(0, 0, 30, 6);
  for (const x of [1, 8, 11, 18, 21, 28]) m.place('hdb_pillar', x, 6);
  for (const x of [4, 23]) {
    m.place('stone_table', x, 8);
    m.place('stone_stool', x - 1, 8);
    m.place('stone_stool', x + 1, 8);
  }
  m.place('cat', 9, 9);
  m.place('bicycle', 20, 10);
  m.place('bin', 29, 10);

  // covered walkways
  for (const y of [12, 34]) {
    m.roof('roof_walk', 1, y, 28);
    for (let x = 1; x < 30; x += 9) m.place('walkway_post', x, y - 1);
  }

  // hawker centre: six stalls, six tables, tray return
  const colours = ['red', 'mint', 'kaya', 'teal', 'orchid', 'pink'];
  colours.forEach((c, i) => {
    const x = 3 + i * 4;
    m.place(`stall_back_${c}`, x, 15);
    m.place(`stall_counter_${c}`, x, 16);
  });
  for (const ty of [25, 30]) {
    // the middle aisle (column 14) stays clear from the station to the void deck
    for (const tx of [6, 11, 19]) {
      m.place('round_table', tx, ty);
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const)
        m.place('stool', tx + dx, ty + dy);
    }
  }
  m.place('tray_return', 26, 24);
  m.place('planter', 1, 32);
  m.place('planter', 27, 20);
  m.place('bin', 1, 20);

  // outdoors
  m.place('playground', 2, 38);
  m.place('tree_small', 0, 36);
  m.place('tree_rain', 17, 36);
  m.place('tree_small', 28, 37);
  m.place('palm', 0, 41);
  m.place('palm', 29, 41);
  m.place('bench', 9, 42);
  m.place('bush', 11, 41);
  m.place('bush', 8, 37);
  m.place('provision_shop', 21, 37);
  m.place('cat', 25, 38);
  m.place('bicycle', 19, 41);
  m.place('mrt_entrance', 15, 42);
  m.place('bus_stop', 4, 44);
  for (const x of [8, 20, 25]) m.place('lamp_post', x, 42);

  return m.build();
}
