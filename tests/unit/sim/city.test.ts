import { describe, expect, it } from 'vitest';
import { createSim, type Sim, type SimEvent } from '../../../src/sim';
import { tickAt, TICKS_PER_DAY, TICKS_PER_MINUTE } from '../../../src/sim/clock';
import { fixtureContent, RESIDENTS, teckLimGrid } from '../fixtures/sim-fixture';

const at = (day: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return tickAt(day, h! * 60 + m!);
};

function runUntil(sim: Sim, tick: number): void {
  while (sim.state.tick < tick) sim.step();
}

const of = (sim: Sim, type: SimEvent['type']) => sim.events.filter((e) => e.type === type);

describe.each([
  ['schedule-level (off screen)', false],
  ['tile-level (visible district)', true],
])('hawker centre, %s', (_label, visible) => {
  const make = () => {
    const sim = createSim('hawker', fixtureContent(), { startTick: at(0, '06:00') });
    if (visible) {
      sim.commands.attachGrid('teck_lim', teckLimGrid());
      sim.commands.setActiveDistrict('teck_lim');
    }
    sim.commands.forceWeather('clear');
    return sim;
  };

  it('stalls open when their hawkers arrive', () => {
    const sim = make();
    runUntil(sim, at(0, '07:00'));
    expect(sim.state.hawkers.teck_lim!.stalls.map((s) => s.open)).toEqual([true, true]);
  });

  it('forms queues at mealtimes, serves, seats, and returns every tray', () => {
    const sim = make();
    let maxQueue = 0;
    while (sim.state.tick < at(0, '09:00')) {
      sim.step();
      for (const s of sim.state.hawkers.teck_lim!.stalls)
        maxQueue = Math.max(maxQueue, s.queue.length);
    }
    expect(maxQueue).toBeGreaterThanOrEqual(2);
    expect(of(sim, 'queue_join').length).toBe(3);
    expect(of(sim, 'served').length).toBe(3);
    expect(of(sim, 'meal_eaten').length).toBe(3);
    expect(of(sim, 'tray_returned').length).toBe(3);
    const trays = of(sim, 'tray_returned')
      .map((e) => (e as { resident: string }).resident)
      .sort();
    expect(trays).toEqual(['diner_a', 'diner_b', 'diner_c']);
    const h = sim.state.hawkers.teck_lim!;
    expect(h.seats.every((s) => !s.occupant && !s.chopedBy && !s.reservedBy)).toBe(true);
    expect(h.stalls.every((s) => s.queue.length === 0 && s.serving === null)).toBe(true);
  });

  it('chopes a seat with tissues and others respect it', () => {
    const sim = make();
    runUntil(sim, at(0, '09:00'));
    const chopes = of(sim, 'chope') as Extract<SimEvent, { type: 'chope' }>[];
    expect(chopes.map((c) => c.resident)).toEqual(['diner_a']);
    const seat = chopes[0]!.seat;
    const seated = of(sim, 'seated') as Extract<SimEvent, { type: 'seated' }>[];
    // the choped seat goes to its owner, never to anyone else
    expect(seated.filter((s) => s.seat === seat).map((s) => s.resident)).toEqual(['diner_a']);
    expect(of(sim, 'chope_respected').length).toBeGreaterThan(0);
    expect(of(sim, 'chope_ignored')).toEqual([]);
  });
});

describe('rain', () => {
  it('moves exposed residents to shelter spots and lets them return afterwards', () => {
    const sim = createSim('rain', fixtureContent(), { startTick: at(0, '09:30') });
    runUntil(sim, at(0, '09:40'));
    sim.commands.forceWeather('rain');
    runUntil(sim, at(0, '10:10'));
    const starts = of(sim, 'shelter_start') as Extract<SimEvent, { type: 'shelter_start' }>[];
    const sheltered = starts.map((e) => e.resident).sort();
    // diner_b stands in the open park; diner_c plays in the park; diner_a is already under the void deck.
    expect(sheltered).toEqual(['diner_b', 'diner_c']);
    for (const id of sheltered) {
      const r = sim.state.residents[id]!;
      expect(r.move).toBeNull();
      expect(sim.world.isShelter('teck_lim', r.spot)).toBe(true);
    }
    sim.commands.forceWeather('clear');
    runUntil(sim, at(0, '10:40'));
    expect(of(sim, 'shelter_end').length).toBe(2);
    expect(sim.state.residents.diner_b!.spot).toBe('park');
  });

  it('happens on its own in the afternoon on storm days', () => {
    const sim = createSim('storms', fixtureContent());
    runUntil(sim, at(2, '23:59'));
    const days = of(sim, 'day_start') as Extract<SimEvent, { type: 'day_start' }>[];
    const stormy = days.filter((d) => d.storm).length;
    expect(
      of(sim, 'weather').filter((e) => (e as { weather: string }).weather === 'rain').length,
    ).toBe(stormy);
  });
});

describe('commuting by MRT', () => {
  it('rides from Teck Lim to Marina Bay and back, visible in both districts', () => {
    const sim = createSim('commute', fixtureContent(), { startTick: at(0, '07:55') });
    sim.commands.forceWeather('clear');
    const districts = new Set<string>();
    while (sim.state.tick < at(0, '19:00')) {
      sim.step();
      const d = sim.state.residents.commuter!.district;
      if (d) districts.add(d);
    }
    expect([...districts].sort()).toEqual(['marina_bay', 'teck_lim']);
    const departs = of(sim, 'depart') as Extract<SimEvent, { type: 'depart' }>[];
    expect(departs.map((d) => [d.from, d.to])).toEqual([
      ['teck_lim', 'marina_bay'],
      ['marina_bay', 'teck_lim'],
    ]);
    expect(departs[0]!.lines).toEqual(['ew', 'ns']);
    expect(sim.state.summary.mrtTripsByLine).toEqual({ ew: 2, ns: 2 });
    expect(of(sim, 'arrive').length).toBe(2);
  });
});

describe('talking to a resident', () => {
  it('pauses them and lets them carry on afterwards', () => {
    const sim = createSim('talk', fixtureContent(), { startTick: at(0, '09:00') });
    sim.commands.forceWeather('clear');
    runUntil(sim, at(0, '09:02'));
    const r = sim.state.residents.diner_b!;
    sim.commands.talkStart('diner_b');
    const pos = [r.x, r.y];
    runUntil(sim, at(0, '09:10'));
    expect([r.x, r.y]).toEqual(pos);
    sim.commands.talkEnd('diner_b');
    runUntil(sim, at(0, '09:40'));
    expect(r.spot).toBe('park');
  });
});

describe('ambient chatter', () => {
  it('lets idle neighbours exchange lines', () => {
    const sim = createSim('chat', fixtureContent());
    sim.run(TICKS_PER_DAY);
    const chats = of(sim, 'chatter') as Extract<SimEvent, { type: 'chatter' }>[];
    expect(chats.length).toBeGreaterThan(0);
    for (const c of chats) {
      expect(c.a).not.toBe(c.b);
      expect(c.lineA).toBeGreaterThanOrEqual(0);
      expect(c.lineA).toBeLessThan(3);
    }
  });
});

describe('determinism', () => {
  const runDay = (seed: string, visible: boolean) => {
    const sim = createSim(seed, fixtureContent());
    if (visible) {
      sim.commands.attachGrid('teck_lim', teckLimGrid());
      sim.commands.setActiveDistrict('teck_lim');
    }
    sim.run(TICKS_PER_DAY);
    return JSON.stringify(sim.events);
  };

  it('gives an identical event log for the same seed (1-day run)', () => {
    expect(runDay('42', false)).toBe(runDay('42', false));
    expect(runDay('42', true)).toBe(runDay('42', true));
  });

  it('gives a different city for a different seed', () => {
    expect(runDay('42', false)).not.toBe(runDay('43', false));
  });

  it('keeps every resident on walkable ground in the visible district', () => {
    const sim = createSim('walk', fixtureContent());
    const grid = teckLimGrid();
    sim.commands.attachGrid('teck_lim', grid);
    sim.commands.setActiveDistrict('teck_lim');
    for (let t = 0; t < TICKS_PER_DAY; t += 1) {
      sim.step();
      if (t % TICKS_PER_MINUTE !== 0) continue;
      for (const r of Object.values(sim.state.residents)) {
        if (r.district !== 'teck_lim' || r.hidden) continue;
        expect(grid.walkableAt(r.x, r.y), `${r.id} at ${r.x},${r.y}`).toBe(true);
      }
    }
    expect(RESIDENTS.length).toBe(6);
  });
});
