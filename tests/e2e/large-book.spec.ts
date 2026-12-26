// The Large text setting reaches the Culture Book: the list, locked cards and collected cards.
import { expect, test, type Page } from '@playwright/test';
import { start } from './helpers';

interface Box {
  text: string;
  font: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Every text the book is showing, with where it sits on the 288×512 screen. */
const texts = (page: Page) =>
  page.evaluate(() => {
    const list = window.__chopeGame!.scene.getScene('Book').children.list as unknown as {
      text?: string;
      font?: string;
      x: number;
      y: number;
      width: number;
      height: number;
      originX: number;
      originY: number;
    }[];
    return list
      .filter((o) => o.text)
      .map((o) => ({
        text: o.text!,
        font: o.font!,
        x: o.x - o.width * o.originX,
        y: o.y - o.height * o.originY,
        w: o.width,
        h: o.height,
      }));
  });

function expectTidy(boxes: Box[], large: string) {
  for (const a of boxes) {
    expect(a.font, a.text).toBe(large);
    expect(a.x, a.text).toBeGreaterThanOrEqual(0);
    expect(a.x + a.w, a.text).toBeLessThanOrEqual(288);
    expect(a.y + a.h, a.text).toBeLessThanOrEqual(512);
    for (const b of boxes)
      if (a !== b)
        expect(
          a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h,
          `"${a.text}" overlaps "${b.text}"`,
        ).toBe(false);
  }
}

const bookOpen = (page: Page) => page.evaluate(() => window.__chopeGame!.scene.isActive('Book'));

async function setLarge(page: Page) {
  await page.keyboard.press('p');
  await expect
    .poll(() => page.evaluate(() => window.__chopeGame!.scene.isActive('Pause')))
    .toBe(true);
  // Resume, Sound, Volume, Music, Text.
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
}

test('large text enlarges the Culture Book without overlaps', async ({ page }) => {
  const errors = await start(page);
  await setLarge(page);
  await page.keyboard.press('b');
  await expect.poll(() => bookOpen(page)).toBe(true);
  await page.waitForTimeout(200);

  const list = await texts(page);
  const large = list.find((t) => t.text === 'Close')!.font;
  expectTidy(list, large);
  expect(list.filter((t) => t.text === 'Locked')).toHaveLength(4);

  /** Open the selected card and read every page of it, checking each one. */
  const read = async () => {
    await page.keyboard.press('Enter');
    let all = '';
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(200);
      const boxes = await texts(page);
      if (boxes.filter((t) => t.text === 'Locked').length === 4) return all;
      expectTidy(boxes, large);
      all += ` ${boxes.map((t) => t.text).join(' ')}`;
      await page.keyboard.press('Enter');
    }
    throw new Error('never got back to the list');
  };
  const locked = (await read()).replace(/\s+/g, ' ');
  expect(locked).toMatch(/Ask |knows too/); // who to go and find

  // A collected card with a long title and body.
  await page.evaluate(() => {
    window.__chope!.session!.cards.add('tray_return');
    window.__chopeGame!.scene.getScene('Book').scene.restart();
  });
  await page.waitForTimeout(300);
  const card = await page.evaluate(() =>
    window.__chope!.content!.cards.filter((c) => c.district === 'teck_lim').map((c) => c.id),
  );
  const at = card.indexOf('tray_return');
  expect(at).toBeGreaterThanOrEqual(0);
  // The list has one column at this size, four cards a screen.
  for (let i = 0; i < Math.floor(at / 4); i++) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < at % 4; i++) await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  expectTidy(await texts(page), large);
  await page.screenshot({ path: 'test-results/large-card.png' });
  expect(errors).toEqual([]);
});
