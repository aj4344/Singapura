// The arrival hall: the airfield through tall windows, indoor greenery, and the way down to
// the train.
import { MapBuilder } from '../lib/map-builder';

export default function changiAirport() {
  const m = new MapBuilder('changi_airport', 20, 34, 'airport_floor');
  for (let x = 0; x < 20; x += 4) m.place('airport_window', x, 0);
  m.fill('red_carpet', 8, 8, 3, 20);
  m.fill('deck', 0, 16, 7, 6);
  m.fill('deck', 13, 16, 7, 6);
  m.place('luggage_belt', 2, 5);
  m.place('luggage_belt', 14, 5);
  m.place('info_counter', 8, 12);
  m.place('indoor_garden', 2, 16);
  m.place('indoor_garden', 15, 16);
  m.place('palm', 0, 18);
  m.place('palm', 19, 18);
  for (const x of [2, 15]) {
    m.place('seat_row', x, 23);
    m.place('seat_row', x, 26);
  }
  m.place('planter', 0, 11);
  m.place('planter', 18, 11);
  m.place('bin', 6, 28);
  m.place('mrt_entrance', 8, 28);
  return m.build();
}
