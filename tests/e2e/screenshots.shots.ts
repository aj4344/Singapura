// The pictures in docs/screenshots/. Each is staged: the clock is run forward and the player
// placed, so the same scene comes out every time.
import { expect, test, type Page } from '@playwright/test';
import { closeCard, ready, state, stationAt, tap } from './helpers';

const OUT = 'docs/screenshots';
const shoot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png` });

/** Run the city forward to a time of day. */
const until = (page: Page, hour: number, minute = 0) =>
  page.evaluate(
    (target) => {
      const { sim } = window.__chope!.session!;
      sim.run(((target - sim.state.minute + 1440) % 1440) * 20);
    },
    hour * 60 + minute,
  );

/** Stand at a tile and let the camera and the arrival banner settle. */
async function stand(page: Page, x: number, y: number) {
  await page.evaluate(
    ([px, py]) => {
      const d = window.__chopeGame!.scene.getScene('District') as unknown as {
        player: { x: number; y: number };
      };
      d.player.x = px!;
      d.player.y = py!;
    },
    [x, y],
  );
  await page.waitForTimeout(3200);
}

async function ride(page: Page, district: string) {
  await page.evaluate((to) => {
    const game = window.__chopeGame!;
    game.scene.stop('UI');
    game.scene.getScene('District').scene.start('Transit', { district: to });
  }, district);
  await page.waitForFunction((to) => window.__chope!.session!.district === to, district);
  await ready(page);
}

test('screenshots', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/?e2e&seed=42&fresh');
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.waitForTimeout(1500);
  await shoot(page, '01-title');
  await page.keyboard.press('Enter');
  await ready(page);
  // No first-time tips over the pictures.
  await page.evaluate(() => {
    for (const k of ['controls', 'talk', 'book', 'map'])
      window.__chope!.session!.flags.add(`hint_${k}`);
  });

  await page.evaluate(() => {
    const ui = window.__chopeGame!.scene.getScene('UI') as unknown as {
      hintBox: { destroy: () => void } | null;
    };
    ui.hintBox?.destroy();
  });

  await until(page, 10);
  await stand(page, 14, 13);
  await shoot(page, '02-teck-lim-day');

  await until(page, 12, 25);
  await stand(page, 13, 27);
  await shoot(page, '03-hawker-lunch');

  await page.evaluate(() => window.__chope!.session!.sim.commands.forceWeather('rain'));
  await until(page, 12, 35);
  await stand(page, 14, 35);
  await shoot(page, '04-teck-lim-rain');
  await page.evaluate(() => window.__chope!.session!.sim.commands.forceWeather(null));

  await ride(page, 'marina_bay');
  await until(page, 19, 50);
  await stand(page, 7, 15);
  await shoot(page, '05-marina-bay-night');

  const days: [string, string, number, number][] = [
    ['chinatown', '06-chinatown', 14, 11],
    ['little_india', '07-little-india', 14, 11],
    ['kampong_glam', '08-kampong-glam', 14, 11],
    ['orchard', '09-orchard', 12, 14],
  ];
  await until(page, 10, 30);
  for (const [district, name, x, y] of days) {
    await ride(page, district);
    await stand(page, x, y);
    await shoot(page, name);
  }

  await ride(page, 'teck_lim');
  await until(page, 12, 20);
  await page.evaluate(() => {
    const s = window.__chope!.session!;
    const r = s.sim.state.residents['raju']!;
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
    };
    d.player.x = r.x;
    d.player.y = r.y + 2;
  });
  await page.waitForTimeout(3200);
  await page.keyboard.press('e');
  await expect.poll(async () => (await state(page)).talking).not.toBeNull();
  await page.waitForTimeout(2500);
  await shoot(page, '10-dialogue');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await closeCard(page); // leaving may have awarded one

  await page.evaluate(() => {
    const s = window.__chope!.session!;
    for (const id of ['chope', 'kopi', 'return_tray', 'hdb_living', 'void_deck']) s.cards.add(id);
  });
  await page.keyboard.press('b');
  await expect.poll(async () => (await state(page)).book).toBe(true);
  await page.waitForTimeout(400);
  await shoot(page, '11-culture-book');
  await page.keyboard.press('b');
  await expect.poll(async () => (await state(page)).book).toBe(false);

  await stand(page, 16, 44);
  await page.keyboard.press('m');
  await expect.poll(async () => (await state(page)).map).toBe(true);
  const marina = await stationAt(page, 'marina_bay');
  await tap(page, marina.x, marina.y);
  await page.waitForTimeout(400);
  await shoot(page, '12-mrt-map');
  expect(errors).toEqual([]);
});
