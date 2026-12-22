import { cards, converse, dialogue, expect, openTitle, player, start, test } from './helpers';
import { waitForDistrict } from './helpers';

const SHOTS = 'docs/screenshots';

test('keyboard: start, walk, talk, earn a card, read the Culture Book', async ({ page }) => {
  await openTitle(page);
  await page.screenshot({ path: `${SHOTS}/title.png` });
  await page.keyboard.press('Enter');
  await waitForDistrict(page);

  const from = await player(page);
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowDown');
  const to = await player(page);
  expect(to.y - from.y).toBeGreaterThan(1.5);

  // Auntie Molly rests on a bench at ten; walk up from a few steps away and press E.
  await page.evaluate(() => {
    window.__chope.weather('clear');
    window.__chope.advanceTo('10:00');
  });
  expect(await page.evaluate(() => window.__chope.approach('auntie_molly'))).toBe(true);
  await page.waitForTimeout(700);
  const at = await page.evaluate(() => window.__chope.onPage('auntie_molly'));
  await page.mouse.click(at.x, at.y);
  await page.waitForFunction(() => window.__chope.dialogue() !== null);
  const tick = () => page.evaluate(() => window.__chope.session().sim.state.tick);
  const before = await tick();
  await page.waitForTimeout(400);
  expect(await tick()).toBe(before); // time waits while you read

  await page.keyboard.press('Space');
  while (((await dialogue(page))?.choices.length ?? 0) === 0) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/dialogue.png` });
  await converse(page, /tissue on a seat/);
  expect(await cards(page)).toEqual(['chope']);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/new-card.png` });

  // She remembers you, and E works too.
  await page.keyboard.press('KeyE');
  expect(await dialogue(page)).not.toBeNull();
  await converse(page, /saying hello/);

  await page.keyboard.press('KeyB');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/culture-book.png` });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOTS}/culture-card.png` });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const again = await tick();
  await page.waitForTimeout(400);
  expect(await tick()).toBeGreaterThan(again); // and moves on afterwards
});

test('all eight cards can be earned by tapping people and talking', async ({ page }) => {
  await start(page);
  await page.evaluate(() => window.__chope.weather('clear'));
  const lessons: [who: string, ask: RegExp][] = [
    ['uncle_seng', /One coffee/],
    ['auntie_lan', /always a line/],
    ['auntie_molly', /tissue on a seat/],
    ['jia_hui', /family's stall/],
    ['uncle_kim_huat', /put my tray/],
    ['uncle_tan', /What is this place/],
    ['priya', /What are these buildings/],
    ['aisyah', /Uncle\?/],
  ];
  for (const [who, ask] of lessons) {
    let here = false;
    for (let hour = 8; hour <= 21 && !here; hour++) {
      here = await page.evaluate(
        ([id, h]) => {
          window.__chope.advanceTo(h);
          return window.__chope.approach(id);
        },
        [who, `${String(hour).padStart(2, '0')}:10`] as const,
      );
    }
    expect(here, `${who} can be found`).toBe(true);
    // Tap again if someone else was standing in front, as a player would.
    for (let tries = 0; tries < 4; tries++) {
      await page.waitForTimeout(500);
      const at = await page.evaluate((id) => window.__chope.onPage(id), who);
      await page.mouse.click(at.x, at.y);
      await page
        .waitForFunction(() => window.__chope.dialogue() !== null, null, { timeout: 5000 })
        .catch(() => undefined);
      await converse(page, ask);
      if (await page.evaluate((id) => window.__chope.session().met.has(id), who)) break;
    }
    expect(await page.evaluate((id) => window.__chope.session().met.has(id), who), who).toBe(true);
  }
  expect(await cards(page)).toHaveLength(8);
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/culture-book-full.png` });
  // Every card's text fits on screen: the panel never runs past the bottom.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    await page.screenshot({ path: `test-results/card-${i}.png` });
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(60);
  }
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('tap to walk, order across the counter, choose, open and close the book', async ({
    page,
  }) => {
    await openTitle(page);
    await page.touchscreen.tap(195, 520);
    await waitForDistrict(page);
    const from = await player(page);
    await page.waitForTimeout(300);
    await page.touchscreen.tap(195, 420);
    await page.waitForTimeout(1500);
    const to = await player(page);
    expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(2);

    await page.evaluate(() => {
      window.__chope.weather('clear');
      window.__chope.advanceTo('10:00');
      window.__chope.approach('uncle_seng');
    });
    await page.waitForTimeout(700);
    const at = await page.evaluate(() => window.__chope.onPage('uncle_seng'));
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForFunction(() => window.__chope.dialogue() !== null, null, { timeout: 8000 });
    while (((await dialogue(page))?.choices.length ?? 0) === 0) {
      await page.touchscreen.tap(195, 700);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/phone-dialogue.png` });
    const asked = (await dialogue(page))!.text;
    await page.touchscreen.tap(195, 400); // the first of three choices
    await page.waitForTimeout(150);
    expect((await dialogue(page))?.text).not.toBe(asked);
    await converse(page, /.^/);

    await page.touchscreen.tap(350, 110);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__chopeGame!.scene.isActive('CultureBook'))).toBe(true);
    await page.touchscreen.tap(355, 114);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__chopeGame!.scene.isActive('District'))).toBe(true);
  });
});

const SCENES: [name: string, time: string, weather: 'clear' | 'rain', x: number, y: number][] = [
  ['teck-lim-day', '09:30', 'clear', 14, 12],
  ['hawker-lunch', '12:12', 'clear', 9, 25],
  ['playground', '16:40', 'clear', 22, 41],
  ['teck-lim-dusk', '18:40', 'clear', 18, 26],
  ['teck-lim-night', '21:00', 'clear', 9, 13],
  ['teck-lim-rain', '15:30', 'rain', 14, 14],
];

test('the district through the day, at night and in the rain', async ({ page }) => {
  await start(page);
  await page.waitForTimeout(9500); // the banner and the how-to-play note have gone
  for (const [name, time, weather, x, y] of SCENES) {
    await page.evaluate(
      ([t, w, px, py]) => {
        window.__chope.weather(w);
        window.__chope.advanceTo(t);
        window.__chope.teleport(px, py);
      },
      [time, weather, x, y] as const,
    );
    await page.waitForTimeout(weather === 'rain' ? 4200 : 1200);
    await page.screenshot({ path: `${SHOTS}/${name}.png` });
  }
});
