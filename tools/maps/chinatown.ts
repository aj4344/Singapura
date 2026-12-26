// Chinatown: the temple at the head of the street, shophouses with five-foot ways on both
// sides, market stalls down the middle and lanterns.
import { MapBuilder } from '../lib/map-builder';
import { stationFront } from '../lib/street';

export default function chinatown() {
  const m = new MapBuilder('chinatown', 30, 48, 'pave2');
  m.fill('brick', 10, 5, 10, 36);
  m.block(0, 0, 30, 1);
  m.place('chinese_temple', 12, 0);
  for (const x of [1, 5, 9, 19, 23, 27]) m.place('tree_small', x, 1);

  const colours = ['red', 'teal', 'kaya', 'pink', 'mint', 'orchid'];
  let n = 0;
  for (const y of [7, 17, 27, 36])
    for (const x of [1, 5, 21, 25]) m.place(`shophouse_${colours[n++ % colours.length]}`, x, y);

  for (const y of [12, 22, 32]) {
    m.place('market_stall_red', 11, y);
    m.place('market_stall_teal', 16, y);
  }
  for (const y of [9, 19, 29]) {
    m.place('lantern_post', 9, y);
    m.place('lantern_post', 20, y);
  }
  m.place('lantern_post', 11, 3);
  m.place('lantern_post', 18, 3);
  m.place('bench', 8, 34);
  m.place('bin', 29, 40);
  m.place('cat', 4, 33);

  stationFront(m);
  return m.build();
}
