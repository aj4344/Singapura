// Orchard: a tree-lined shopping street with covered walkways, an underpass and the year-end
// decorations.
import { MapBuilder } from '../lib/map-builder';
import { stationFront, walkway } from '../lib/street';

export default function orchard() {
  const m = new MapBuilder('orchard', 30, 48, 'pave');
  m.fill('plaza', 8, 0, 14, 41);
  m.block(0, 0, 30, 2);

  const malls = ['mall_teal', 'mall_orchid', 'mall_red'];
  [2, 14, 26].forEach((y, i) => {
    m.place(malls[i]!, 0, y);
    m.place(malls[(i + 1) % 3]!, 23, y);
  });
  for (const y of [3, 9, 15, 21, 27, 33]) {
    m.place('tree_small', 8, y);
    m.place('tree_small', 20, y);
  }
  for (const y of [10, 22, 34]) m.place('festive_tree', 13, y);
  for (const y of [2, 14, 26]) m.place('arch_yearend', 12, y);

  walkway(m, 8, [1, 7, 21, 28]);
  walkway(m, 20, [1, 7, 21, 28]);
  walkway(m, 32, [1, 7, 21, 28]);

  m.place('bench', 10, 16);
  m.place('planter', 1, 35);
  m.place('underpass', 22, 38);
  m.place('bin', 6, 40);

  stationFront(m);
  return m.build();
}
