// Changi Airport arrival hall, where every new game begins (PRD §2). South to north: the way in
// from the gates, the baggage belt, the welcome point, an indoor garden, then the MRT gates
// under a wall of windows (tall enough that the HUD never covers the gates).
import { MapBuilder, type MapFiles } from './lib';

const W = 20;
const H = 37;

export function changiAirport(): MapFiles {
  const m = new MapBuilder('changi_airport', W, H, 'airport_floor');

  // ---------------------------------------------------------------- the way through the hall
  m.fill(9, 8, 3, 5, 'plaza');
  m.fill(9, 20, 3, 15, 'plaza');
  m.fill(4, 12, 12, 1, 'plaza').fill(4, 20, 12, 1, 'plaza');
  m.fill(4, 13, 1, 7, 'plaza').fill(15, 13, 1, 7, 'plaza');
  m.fill(9, 35, 3, 1, 'mosaic');

  // ---------------------------------------------------------------- MRT station
  m.fill(7, 6, 7, 3, 'peranakan');
  m.decor('mrt_entrance', 9, 4);
  m.spot('station', 10, 6, 'station');
  m.spot('station_exit', 10, 7, 'spawn');
  // A wide gate in the middle: easy to walk through with the arrow keys.
  for (const x of [6, 8, 12, 14]) m.decor('fare_gate', x, 8);
  m.decor('ticket_machine', 4, 5);
  m.decor('ticket_machine', 14, 5);
  m.decor('planter', 2, 6).decor('planter', 16, 6);

  // ---------------------------------------------------------------- indoor garden
  m.decor('indoor_garden', 7, 13);
  m.spot('garden_view', 10, 19, 'poi', { facing: 'up' });
  m.decor('bush', 2, 13).decor('bush', 17, 13);
  m.decor('palm', 2, 10).decor('palm', 17, 10);
  m.fill(1, 14, 3, 5, 'hall_carpet').fill(16, 14, 3, 5, 'hall_carpet');
  m.decor('hall_seats', 1, 15).decor('hall_seats', 16, 15);
  m.spot('hall_seat_1', 2, 15, 'bench', { facing: 'down' });
  m.spot('hall_seat_2', 17, 15, 'bench', { facing: 'down' });
  m.decor('traveller_c', 3, 14).decor('luggage_teal', 3, 16);
  m.decor('traveller_d', 16, 14).decor('luggage_kaya', 16, 16);

  // ---------------------------------------------------------------- welcome point
  m.decor('flight_board', 3, 21);
  m.spot('board_view', 5, 25, 'poi', { facing: 'up' });
  m.decor('traveller_b', 4, 23).decor('luggage_red', 3, 24);
  m.decor('info_desk', 14, 23);
  m.spot('info_desk', 15, 23, 'work', { facing: 'down' });
  m.spot('greet', 10, 25, 'work', { facing: 'down' });
  m.decor('planter', 1, 20).decor('planter', 17, 20);

  // ---------------------------------------------------------------- baggage belt
  m.decor('carousel', 1, 28);
  m.decor('traveller_a', 6, 28);
  m.decor('trolley_row', 16, 27).decor('trolley_row', 16, 29);
  m.decor('traveller_e', 14, 30).decor('luggage_teal', 13, 32);
  m.decor('bin', 18, 25);
  m.decor('planter', 1, 34).decor('planter', 17, 34);
  m.decor('palm', 4, 32).decor('palm', 15, 32);
  m.decor('arrival_posts', 8, 33);
  m.spot('arrival', 10, 30, 'poi', { facing: 'up' });

  // ---------------------------------------------------------------- walls
  m.fill(1, 0, W - 2, 4, 'glass_wall')
    .fill(1, 4, W - 2, 1, 'glass_ledge')
    .block(0, 0, W, 5);
  m.fill(0, 0, 1, H, 'hall_wall').block(0, 0, 1, H);
  m.fill(W - 1, 0, 1, H, 'hall_wall').block(W - 1, 0, 1, H);
  m.fill(0, H - 1, W, 1, 'hall_wall').block(0, H - 1, W, 1);
  m.fill(9, H - 1, 3, 1, 'mosaic');
  return m.export();
}
