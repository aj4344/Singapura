// Parse raw JSON content into a typed bundle and check every cross-reference.
// Used by tools/validate-content.ts, the unit tests, the headless runner and the game.
import type { z } from 'zod';
import {
  CardsFileSchema,
  DialogueSchema,
  DistrictSchema,
  MrtSchema,
  PsychologyFileSchema,
  ResidentSchema,
  SpotsFileSchema,
  StringTreeSchema,
  TiledMapSchema,
} from './schemas';
import type {
  Condition,
  ContentBundle,
  Dialogue,
  DistrictBundle,
  Resident,
  Spot,
  StringTree,
  TiledMap,
} from './types';

export interface RawDistrictFiles {
  district: unknown;
  spots: unknown;
  map?: unknown;
}

/** Raw parsed JSON keyed by file stem (districts keyed by folder name). */
export interface RawContent {
  districts: Record<string, RawDistrictFiles>;
  residents: Record<string, unknown>;
  dialogues: Record<string, unknown>;
  cards: unknown;
  mrt: unknown;
  psychology: unknown;
  strings: unknown;
}

export interface ParseResult {
  bundle: ContentBundle | null;
  maps: Record<string, TiledMap>;
  errors: string[];
}

function check<T>(schema: z.ZodType<T>, value: unknown, where: string, errors: string[]): T | null {
  const res = schema.safeParse(value);
  if (res.success) return res.data;
  for (const issue of res.error.issues) {
    errors.push(`${where}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  return null;
}

/** Parse every file against its schema, then run cross-reference checks. */
export function parseContent(
  raw: RawContent,
  opts: { iconKeys?: ReadonlySet<string> } = {},
): ParseResult {
  const errors: string[] = [];
  const maps: Record<string, TiledMap> = {};

  const districts: Record<string, DistrictBundle> = {};
  for (const [folder, files] of Object.entries(raw.districts)) {
    const meta = check(DistrictSchema, files.district, `districts/${folder}/district.json`, errors);
    const spots = check(SpotsFileSchema, files.spots, `districts/${folder}/spots.json`, errors);
    if (files.map !== undefined) {
      const map = check(TiledMapSchema, files.map, `districts/${folder}/map.json`, errors);
      if (map) maps[folder] = map;
    }
    if (meta && spots) {
      if (meta.id !== folder)
        errors.push(`districts/${folder}: id "${meta.id}" must match folder name`);
      districts[folder] = { meta, spots };
    }
  }

  const residents: Resident[] = [];
  for (const [stem, value] of Object.entries(raw.residents)) {
    const r = check(ResidentSchema, value, `residents/${stem}.json`, errors);
    if (r) {
      if (r.id !== stem) errors.push(`residents/${stem}.json: id "${r.id}" must match file name`);
      residents.push(r);
    }
  }
  residents.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const dialogues: Record<string, Dialogue> = {};
  for (const [stem, value] of Object.entries(raw.dialogues)) {
    const d = check(DialogueSchema, value, `dialogue/${stem}.json`, errors);
    if (d) {
      if (d.id !== stem) errors.push(`dialogue/${stem}.json: id "${d.id}" must match file name`);
      dialogues[d.id] = d;
    }
  }

  const cardsFile = check(CardsFileSchema, raw.cards, 'culture/cards.json', errors);
  const mrt = check(MrtSchema, raw.mrt, 'transit/mrt.json', errors);
  const psychology = check(
    PsychologyFileSchema,
    raw.psychology,
    'psychology/residents.json',
    errors,
  );
  const strings = check(
    StringTreeSchema,
    raw.strings,
    'strings/en.json',
    errors,
  ) as StringTree | null;

  if (!cardsFile || !mrt || !psychology || !strings) {
    return { bundle: null, maps, errors };
  }

  const bundle: ContentBundle = {
    districts,
    residents,
    dialogues,
    cards: cardsFile.cards,
    mrt,
    psychology,
    strings,
  };
  errors.push(...crossReference(bundle, maps, opts));
  return { bundle, maps, errors };
}

function duplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dup.add(id);
    seen.add(id);
  }
  return [...dup];
}

function minutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Every reference between content files must resolve. Returns human-readable errors. */
export function crossReference(
  b: ContentBundle,
  maps: Record<string, TiledMap> = {},
  opts: { iconKeys?: ReadonlySet<string> } = {},
): string[] {
  const errors: string[] = [];
  const err = (msg: string) => errors.push(msg);

  const residentIds = new Set(b.residents.map((r) => r.id));
  const cardIds = new Set(b.cards.map((c) => c.id));
  const districtIds = new Set(Object.keys(b.districts));
  const stationIds = new Set(b.mrt.stations.map((s) => s.id));
  const spotIndex = new Map<string, Map<string, Spot>>();
  for (const [id, d] of Object.entries(b.districts)) {
    spotIndex.set(id, new Map(d.spots.map((s) => [s.id, s])));
  }
  const hasSpot = (district: string, spot: string) => spotIndex.get(district)?.has(spot) ?? false;

  for (const dup of duplicates(b.residents.map((r) => r.id))) err(`duplicate resident id ${dup}`);
  for (const dup of duplicates(b.cards.map((c) => c.id))) err(`duplicate card id ${dup}`);
  for (const dup of duplicates(b.mrt.stations.map((s) => s.id))) err(`duplicate station id ${dup}`);

  // Districts, spots and maps
  for (const [id, d] of Object.entries(b.districts)) {
    const where = `districts/${id}`;
    for (const dup of duplicates(d.spots.map((s) => s.id)))
      err(`${where}/spots.json: duplicate spot ${dup}`);
    for (const s of d.spots) {
      if (s.x >= d.meta.size.w || s.y >= d.meta.size.h) {
        err(
          `${where}/spots.json: spot ${s.id} (${s.x},${s.y}) is outside the ${d.meta.size.w}x${d.meta.size.h} map`,
        );
      }
    }
    if (!hasSpot(id, d.meta.spawn))
      err(`${where}/district.json: spawn spot "${d.meta.spawn}" not in spots.json`);
    if (!hasSpot(id, d.meta.stationSpot))
      err(`${where}/district.json: stationSpot "${d.meta.stationSpot}" not in spots.json`);
    const station = b.mrt.stations.find((s) => s.id === d.meta.station);
    if (!station)
      err(`${where}/district.json: station "${d.meta.station}" not in transit/mrt.json`);
    else if (station.district !== id)
      err(
        `${where}/district.json: station "${station.id}" belongs to district "${station.district}"`,
      );

    const intro = d.meta.intro;
    if (intro) {
      if (!hasSpot(id, intro.start))
        err(`${where}/district.json: intro start "${intro.start}" not in spots.json`);
      for (const who of [intro.greeter, intro.guide])
        if (!residentIds.has(who)) err(`${where}/district.json: intro "${who}" is not a resident`);
      if (!districtIds.has(intro.nextDistrict))
        err(`${where}/district.json: intro nextDistrict "${intro.nextDistrict}" missing`);
    }

    const h = d.meta.places.hawker;
    if (h) {
      for (const spot of [h.entry, h.trayReturn, h.waitSpot, ...h.seats]) {
        if (!hasSpot(id, spot))
          err(`${where}/district.json: hawker spot "${spot}" not in spots.json`);
      }
      for (const dup of duplicates(h.stalls.map((s) => s.id)))
        err(`${where}: duplicate stall ${dup}`);
      for (const stall of h.stalls) {
        if (!residentIds.has(stall.operator))
          err(`${where}: stall ${stall.id} operator "${stall.operator}" is not a resident`);
        for (const spot of [stall.cookSpot, ...stall.queueSpots]) {
          if (!hasSpot(id, spot))
            err(`${where}: stall ${stall.id} spot "${spot}" not in spots.json`);
        }
      }
    }

    const map = maps[id];
    if (map) {
      if (map.width !== d.meta.size.w || map.height !== d.meta.size.h) {
        err(
          `${where}/map.json: size ${map.width}x${map.height} != district size ${d.meta.size.w}x${d.meta.size.h}`,
        );
      }
      for (const name of ['ground', 'collision']) {
        const layer = map.layers.find((l) => l.name === name);
        if (!layer || layer.type !== 'tilelayer')
          err(`${where}/map.json: missing tile layer "${name}"`);
        else if (layer.data.length !== map.width * map.height)
          err(`${where}/map.json: layer ${name} has wrong length`);
      }
      for (const name of ['objects', 'spots']) {
        const layer = map.layers.find((l) => l.name === name);
        if (!layer || layer.type !== 'objectgroup')
          err(`${where}/map.json: missing object layer "${name}"`);
      }
      const spotLayer = map.layers.find((l) => l.name === 'spots');
      if (spotLayer && spotLayer.type === 'objectgroup') {
        const mapSpots = new Set(spotLayer.objects.map((o) => o.name));
        for (const s of d.spots)
          if (!mapSpots.has(s.id))
            err(`${where}/map.json: spots layer is missing ${s.id} (re-run npm run maps)`);
        if (mapSpots.size !== d.spots.length)
          err(`${where}/map.json: spots layer and spots.json differ (re-run npm run maps)`);
      }
      const collision = map.layers.find((l) => l.name === 'collision');
      if (collision && collision.type === 'tilelayer') {
        for (const s of d.spots) {
          if ((collision.data[s.y * map.width + s.x] ?? 0) !== 0)
            err(`${where}: spot ${s.id} is on a blocked tile`);
        }
      }
    }
  }

  if (Object.values(b.districts).filter((d) => d.meta.intro).length !== 1)
    err('districts: exactly one district must have an intro (new games start there)');

  // MRT
  for (const line of b.mrt.lines) {
    for (const stop of line.stops) {
      if (!stationIds.has(stop))
        err(`transit/mrt.json: line ${line.id} stop "${stop}" is not a station`);
    }
  }
  for (const s of b.mrt.stations) {
    if (s.district !== null && !districtIds.has(s.district))
      err(`transit/mrt.json: station ${s.id} district "${s.district}" missing`);
    if (!b.mrt.lines.some((l) => l.stops.includes(s.id)))
      err(`transit/mrt.json: station ${s.id} is on no line`);
  }

  // Psychology
  const psychIds = new Set(b.psychology.map((p) => p.id));
  for (const dup of duplicates(b.psychology.map((p) => p.id)))
    err(`psychology/residents.json: duplicate ${dup}`);

  // Residents
  for (const r of b.residents) {
    const where = `residents/${r.id}.json`;
    if (!b.dialogues[r.dialogueId])
      err(`${where}: dialogueId "${r.dialogueId}" has no dialogue file`);
    if (!psychIds.has(r.psychologyId))
      err(`${where}: psychologyId "${r.psychologyId}" not in psychology/residents.json`);
    if (!districtIds.has(r.homeDistrict)) err(`${where}: homeDistrict "${r.homeDistrict}" missing`);
    else if (!hasSpot(r.homeDistrict, r.homeSpot))
      err(`${where}: homeSpot "${r.homeSpot}" not in ${r.homeDistrict}`);
    for (const day of ['weekday', 'weekend'] as const) {
      const entries = r.schedule[day];
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        const at = `${where}: ${day}[${i}] ${e.time}`;
        if (i > 0 && minutes(e.time) <= minutes(entries[i - 1]!.time))
          err(`${at}: entries must be in increasing time order`);
        if (!districtIds.has(e.district)) {
          err(`${at}: district "${e.district}" missing`);
          continue;
        }
        if (!hasSpot(e.district, e.spot)) err(`${at}: spot "${e.spot}" not in ${e.district}`);
        const hawker = b.districts[e.district]?.meta.places.hawker;
        if (e.activity === 'meal') {
          if (!hawker) err(`${at}: meal in ${e.district}, which has no hawker centre`);
          else if (e.spot !== hawker.entry)
            err(`${at}: meal spot must be the hawker entry "${hawker.entry}"`);
        }
        if (e.options?.stall && !hawker?.stalls.some((s) => s.id === e.options?.stall)) {
          err(`${at}: stall "${e.options.stall}" not in ${e.district}`);
        }
        for (const spot of e.options?.route ?? []) {
          if (!hasSpot(e.district, spot)) err(`${at}: route spot "${spot}" not in ${e.district}`);
        }
        if ((e.activity === 'jog' || e.activity === 'stroll') && !e.options?.route) {
          err(`${at}: ${e.activity} needs options.route`);
        }
      }
    }
  }
  for (const p of b.psychology) {
    if (!b.residents.some((r) => r.psychologyId === p.id))
      err(`psychology/residents.json: ${p.id} is not used by any resident`);
  }

  // Dialogue
  const checkCond = (cond: Condition | undefined, where: string) => {
    if (!cond) return;
    for (const c of [...(cond.hasCards ?? []), ...(cond.lacksCards ?? [])]) {
      if (!cardIds.has(c)) err(`${where}: condition card "${c}" missing`);
    }
    for (const d of cond.district ?? [])
      if (!districtIds.has(d)) err(`${where}: condition district "${d}" missing`);
  };
  for (const d of Object.values(b.dialogues)) {
    const where = `dialogue/${d.id}.json`;
    if (!b.residents.some((r) => r.dialogueId === d.id)) err(`${where}: not used by any resident`);
    const nodeIds = new Set(Object.keys(d.nodes));
    const target = (next: string) => next === 'end' || nodeIds.has(next);
    for (const s of d.start) {
      if (!nodeIds.has(s.node)) err(`${where}: start node "${s.node}" missing`);
      checkCond(s.if, `${where}: start`);
    }
    if (d.start[d.start.length - 1]?.if)
      err(`${where}: the last start entry must have no condition (fallback)`);
    for (const [nid, node] of Object.entries(d.nodes)) {
      if (node.next && !target(node.next)) err(`${where}: node ${nid} next "${node.next}" missing`);
      if (node.next && node.choices) err(`${where}: node ${nid} has both next and choices`);
      if (node.unlock && !cardIds.has(node.unlock))
        err(`${where}: node ${nid} unlocks unknown card "${node.unlock}"`);
      for (const line of node.lines)
        if (typeof line !== 'string') checkCond(line.if, `${where}: node ${nid}`);
      if (node.lines.every((l) => typeof l !== 'string'))
        err(`${where}: node ${nid} needs at least one unconditional line`);
      for (const c of node.choices ?? []) {
        if (!target(c.next)) err(`${where}: node ${nid} choice "${c.text}" -> "${c.next}" missing`);
        checkCond(c.if, `${where}: node ${nid} choice`);
      }
      if (node.choices && node.choices.every((c) => c.if))
        err(`${where}: node ${nid} needs at least one unconditional choice`);
    }
  }

  // Cards
  for (const c of b.cards) {
    const where = `culture/cards.json: ${c.id}`;
    if (!districtIds.has(c.district)) err(`${where}: district "${c.district}" missing`);
    const teacher = b.residents.find((r) => r.id === c.taughtBy);
    if (!teacher) err(`${where}: taughtBy "${c.taughtBy}" is not a resident`);
    else {
      const d = b.dialogues[teacher.dialogueId];
      if (d && !Object.values(d.nodes).some((n) => n.unlock === c.id)) {
        err(`${where}: taughtBy ${c.taughtBy}, but their dialogue never unlocks it`);
      }
    }
    if (opts.iconKeys && !opts.iconKeys.has(c.icon))
      err(`${where}: icon "${c.icon}" is not defined in src/art`);
  }
  const unreachable = b.cards.filter((c) => !reachableCards(b).has(c.id));
  for (const c of unreachable)
    err(`culture/cards.json: ${c.id} is not reachable through any dialogue path`);

  return errors;
}

/**
 * Cards the player can collect through some sequence of conversations. Conditions on time,
 * weather, district, weekday and "met" can all be satisfied eventually, so they pass; hasCards
 * gates are honoured by iterating to a fixpoint.
 */
export function reachableCards(b: ContentBundle): Set<string> {
  const collected = new Set<string>();
  const passes = (cond?: Condition) =>
    !cond?.hasCards || cond.hasCards.every((c) => collected.has(c));
  let changed = true;
  while (changed) {
    changed = false;
    for (const d of Object.values(b.dialogues)) {
      const queue = d.start.filter((s) => passes(s.if)).map((s) => s.node);
      const seen = new Set<string>();
      while (queue.length > 0) {
        const id = queue.shift()!;
        if (seen.has(id) || id === 'end') continue;
        seen.add(id);
        const node = d.nodes[id];
        if (!node) continue;
        if (node.unlock && !collected.has(node.unlock)) {
          collected.add(node.unlock);
          changed = true;
        }
        if (node.next) queue.push(node.next);
        for (const c of node.choices ?? []) if (passes(c.if)) queue.push(c.next);
      }
    }
  }
  return collected;
}
