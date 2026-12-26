// Pieces every district map shares: the road and station entrance along the bottom edge.
import type { MapBuilder } from './map-builder';

/** Bottom four rows: pavement, station entrance, road. The station spot is at (14, 44). */
export function stationFront(m: MapBuilder): void {
  m.fill('pave', 0, 41, m.w, 5);
  m.fill('road_line_h', 0, 46, m.w, 1);
  m.fill('road', 0, 47, m.w, 1);
  m.fill('zebra_h', 12, 46, 5, 2);
  m.block(0, 46, m.w, 2);
  m.place('mrt_entrance', 13, 42);
  m.place('bus_stop', 3, 44);
  m.place('lamp_post', 8, 42);
  m.place('lamp_post', 20, 42);
}

/** A covered walkway: a roof over row y with posts along the row above. */
export function walkway(m: MapBuilder, y: number, posts: readonly number[]): void {
  m.fill('walkway', 0, y, m.w, 1);
  m.roof('roof_walk', 1, y, m.w - 2);
  for (const x of posts) m.place('walkway_post', x, y - 1);
}
