import { expect, test } from '@playwright/test';
import { finishTalk, ready, start, state, stationAt, tap } from './helpers';

const GO = { x: 74, y: 483 };

test('a new game: greeted at the airport, then the train to Teck Lim', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await start(page, '?e2e&seed=42');
  expect((await state(page)).district).toBe('changi_airport');
  await expect.poll(async () => (await state(page)).talking?.resident).toBe('mira');
  await finishTalk(page);

  // Walk down the hall, then tap the station entrance.
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(3000);
  await page.keyboard.up('ArrowDown');
  const entrance = await page.evaluate(() => {
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      cameras: { main: { worldView: { x: number; y: number } } };
    };
    const view = d.cameras.main.worldView;
    return { x: 9 * 16 + 8 - view.x, y: 29 * 16 - view.y };
  });
  await tap(page, entrance.x, entrance.y);
  await expect.poll(async () => (await state(page)).map, { timeout: 10_000 }).toBe(true);

  const teck = await stationAt(page, 'teck_lim');
  await tap(page, teck.x, teck.y);
  await tap(page, GO.x, GO.y);
  await ready(page);
  await expect.poll(async () => (await state(page)).district).toBe('teck_lim');
  await expect.poll(async () => (await state(page)).talking?.resident).toBe('hassan');
  expect((await state(page)).flags).toContain('intro_done');
  await finishTalk(page);
  expect(errors).toEqual([]);
});

test('the intro can be skipped', async ({ page }) => {
  const errors = await start(page, '?e2e&seed=42');
  await expect.poll(async () => (await state(page)).talking?.resident).toBe('mira');
  await finishTalk(page);
  await tap(page, 214, 77); // Skip intro
  await expect.poll(async () => (await state(page)).district).toBe('teck_lim');
  await ready(page);
  await page.waitForTimeout(1500);
  expect((await state(page)).talking).toBeNull();
  expect(errors).toEqual([]);
});

test('the map only offers a ride at a station', async ({ page }) => {
  const errors = await start(page);
  await page.evaluate(() => {
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
    };
    d.player.x = 14;
    d.player.y = 20;
  });
  await page.waitForTimeout(300);
  await page.keyboard.press('m');
  await expect.poll(async () => (await state(page)).map).toBe(true);
  const paused = (await state(page)).minute;
  const airport = await stationAt(page, 'changi_airport');
  await tap(page, airport.x, airport.y);
  await tap(page, GO.x, GO.y);
  await page.waitForTimeout(500);
  expect((await state(page)).map).toBe(true);
  expect((await state(page)).minute).toBe(paused);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await state(page)).map).toBe(false);
  expect((await state(page)).district).toBe('teck_lim');
  expect(errors).toEqual([]);
});

test('the train reaches every district, and each has people to meet', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await start(page);
  const stops = ['marina_bay', 'chinatown', 'little_india', 'kampong_glam', 'orchard', 'teck_lim'];
  for (const district of stops) {
    await page.evaluate(() => {
      const s = window.__chope!.session!;
      const d = window.__chopeGame!.scene.getScene('District') as unknown as {
        player: { x: number; y: number };
        openMap(): void;
      };
      const at = s.sim.world.district(s.district).stationSpot;
      d.player.x = at.x;
      d.player.y = at.y;
      d.openMap();
    });
    await expect.poll(async () => (await state(page)).map).toBe(true);
    const station = await page.evaluate(
      (to) => window.__chope!.content!.districts[to]!.meta.station,
      district,
    );
    const at = await stationAt(page, station);
    await tap(page, at.x, at.y);
    await tap(page, GO.x, GO.y);
    await expect.poll(async () => (await state(page)).district, { timeout: 15_000 }).toBe(district);
    await ready(page);
    const present = await page.evaluate(() => {
      const s = window.__chope!.session!;
      return Object.values(s.sim.state.residents).filter(
        (r) => r.district === s.district && !r.hidden,
      ).length;
    });
    expect(present, district).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});

test('pressing Go twice makes one trip', async ({ page }) => {
  const errors = await start(page);
  await page.evaluate(() => {
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
    };
    d.player.x = 16;
    d.player.y = 44;
  });
  await page.waitForTimeout(150);
  await page.keyboard.press('m');
  await expect.poll(async () => (await state(page)).map).toBe(true);
  const marina = await stationAt(page, 'marina_bay');
  await tap(page, marina.x, marina.y);
  const before = await page.evaluate(() => window.__chope!.session!.sim.state.tick);
  // Two presses before the next frame, as an impatient double tap does.
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++)
      for (const type of ['keydown', 'keyup'])
        window.dispatchEvent(new KeyboardEvent(type, { code: 'Enter', key: 'Enter', keyCode: 13 }));
  });
  await page.waitForTimeout(5000);
  const after = await state(page);
  expect(after.district).toBe('marina_bay');
  // One 15-minute ride (300 ticks) plus the few seconds since arriving.
  const passed = (await page.evaluate(() => window.__chope!.session!.sim.state.tick)) - before;
  expect(passed).toBeLessThan(520);
  expect(errors).toEqual([]);
});

test('a new game after a train ride does not chime as if arriving', async ({ page }) => {
  const errors = await start(page);
  const chimes = () =>
    page.evaluate(() => window.__chope!.sound.played.filter((s) => s === 'chime').length);
  await page.evaluate(() => {
    const g = window.__chopeGame!;
    g.scene.stop('UI');
    g.scene.getScene('District').scene.start('Transit', { district: 'marina_bay' });
  });
  await expect.poll(async () => (await state(page)).district).toBe('marina_bay');
  await ready(page);
  await page.waitForTimeout(500);
  const before = await chimes();
  expect(before).toBeGreaterThan(0);

  await page.keyboard.press('p');
  await expect
    .poll(() => page.evaluate(() => window.__chopeGame!.scene.isActive('Pause')))
    .toBe(true);
  await page.keyboard.press('ArrowUp'); // the last row: reset progress
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__chopeGame!.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await ready(page);
  await page.waitForTimeout(500);
  expect(await chimes()).toBe(before);
  expect(errors).toEqual([]);
});
