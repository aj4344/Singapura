// Pointing the player at cards: the locked-card page and the markers over residents.
import { expect, test, type Page } from '@playwright/test';
import { start, state } from './helpers';

const bookText = (page: Page) =>
  page.evaluate(() =>
    window
      .__chopeGame!.scene.getScene('Book')
      .children.list.map((o) => (o as { text?: string }).text ?? '')
      .join(' ')
      .replace(/\s+/g, ' '),
  );

const marked = (page: Page) =>
  page.evaluate(
    () =>
      (window.__chopeGame!.scene.getScene('District') as unknown as { marked: string[] }).marked,
  );

test('a locked card says who to ask', async ({ page }) => {
  const errors = await start(page);
  await page.keyboard.press('b');
  await expect.poll(async () => (await state(page)).book).toBe(true);
  // The first card's hint is about an office worker who is still at home at 06:35, so the page
  // names someone else and says they know it too.
  await page.keyboard.press('Enter');
  await expect.poll(() => bookText(page)).toMatch(/, knows too\./);
  expect(await bookText(page)).toMatch(/(They're|Try) /);
  // The second card has one teacher, the person its hint is about.
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => bookText(page)).toMatch(/Ask [^,]+,/);
  expect(errors).toEqual([]);
});

test('people with something new are marked, and no longer once you know it all', async ({
  page,
}) => {
  const errors = await start(page);
  await expect.poll(async () => (await marked(page)).length).toBeGreaterThan(0);
  await page.evaluate(() => {
    const s = window.__chope!.session!;
    s.flags.add('closing_shown');
    for (const c of s.content.cards) s.cards.add(c.id);
  });
  await expect.poll(async () => (await marked(page)).length).toBe(0);
  expect(errors).toEqual([]);
});
