// Kampong Glam: the golden dome at the end of the lane, murals, textile shops and cafes.
import { MapBuilder } from '../lib/map-builder';
import { stationFront } from '../lib/street';

export default function kampongGlam() {
  const m = new MapBuilder('kampong_glam', 30, 48, 'pave2');
  m.fill('brick', 12, 6, 6, 35);
  m.fill('grass', 8, 6, 3, 3);
  m.fill('grass', 19, 6, 3, 3);
  m.block(0, 0, 30, 1);
  m.place('mosque', 11, 0);
  for (const x of [2, 7, 21, 26]) m.place('palm', x, 2);

  for (const x of [1, 6, 20, 25]) m.place('mural_wall', x, 9);
  for (const x of [1, 6, 20, 25]) m.place('textile_shop', x, 14);

  const colours = ['mint', 'kaya', 'pink', 'teal'];
  colours.forEach((c, i) => m.place(`shophouse_${c}`, [1, 5, 21, 25][i]!, 23));
  colours.forEach((c, i) => m.place(`shophouse_${c}`, [1, 5, 21, 25][i]!, 32));

  for (const [x, y] of [
    [9, 23],
    [19, 22],
    [9, 29],
    [19, 29],
  ] as const)
    m.place('cafe_table', x, y);
  for (const y of [13, 20, 31]) {
    m.place('lantern_post', 11, y);
    m.place('lantern_post', 18, y);
  }
  m.place('planter', 1, 20);
  m.place('planter', 27, 20);
  m.place('cat', 24, 39);

  stationFront(m);
  m.place('mall_red', 1, 38);
  return m.build();
}
