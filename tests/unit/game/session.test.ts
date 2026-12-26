import { describe, expect, it } from 'vitest';
import { parseContent } from '../../../src/shared/content';
import { ICON_KEYS } from '../../../src/art/sprites/icons';
import { Session } from '../../../src/game/session';
import { TICKS_PER_MINUTE } from '../../../src/sim';
import { loadRawContent } from '../../../tools/lib/load-content';

const content = parseContent(loadRawContent(), { iconKeys: ICON_KEYS }).bundle!;

describe('Session travel', () => {
  it('rides to another district, and the city moves on by the trip time', async () => {
    const s = await Session.start(content, { district: 'changi_airport', seed: '1' });
    const before = s.sim.state.tick;
    const route = await s.travelTo('teck_lim');
    expect(route?.minutes).toBe(5); // wait 2 + one stop 3
    expect(s.sim.state.tick - before).toBe(5 * TICKS_PER_MINUTE);
    expect(s.district).toBe('teck_lim');
    expect(s.sim.state.activeDistrict).toBe('teck_lim');
    expect(s.player).toBeNull(); // the scene places the player at the station exit
  });

  it('does nothing for a trip to where you already are', async () => {
    const s = await Session.start(content, { district: 'teck_lim', seed: '1' });
    const before = s.sim.state.tick;
    expect(await s.travelTo('teck_lim')).toBeNull();
    expect(s.sim.state.tick).toBe(before);
  });
});
