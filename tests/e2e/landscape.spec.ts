// The game is portrait. A phone on its side gets a note asking to turn it upright.
import { expect, test } from '@playwright/test';

test.describe('on a touch phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

  test('the note shows on its side, beside the game, and goes when upright', async ({ page }) => {
    await page.goto('/?fresh');
    const note = page.locator('#rotate-hint');
    await expect(note).toBeVisible();
    await expect(note).toHaveText(/upright/);
    const [n, c] = await Promise.all([note.boundingBox(), page.locator('canvas').boundingBox()]);
    expect(n!.x + n!.width).toBeLessThanOrEqual(c!.x);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(note).toBeHidden();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(note).toBeVisible();
  });
});

test('a desktop window never asks to be turned', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/?fresh');
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(500);
  await expect(page.locator('#rotate-hint')).toBeHidden();
});
