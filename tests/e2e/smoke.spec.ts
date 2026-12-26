// Browser smoke test: the production build boots into each scene with no console errors.
import { expect, test, type Page } from '@playwright/test';

async function boots(page: Page, path: string, scene: string): Promise<void> {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(path);
  await page.waitForFunction((key) => window.__chopeGame?.scene.isActive(key), scene);
  await expect(page.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
}

test('boots to the title screen', async ({ page }) => {
  await boots(page, '/', 'Title');
});

test('boots to the art gallery', async ({ page }) => {
  await boots(page, '/?debug=art', 'ArtGallery');
});
