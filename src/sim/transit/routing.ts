// Fastest route between two stations, including transfers (PRD §3.1). Dijkstra over
// (station, line) states: riding one stop costs minutesPerStop, changing line costs
// transferMinutes, and boarding the first train costs waitMinutes.
import type { MrtModel } from './mrt';

export interface RouteLeg {
  line: string;
  /** Stations visited on this leg, boarding station first. */
  stops: string[];
}

export interface Route {
  from: string;
  to: string;
  legs: RouteLeg[];
  minutes: number;
  transfers: string[];
}

interface Node {
  station: string;
  line: string;
}

const key = (n: Node) => `${n.station}@${n.line}`;

export function findRoute(mrt: MrtModel, from: string, to: string): Route | null {
  const { timing, lines } = mrt.net;
  if (from === to) return { from, to, legs: [], minutes: 0, transfers: [] };
  if (!mrt.linesAt.has(from) || !mrt.linesAt.has(to)) return null;

  const dist = new Map<string, number>();
  const prev = new Map<string, Node | null>();
  const nodes = new Map<string, Node>();
  const open: Node[] = [];
  for (const line of mrt.linesAt.get(from) ?? []) {
    const n = { station: from, line };
    dist.set(key(n), timing.waitMinutes);
    prev.set(key(n), null);
    nodes.set(key(n), n);
    open.push(n);
  }

  let goal: Node | null = null;
  while (open.length > 0) {
    // deterministic pick: lowest distance, then lexical key
    open.sort((a, b) => dist.get(key(a))! - dist.get(key(b))! || (key(a) < key(b) ? -1 : 1));
    const cur = open.shift()!;
    const d = dist.get(key(cur))!;
    if (cur.station === to) {
      goal = cur;
      break;
    }
    const edges: [Node, number][] = [];
    const line = lines.find((l) => l.id === cur.line)!;
    const i = line.stops.indexOf(cur.station);
    for (const j of [i - 1, i + 1]) {
      const stop = line.stops[j];
      if (stop) edges.push([{ station: stop, line: cur.line }, timing.minutesPerStop]);
    }
    for (const other of mrt.linesAt.get(cur.station) ?? []) {
      if (other !== cur.line)
        edges.push([{ station: cur.station, line: other }, timing.transferMinutes]);
    }
    for (const [n, cost] of edges) {
      const k = key(n);
      const nd = d + cost;
      if (nd < (dist.get(k) ?? Infinity)) {
        dist.set(k, nd);
        prev.set(k, cur);
        nodes.set(k, n);
        if (!open.some((o) => key(o) === k)) open.push(n);
      }
    }
  }
  if (!goal) return null;

  const chain: Node[] = [];
  for (let n: Node | null = goal; n; n = prev.get(key(n)) ?? null) chain.push(n);
  chain.reverse();
  const legs: RouteLeg[] = [];
  const transfers: string[] = [];
  for (const n of chain) {
    const last = legs[legs.length - 1];
    if (!last || last.line !== n.line) {
      if (last) transfers.push(n.station);
      legs.push({ line: n.line, stops: [n.station] });
    } else if (last.stops[last.stops.length - 1] !== n.station) {
      last.stops.push(n.station);
    }
  }
  return { from, to, legs, minutes: dist.get(key(goal))!, transfers };
}
