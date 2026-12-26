// Marina Bay: the skyline across the water, the statue at the water's edge, a promenade, and
// the garden with its tall tree structures.
import { MapBuilder } from '../lib/map-builder';
import { stationFront, walkway } from '../lib/street';

export default function marinaBay() {
  const m = new MapBuilder('marina_bay', 30, 48, 'grass');
  m.fill('water', 0, 0, 30, 14);
  m.fill('water2', 0, 7, 30, 2);
  m.fill('water_edge', 0, 13, 30, 1);
  m.block(0, 0, 30, 14);
  for (let x = 0; x < 30; x += 6) m.place('skyline', x, 0);
  m.place('bumboat', 9, 6);
  m.place('bumboat', 21, 9);
  m.place('merlion_statue', 2, 11);

  m.fill('deck', 0, 14, 30, 10);
  for (let x = 0; x < 30; x++) if (x < 2 || x > 4) m.place('railing', x, 14);
  for (const x of [8, 24]) m.place('bench', x, 17);
  for (const x of [0, 29]) m.place('palm', x, 17);
  for (const x of [13, 23]) m.place('lamp_post', x, 18);

  m.fill('pave', 13, 24, 3, 17);
  for (const [x, y] of [
    [3, 24],
    [8, 27],
    [22, 24],
    [25, 29],
    [2, 31],
  ] as const)
    m.place('supertree', x, y);
  for (const [x, y] of [
    [1, 26],
    [11, 25],
    [17, 27],
    [27, 34],
    [6, 33],
    [20, 30],
  ] as const)
    m.place('bush', x, y);
  m.place('tree_rain', 17, 35);
  m.place('planter', 11, 39);
  m.place('planter', 17, 39);

  walkway(m, 37, [1, 9, 19, 27]);
  stationFront(m);
  m.place('mall_teal', 23, 38);
  return m.build();
}
