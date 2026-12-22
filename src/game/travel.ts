// Choosing where to go: which stations are destinations, which are open, and the route there.
import { TICKS_PER_MINUTE } from '../sim/clock';
import type { Route } from '../sim/transit/routing';
import type { World } from '../sim/world';

export interface Destination {
  station: string;
  district: string;
  /** Districts without a map yet are shown on the MRT map but cannot be visited. */
  open: boolean;
  route: Route;
}

/** Every district the player could travel to from a station, in the order the lines run. */
export function destinations(
  world: World,
  from: string,
  isOpen: (district: string) => boolean,
): Destination[] {
  const seen = new Set([from]);
  const out: Destination[] = [];
  for (const line of world.mrt.net.lines)
    for (const station of line.stops) {
      if (seen.has(station)) continue;
      seen.add(station);
      const district = world.mrt.districtOf(station);
      const route = district ? world.route(from, station) : null;
      if (district && route) out.push({ station, district, open: isOpen(district), route });
    }
  return out;
}

/** The stations a train passes, with the line it leaves each one on (a change repeats none). */
export function rideStops(route: Route): { station: string; line: string }[] {
  const out: { station: string; line: string }[] = [];
  route.legs.forEach((leg, i) => {
    const last = i === route.legs.length - 1;
    leg.stops.forEach((station, j) => {
      if (j === leg.stops.length - 1 && !last) return; // the next leg starts at this station
      out.push({ station, line: leg.line });
    });
  });
  return out;
}

/** Seconds of animation for a ride: longer trips take a little longer (PRD: 2 to 4 seconds). */
export function rideSeconds(route: Route): number {
  return Math.min(4, 2 + 0.4 * (rideStops(route).length - 1));
}

export const rideTicks = (route: Route) => Math.round(route.minutes * TICKS_PER_MINUTE);
