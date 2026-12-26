// Background music: it plays in the street and can be switched off on its own.
import { expect, test } from '@playwright/test';
import { start } from './helpers';

test('music plays, and the pause menu turns it off', async ({ page }) => {
  const errors = await start(page);
  await expect.poll(() => page.evaluate(() => window.__chope!.sound.played)).toContain('music');
  const rows = () =>
    page.evaluate(() =>
      window
        .__chopeGame!.scene.getScene('Pause')
        .children.list.map((o) => (o as { text?: string }).text ?? '')
        .join('|'),
    );
  await page.keyboard.press('p');
  await expect.poll(rows).toContain('Music: On');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(rows).toContain('Music: Off');
  await expect.poll(rows).toContain('Sound: On');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});
