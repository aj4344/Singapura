// The Large text setting reaches the top bar, the pause menu and speech bubbles.
import { expect, test, type Page } from '@playwright/test';
import { start } from './helpers';

/** Font keys of every text in a scene that matches, e.g. the clock. */
const fonts = (page: Page, scene: string, match: string) =>
  page.evaluate(
    ([key, pattern]) => {
      const found: string[] = [];
      const walk = (list: unknown[]) => {
        for (const o of list as { text?: string; font?: string; list?: unknown[] }[]) {
          if (o.list) walk(o.list);
          if (o.text !== undefined && new RegExp(pattern!).test(o.text)) found.push(o.font!);
        }
      };
      walk(window.__chopeGame!.scene.getScene(key!).children.list);
      return found;
    },
    [scene, match],
  );

test('large text enlarges the top bar and the menu, and can go back', async ({ page }) => {
  const errors = await start(page);
  const clock = '^[A-Z][a-z]{2} \\d\\d:\\d\\d$';
  const [normal] = await fonts(page, 'UI', clock);

  const setText = async () => {
    await page.keyboard.press('p');
    await expect
      .poll(() => page.evaluate(() => window.__chopeGame!.scene.isActive('Pause')))
      .toBe(true);
    // Resume, Sound, Volume, Music, Text.
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const rows = await fonts(page, 'Pause', '^(Resume|Controls)$');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    return rows;
  };

  const rows = await setText();
  const large = await fonts(page, 'UI', clock);
  expect(large).toHaveLength(1);
  expect(large[0]).not.toBe(normal);
  expect(rows).toEqual([large[0], large[0]]);
  expect(await fonts(page, 'UI', '^Teck Lim$')).toContain(large[0]);

  await setText();
  expect(await fonts(page, 'UI', clock)).toEqual([normal]);

  // Redrawing the bar must not stop later arrivals from naming the district.
  await page.evaluate(() => {
    const g = window.__chopeGame!;
    g.scene.stop('UI');
    g.scene.getScene('District').scene.start('Transit', { district: 'marina_bay' });
  });
  await expect
    .poll(() => fonts(page, 'UI', '^Waterfront$'), { timeout: 15_000, intervals: [100] })
    .toHaveLength(1);
  expect(errors).toEqual([]);
});
