// Nights: most people are home, so the pause menu offers to sleep until morning.
import { expect, test, type Page } from '@playwright/test';
import { finishTalk, ready, start, state } from './helpers';

const pauseText = (page: Page) =>
  page.evaluate(() =>
    window
      .__chopeGame!.scene.getScene('Pause')
      .children.list.map((o) => (o as { text?: string }).text ?? '')
      .join('|'),
  );

/** Run the city forward to the given hour. */
const runTo = (page: Page, hour: number) =>
  page.evaluate((h) => {
    const s = window.__chope!.session!;
    const ahead = (h * 60 - s.sim.state.minute + 1440) % 1440;
    s.sim.run(Math.round(ahead * 20));
  }, hour);

const openPause = async (page: Page) => {
  await page.keyboard.press('p');
  await expect
    .poll(() => page.evaluate(() => window.__chopeGame!.scene.isActive('Pause')))
    .toBe(true);
};

test('sleeping from the pause menu reaches the next morning', async ({ page }) => {
  const errors = await start(page);
  await openPause(page);
  expect(await pauseText(page)).not.toContain('Sleep');
  await page.keyboard.press('Escape');
  await runTo(page, 22);
  await page.evaluate(() => window.__chope!.session!.cards.add('kopi'));
  const day = await page.evaluate(() => window.__chope!.session!.sim.state.day);

  await openPause(page);
  expect(await pauseText(page)).toContain('Sleep');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await ready(page);
  await page.waitForTimeout(500);

  const after = await state(page);
  expect(after.minute).toBeGreaterThanOrEqual(6 * 60 + 30);
  expect(after.minute).toBeLessThan(6 * 60 + 45);
  expect(await page.evaluate(() => window.__chope!.session!.sim.state.day)).toBe(day + 1);
  expect(after.district).toBe('teck_lim');
  expect(after.cards).toEqual(['kopi']);
  expect(after.paused).toBe(false);
  expect(errors).toEqual([]);
});

test('the introduction cannot be slept away', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?e2e&seed=42');
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await ready(page);
  await page.waitForTimeout(1500);
  await expect.poll(async () => (await state(page)).talking).not.toBeNull();
  await finishTalk(page);
  await runTo(page, 22);
  await openPause(page);
  expect(await pauseText(page)).not.toContain('Sleep');
  expect(errors).toEqual([]);
});
