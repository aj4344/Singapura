// Getting around: destinations, the ride, the first minutes, and the city moving on meanwhile.
import { describe, expect, it } from 'vitest';
import { Onboarding } from '../../src/game/onboarding';
import { GameSession } from '../../src/game/session';
import { destinations, rideSeconds, rideStops, rideTicks } from '../../src/game/travel';
import { measureLine } from '../../src/art/font';
import { loadStrings, t } from '../../src/i18n';
import { MRT_UI_COLOURS } from '../../src/art/palette';
import { parseContent } from '../../src/shared/content';
import { NavGrid } from '../../src/sim';
import { parseTime, tickAt, TICKS_PER_MINUTE } from '../../src/sim/clock';
import { loadRawContent } from '../../tools/lib/load-content';

const { bundle, maps } = parseContent(loadRawContent({ maps: true }));
const isOpen = (d: string) => d in maps;
const newGame = (seed = 'trip') => new GameSession(bundle!, seed);

describe('destinations', () => {
  const { world } = newGame().sim;

  it('offers every other district once from anywhere, never the one you are in', () => {
    const all = Object.keys(bundle!.districts).sort();
    for (const d of all) {
      const from = world.district(d).station;
      const there = destinations(world, from, isOpen).map((x) => x.district);
      expect([...there, d].sort()).toEqual(all);
    }
  });

  it('opens only districts that have a map', () => {
    const open = destinations(world, 'teck_lim', isOpen).filter((d) => d.open);
    expect(open.map((d) => d.district)).toEqual(['changi_airport']);
  });

  it('lists the stops of a ride in order, with each change once', () => {
    const route = world.route('changi_airport', 'little_india')!;
    expect(route.transfers).toEqual(['city_hall', 'dhoby_ghaut']);
    expect(rideStops(route)).toEqual([
      { station: 'changi_airport', line: 'ew' },
      { station: 'teck_lim', line: 'ew' },
      { station: 'bugis', line: 'ew' },
      { station: 'city_hall', line: 'ns' },
      { station: 'dhoby_ghaut', line: 'ne' },
      { station: 'little_india', line: 'ne' },
    ]);
  });

  it('takes two to four seconds, whatever the distance (PRD §3.1)', () => {
    for (const a of bundle!.mrt.stations)
      for (const b of bundle!.mrt.stations) {
        if (a.id === b.id) continue;
        const s = rideSeconds(world.route(a.id, b.id)!);
        expect(s).toBeGreaterThanOrEqual(2);
        expect(s).toBeLessThanOrEqual(4);
      }
  });

  it('has announcements that fit the panel at the bottom of the ride', () => {
    loadStrings(bundle!.strings);
    const texts = [
      ...bundle!.mrt.lines.map((l) => t('transit.change', { line: l.name })),
      ...bundle!.mrt.stations.map((s) => t('transit.next', { station: s.name })),
    ];
    expect(texts[0]).toContain(bundle!.mrt.lines[0]!.name);
    for (const text of texts) expect(measureLine(text, 2), text).toBeLessThanOrEqual(250);
  });

  it('draws the lines in the three allowed map colours', () => {
    expect(bundle!.mrt.lines.map((l) => l.colour).sort()).toEqual([...MRT_UI_COLOURS].sort());
  });
});

describe('riding the train', () => {
  it('moves the clock by the length of the trip, with no district on screen', () => {
    const s = newGame();
    s.sim.commands.attachGrid('teck_lim', NavGrid.fromTiled(maps.teck_lim!));
    s.sim.commands.setActiveDistrict('teck_lim');
    const route = s.sim.world.route('teck_lim', 'changi_airport')!;
    const from = s.sim.state.minute;
    s.boardTrain();
    expect(s.sim.state.activeDistrict).toBeNull();
    s.fastForward(rideTicks(route));
    expect(s.sim.state.minute - from).toBeCloseTo(route.minutes);
  });

  it('gives the same city whether or not the ride is run in small pieces', () => {
    const [a, b] = [newGame(), newGame()];
    a.boardTrain();
    b.boardTrain();
    a.fastForward(600);
    for (let i = 0; i < 60; i++) b.fastForward(10);
    expect(JSON.stringify(a.sim.state)).toBe(JSON.stringify(b.sim.state));
  });

  it('leaves everyone on walkable ground after many trips back and forth', () => {
    const s = newGame('commute');
    const grids = Object.fromEntries(
      ['teck_lim', 'changi_airport'].map((d) => [d, NavGrid.fromTiled(maps[d]!)]),
    );
    for (let trip = 0; trip < 60; trip++) {
      const d = trip % 2 ? 'teck_lim' : 'changi_airport';
      s.sim.commands.attachGrid(d, grids[d]!);
      s.sim.commands.setActiveDistrict(d);
      for (let i = 0; i < 40 * TICKS_PER_MINUTE; i++) {
        s.sim.step();
        for (const r of Object.values(s.sim.state.residents))
          if (r.district === d && !r.hidden && !grids[d]!.walkableAt(r.x, r.y))
            throw new Error(`${r.id} is inside a wall in ${d} (${r.x}, ${r.y})`);
      }
      s.boardTrain();
      s.fastForward(5 * TICKS_PER_MINUTE);
    }
    expect(s.sim.state.summary.traysReturned).toBeGreaterThan(20);
  });

  it('commuters leave from and come back to the station doors', () => {
    const { sim } = newGame('rush-hour');
    sim.commands.attachGrid('teck_lim', NavGrid.fromTiled(maps.teck_lim!));
    sim.commands.setActiveDistrict('teck_lim');
    const { x, y } = sim.world.district('teck_lim').stationSpot;
    const trips: string[] = [];
    sim.onEvent((e) => {
      const leaves = e.type === 'depart' && e.from === 'teck_lim';
      const returns = e.type === 'arrive' && e.district === 'teck_lim';
      if (!leaves && !returns) return;
      const r = sim.state.residents[e.resident]!;
      expect({ who: r.id, x: r.x, y: r.y }).toEqual({ who: r.id, x, y });
      trips.push(`${e.type} ${e.resident}`);
    });
    sim.run(tickAt(0, parseTime('20:00')) - sim.state.tick);
    for (const id of ['aisyah', 'marcus', 'mdm_chua', 'nadia', 'wei_jie'])
      expect(trips.filter((t) => t.endsWith(id))).toEqual([`depart ${id}`, `arrive ${id}`]);
  });
});

describe('the first minutes', () => {
  const plan = {
    district: 'changi_airport',
    greeter: 'devi',
    nextDistrict: 'teck_lim',
    guide: 'faizal',
  };
  const met = (...ids: string[]) => new Set(ids);

  it('suggests walking, saying hello, the book, the train, then the guide', () => {
    const o = new Onboarding(plan);
    expect(o.step('changi_airport', met())).toBe('move');
    o.moved = true;
    expect(o.step('changi_airport', met())).toBe('greet');
    expect(o.step('changi_airport', met('devi'))).toBe('book');
    o.openedBook = true;
    expect(o.step('changi_airport', met('devi'))).toBe('train');
    expect(o.step('teck_lim', met('devi'))).toBe('guide');
    expect(o.step('teck_lim', met('devi', 'uncle_tan'))).toBeNull();
    expect(o.step('changi_airport', met('devi', 'uncle_tan'))).toBeNull();
  });

  it('holds the city still at the airport until the first train, and only then', () => {
    const s = newGame();
    s.onboarding = new Onboarding(plan);
    s.holdTime = s.onboarding.holdsTime('changi_airport');
    const tick = s.sim.state.tick;
    for (let i = 0; i < 600; i++) s.update(1 / 60);
    expect(s.sim.state.tick).toBe(tick);
    s.boardTrain();
    s.update(0.1);
    expect(s.sim.state.tick).toBeGreaterThan(tick);
    expect(s.onboarding.holdsTime('teck_lim')).toBe(false);
  });

  it('never holds time on a later visit to the airport', () => {
    const o = new Onboarding(plan);
    o.step('teck_lim', met('devi', 'faizal'));
    expect(o.done).toBe(true);
    expect(o.holdsTime('changi_airport')).toBe(false);
  });
});
