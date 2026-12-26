// Little India: the temple tower, bright shophouses, garland stalls and festive arches.
import { MapBuilder } from '../lib/map-builder';
import { stationFront } from '../lib/street';

export default function littleIndia() {
  const m = new MapBuilder('little_india', 30, 48, 'pave');
  m.fill('mosaic', 11, 6, 7, 35);
  m.block(0, 0, 30, 2);
  m.place('hindu_temple', 12, 0);
  for (const x of [1, 5, 9, 19, 23, 27]) m.place('tree_small', x, 2);

  const colours = ['orchid', 'kaya', 'teal', 'pink', 'mint', 'red'];
  let n = 0;
  for (const y of [8, 18, 28])
    for (const x of [1, 5, 21, 25]) m.place(`shophouse_${colours[n++ % colours.length]}`, x, y);

  for (const y of [8, 18, 28, 37]) m.place('arch_deepavali', 12, y);
  m.place('garland_stall', 9, 13);
  m.place('garland_stall', 18, 13);
  m.place('garland_stall', 9, 23);
  m.place('market_stall_teal', 17, 23);

  for (const x of [6, 22]) {
    m.place('tree_rain', x - 2, 36);
    m.place('bench', x + 2, 33);
  }
  m.place('planter', 1, 34);
  m.place('planter', 27, 34);
  m.place('bicycle', 25, 40);

  stationFront(m);
  return m.build();
}
