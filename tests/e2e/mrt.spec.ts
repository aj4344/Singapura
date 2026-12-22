// Arriving at the airport, and getting around by MRT.
import type { Page } from '@playwright/test';
import {
  converse,
  dialogue,
  expect,
  openTitle,
  player,
  SHOTS,
  start,
  test,
  waitForDistrict,
} from './helpers';

const district = (page: Page) => page.evaluate(() => window.__chope.district());
const scenes = (page: Page) => page.evaluate(() => window.__chope.scenes());
const minute = (page: Page) => page.evaluate(() => window.__chope.session().sim.state.minute);
const arrive = (page: Page, id: string) =>
  page.waitForFunction((d) => window.__chope.district() === d, id, { timeout: 15_000 });

async function walk(page: Page, key: string, until: (p: { x: number; y: number }) => boolean) {
  await page.keyboard.down(key);
  for (let i = 0; i < 200 && !until(await player(page)); i++) await page.waitForTimeout(30);
  await page.keyboard.up(key);
  expect(until(await player(page)), `${key} gets there`).toBe(true);
}

test('a new player: land, meet Devi, get a card, ride to Teck Lim, meet Faizal', async ({
  page,
}) => {
  await openTitle(page);
  await page.keyboard.press('Enter');
  await waitForDistrict(page);
  expect(await district(page)).toBe('changi_airport');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/airport-arrival.png` });

  // The gates stay shut without a transport card, though the map can be read.
  const begin = await player(page);
  await page.evaluate(() => window.__chope.teleport(10, 7));
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(200);
  expect(await scenes(page)).not.toContain('MrtMap');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(300);
  expect(await scenes(page)).toContain('MrtMap');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  expect(await scenes(page)).toContain('MrtMap');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.evaluate(([x, y]) => window.__chope.teleport(x, y), [begin.x, begin.y] as const);

  // Walk up to Devi on foot.
  await walk(page, 'ArrowUp', (p) => p.y < 26.9);
  expect(await minute(page)).toBe(6 * 60 + 30); // breakfast waits for slow starters
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/airport-welcome.png` });
  const heard = await converse(page, /Where is the train/);
  expect(heard.join(' ').replace(/\s+/g, ' ')).toMatch(/transport card.*green line to Teck Lim/);
  expect(await page.evaluate(() => window.__chope.session().transportCard)).toBe(true);
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // Round the garden and through the gates, with the keys only.
  await walk(page, 'ArrowLeft', (p) => p.x < 8);
  await walk(page, 'ArrowUp', (p) => p.y < 19.6);
  await walk(page, 'ArrowLeft', (p) => p.x < 4.4);
  await walk(page, 'ArrowUp', (p) => p.y < 12.4);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/airport-hall.png` });
  await walk(page, 'ArrowRight', (p) => p.x > 9.8);
  await walk(page, 'ArrowUp', (p) => p.y < 7.5);
  expect(await page.evaluate(() => window.__chope.target())).toEqual({ kind: 'station' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/airport-gates.png` });
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/mrt-map.png` });
  // Step through every station and back to the first one.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(60);
    if (i === 4) await page.screenshot({ path: `${SHOTS}/mrt-route.png` });
  }
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1300);
  expect(await scenes(page)).toEqual(['Transit']);
  await page.screenshot({ path: `${SHOTS}/train.png` });
  await arrive(page, 'teck_lim');
  expect(await minute(page)).toBeGreaterThanOrEqual(6 * 60 + 35);
  expect(await minute(page)).toBeLessThan(6 * 60 + 37);
  await page.waitForTimeout(3200);
  await page.screenshot({ path: `${SHOTS}/first-morning.png` });

  // Faizal is a few steps away, and sends the player to breakfast.
  const at = await page.evaluate(() => window.__chope.onPage('faizal'));
  await page.mouse.click(at.x, at.y);
  await page.waitForFunction(() => window.__chope.dialogue() !== null);
  expect((await converse(page, /first/)).join(' ')).toMatch(/breakfast/);
});

test('the introduction can be skipped', async ({ page }) => {
  await openTitle(page);
  await page.keyboard.press('Enter');
  await waitForDistrict(page);
  await page.keyboard.press('Escape');
  await arrive(page, 'teck_lim');
  expect(await page.evaluate(() => window.__chope.session().transportCard)).toBe(true);
  const from = await minute(page);
  await page.waitForTimeout(1500);
  expect(await minute(page)).toBeGreaterThan(from); // the city is running
  expect(await scenes(page)).toEqual(['District', 'UI']);
});

test('ten rides in a row leave nothing behind', async ({ page }) => {
  await start(page);
  const seen: Record<string, string[]> = { teck_lim: [], changi_airport: [] };
  for (let trip = 0; trip < 10; trip++) {
    const to = trip % 2 ? 'teck_lim' : 'changi_airport';
    await page.waitForTimeout(250);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__chope.scenes().includes('MrtMap'));
    await page.waitForTimeout(100);
    await page.keyboard.press('Enter');
    await arrive(page, to);
    await page.waitForTimeout(150);
    const { ui, ...alive } = await page.evaluate(() => window.__chope.alive());
    seen[to]!.push(`${alive.district} ${alive.textures}`);
    expect(ui).toBeLessThan(30);
  }
  // Dust, splashes and people come and go, so allow a couple of objects either way.
  for (const list of Object.values(seen)) {
    const objects = list.map((s) => Number(s.split(' ')[0]));
    expect(Math.max(...objects) - Math.min(...objects), list.join(', ')).toBeLessThanOrEqual(3);
    expect(new Set(list.map((s) => s.split(' ')[1])).size).toBe(1);
  }
});

test('commuters fade out through the station doors, and back in', async ({ page }) => {
  await start(page);
  await page.evaluate(() => window.__chope.weather('clear'));
  for (const [time, name, before, after] of [
    ['08:26', 'commuter-leaving', 1, 0],
    ['18:28', 'commuter-returning', 0, 1],
  ] as const) {
    await page.evaluate((t) => window.__chope.advanceTo(t), time);
    const alphas = await page.evaluate(
      () =>
        new Promise<number[]>((done) => {
          const seen: number[] = [];
          const until = performance.now() + 7000;
          const look = () => {
            const a = Math.round(window.__chope.drawn('marcus') * 100) / 100;
            if (seen.at(-1) !== a) seen.push(a);
            if (performance.now() < until) requestAnimationFrame(look);
            else done(seen);
          };
          look();
        }),
    );
    expect(alphas[0], name).toBe(before);
    expect(alphas.at(-1), name).toBe(after);
    expect(alphas.filter((a) => a > 0 && a < 1).length, name).toBeGreaterThan(4);
    await page.screenshot({ path: `${SHOTS}/${name}.png` });
  }
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  /** Tap a point given in game pixels. */
  async function tap(page: Page, x: number, y: number) {
    const box = (await page.locator('canvas').boundingBox())!;
    const k = box.width / 288;
    await page.touchscreen.tap(box.x + x * k, box.y + y * k);
  }

  test('the whole introduction by tapping', async ({ page }) => {
    await openTitle(page);
    await tap(page, 144, 317);
    await waitForDistrict(page);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/phone-airport.png` });
    const devi = await page.evaluate(() => window.__chope.onPage('devi'));
    await page.touchscreen.tap(devi.x, devi.y);
    await page.waitForFunction(() => window.__chope.dialogue() !== null, null, { timeout: 8000 });
    while (await dialogue(page)) {
      const d = (await dialogue(page))!;
      if (d.typed && d.choices.length > 0) await page.keyboard.press('Digit1');
      else await tap(page, 144, 470);
      await page.waitForTimeout(60);
    }
    await tap(page, 250, 26);
    await page.waitForTimeout(400);
    expect(await scenes(page)).toContain('CultureBook');
    await tap(page, 260, 28);
    await page.waitForTimeout(300);
    // Up the hall in two taps, then onto the station itself.
    await tap(page, 90, 120);
    await page.waitForTimeout(3600);
    const gates = await page.evaluate(() => {
      const cam = window.__chopeGame!.scene.getScene('District').cameras.main;
      return { x: 10.5 * 16 - cam.scrollX, y: 5.6 * 16 - cam.scrollY };
    });
    await tap(page, gates.x, gates.y);
    await page.waitForFunction(() => window.__chope.scenes().includes('MrtMap'), null, {
      timeout: 8000,
    });
    await page.waitForTimeout(200);
    await tap(page, 160, 280); // City Hall is only a change of trains: nothing to select
    await tap(page, 104, 316); // Chinatown opens later: no Go button
    await tap(page, 240, 480);
    await page.waitForTimeout(200);
    expect(await scenes(page)).toContain('MrtMap');
    await tap(page, 200, 192); // Teck Lim, by its name
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SHOTS}/phone-mrt-map.png` });
    await tap(page, 240, 476);
    await arrive(page, 'teck_lim');
  });

  test('Skip intro button', async ({ page }) => {
    await openTitle(page);
    await tap(page, 144, 317);
    await waitForDistrict(page);
    await page.waitForTimeout(300);
    await tap(page, 50, 82);
    await arrive(page, 'teck_lim');
  });
});
