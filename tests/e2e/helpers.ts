import { expect, type Page } from '@playwright/test';

/** Open the game, press Enter on the title and wait for the world. Returns console errors. */
export async function start(page: Page, query = '?e2e&seed=42&fresh'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`/${query}`);
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await ready(page);
  return errors;
}

export async function ready(page: Page): Promise<void> {
  await page.waitForFunction(
    () => window.__chopeGame?.scene.isActive('District') && window.__chopeGame.scene.isActive('UI'),
  );
}

/** A snapshot of what the player can see and has. */
export const state = (page: Page) =>
  page.evaluate(() => {
    const g = window.__chopeGame!;
    const ui = g.scene.getScene('UI') as unknown as {
      talking: { resident: string; text: string; choices: string[] } | null;
    };
    const d = g.scene.getScene('District') as unknown as { player: { x: number; y: number } };
    const s = window.__chope!.session!;
    return {
      talking: ui.talking,
      player: { x: d.player.x, y: d.player.y },
      district: s.district,
      cards: [...s.cards],
      flags: [...s.flags],
      minute: s.sim.state.minute,
      book: g.scene.isActive('Book'),
      map: g.scene.isActive('MrtMap'),
      paused: s.paused,
    };
  });

/** Tap a point given in the game's 288×512 space. */
export async function tap(page: Page, x: number, y: number): Promise<void> {
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(box.x + (x / 288) * box.width, box.y + (y / 512) * box.height);
  await page.waitForTimeout(300);
}

/** Press E until the dialogue ends, always taking the first choice. */
export async function finishTalk(page: Page): Promise<void> {
  for (let i = 0; i < 60 && (await state(page)).talking; i++) {
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
  }
  expect((await state(page)).talking).toBeNull();
  await closeCard(page);
}

/** Close the new-card popup, if one is up. */
export async function closeCard(page: Page): Promise<void> {
  const up = () =>
    page.evaluate(() => !!(window.__chopeGame!.scene.getScene('UI') as { popup?: unknown }).popup);
  for (let i = 0; i < 10 && (await up()); i++) {
    await page.waitForTimeout(300);
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
  }
  expect(await up()).toBe(false);
}

/** Where a station is drawn on the MRT map. */
export const stationAt = (page: Page, id: string) =>
  page.evaluate(
    (station) => window.__chope!.content!.mrt.stations.find((s) => s.id === station)!.map,
    id,
  );
