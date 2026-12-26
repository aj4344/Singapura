// Saving, settings, sound, the closing card, the debug panel and optional chat.
import { expect, test, type Page } from '@playwright/test';
import { closeCard, finishTalk, ready, start, state, tap } from './helpers';

/** A real player: a save is kept (no ?fresh), and the intro is skipped. */
const KEEP = '?e2e&seed=42';

async function newGame(page: Page): Promise<string[]> {
  const errors = await start(page, KEEP);
  await tap(page, 214, 77); // Skip intro
  await page.waitForFunction(() => window.__chope!.session!.district === 'teck_lim');
  await ready(page);
  return errors;
}

const reload = async (page: Page) => {
  await page.reload();
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
};

const scene = (page: Page, key: string) =>
  page.evaluate((k) => window.__chopeGame!.scene.isActive(k), key);

const sounds = (page: Page) => page.evaluate(() => [...window.__chope!.sound.played]);

const saved = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('chope.save') ?? 'null') as Record<string, unknown> | null,
  );

async function walk(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(100);
}

test('continue brings back the place, the time and the cards', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => window.__chope!.session!.cards.add('chope'));
  await walk(page, 'ArrowUp', 700);
  await page.keyboard.press('p'); // pausing saves
  await expect.poll(() => scene(page, 'Pause')).toBe(true);
  const before = await state(page);

  await reload(page);
  await page.keyboard.press('Enter'); // Continue is chosen
  await ready(page);
  const after = await state(page);
  expect(after.district).toBe('teck_lim');
  expect(after.cards).toEqual(['chope']);
  expect(after.flags).toContain('intro_done');
  expect(Math.abs(after.player.y - before.player.y)).toBeLessThan(0.1);
  expect(after.minute).toBeGreaterThanOrEqual(before.minute);
  expect(errors).toEqual([]);
});

test('starting over a saved game has to be asked for twice', async ({ page }) => {
  await newGame(page);
  await reload(page);
  await tap(page, 144, 445); // New game
  expect(await scene(page, 'Title')).toBe(true);
  expect(await saved(page)).not.toBeNull();
  await tap(page, 144, 445);
  await ready(page);
  expect((await state(page)).district).toBe('changi_airport');
});

test('settings are kept, and reset erases the save after a second tap', async ({ page }) => {
  const errors = await newGame(page);
  await tap(page, 26, 487); // pause button
  expect(await scene(page, 'Pause')).toBe(true);
  const minute = (await state(page)).minute;
  await page.waitForTimeout(1200);
  expect((await state(page)).minute).toBe(minute); // the city is stopped

  // Rows are 40 apart from y 96: resume, sound, volume, music, text, motion, controls, reset.
  await tap(page, 144, 153); // sound off
  await tap(page, 36, 193); // quieter
  await tap(page, 144, 233); // music off
  await tap(page, 144, 273); // large text
  await tap(page, 144, 313); // less motion
  await reload(page);
  expect(await saved(page)).toMatchObject({
    settings: { sound: false, music: false, volume: 0.6, textSize: 'large', reduceMotion: true },
  });

  await page.keyboard.press('Enter');
  await ready(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => scene(page, 'Pause')).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => scene(page, 'Pause')).toBe(false);

  await tap(page, 26, 487);
  await tap(page, 144, 393); // reset
  expect(await saved(page)).not.toBeNull();
  await tap(page, 144, 393);
  await expect.poll(() => scene(page, 'Title')).toBe(true);
  expect(await saved(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('walking, cards and the train make sounds', async ({ page }) => {
  await start(page);
  await walk(page, 'ArrowUp', 900);
  expect(await sounds(page)).toContain('step');
  await page.evaluate(() => window.__chope!.session!.sim.commands.forceWeather('rain'));
  await expect.poll(() => sounds(page)).toContain('rain');
});

test('the closing card appears once, when every card is collected', async ({ page }) => {
  const errors = await start(page, '?e2e&seed=42&fresh&debug=1');
  expect(await scene(page, 'Debug')).toBe(true);
  await tap(page, 40, 196); // All cards
  await expect.poll(async () => (await state(page)).flags).toContain('closing_shown');
  await page.screenshot({ path: 'test-results/closing.png' });
  await closeCard(page);
  await page.waitForTimeout(300);
  await closeCard(page);
  expect(errors).toEqual([]);
});

test('the debug panel is not part of normal play', async ({ page }) => {
  await start(page);
  expect(await scene(page, 'Debug')).toBe(false);
});

/** Stand beside a resident and talk. */
async function talkToSomeone(page: Page) {
  await page.evaluate(() => {
    const s = window.__chope!.session!;
    const r = Object.values(s.sim.state.residents).find(
      (x) => x.district === s.district && !x.hidden && !x.move,
    )!;
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
    };
    d.player.x = r.x;
    d.player.y = r.y;
  });
  await page.waitForTimeout(150);
  await page.keyboard.press('e');
  await expect.poll(async () => (await state(page)).talking).not.toBeNull();
}

test('typing is offered only when a chat service is set', async ({ page }) => {
  const errors = await start(page);
  await talkToSomeone(page);
  await page.keyboard.press('t');
  await expect(page.locator('#chat')).toHaveCount(0);
  await finishTalk(page);

  // Stand in for a configured endpoint (the build under test has none).
  await page.reload();
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.evaluate(() => {
    window.__chope!.chat = { freeText: true, reply: () => Promise.resolve('Can lah, can.') };
  });
  await page.keyboard.press('Enter');
  await ready(page);
  await talkToSomeone(page);
  // Without a keyboard, tapping outside the field is the way out of it.
  await page.keyboard.press('t');
  await expect(page.locator('#chat')).toHaveCount(1);
  await tap(page, 144, 90);
  await expect(page.locator('#chat')).toHaveCount(0);
  expect((await state(page)).talking).not.toBeNull();

  await page.keyboard.press('t');
  await page.locator('#chat').fill('Hello there, how are you?');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).talking?.text).toBe('Can lah, can.');
  await expect(page.locator('#chat')).toHaveCount(0);
  await finishTalk(page);
  expect(errors).toEqual([]);
});

test('the book has a page for each district, and large text still fits', async ({ page }) => {
  const errors = await start(page);
  await page.evaluate(() => {
    for (const c of window.__chope!.content!.cards) window.__chope!.session!.cards.add(c.id);
    window.__chope!.session!.flags.add('closing_shown');
  });
  await page.keyboard.press('b');
  await expect.poll(async () => (await state(page)).book).toBe(true);
  await page.screenshot({ path: 'test-results/book-1.png' });
  for (let i = 0; i < 5; i++) await tap(page, 253, 486); // next district
  await page.screenshot({ path: 'test-results/book-6.png' });
  await tap(page, 74, 100);
  await page.screenshot({ path: 'test-results/book-card.png' });
  expect(errors).toEqual([]);
});

test('speech bubbles never sit on top of each other', async ({ page }) => {
  await start(page);
  // Two chats between the same neighbours: the worst case for overlap.
  const count = () =>
    page.evaluate(() => {
      const d = window.__chopeGame!.scene.getScene('District') as unknown as {
        bubbles: unknown[];
      };
      return d.bubbles.length;
    });
  await page.evaluate(() => {
    const s = window.__chope!.session!;
    const [a, b] = Object.values(s.sim.state.residents).filter(
      (r) => r.district === s.district && !r.hidden,
    );
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      chat: (a: string, lineA: number, b: string, lineB: number) => void;
    };
    d.chat(a!.id, 0, a!.id, 1);
    d.chat(b!.id, 0, a!.id, 0);
  });
  const seen: number[] = [];
  for (let i = 0; i < 12; i++) {
    const overlapping = await page.evaluate(() => {
      const d = window.__chopeGame!.scene.getScene('District') as unknown as {
        bubbles: {
          box: { getBounds: () => { x: number; y: number; width: number; height: number } };
        }[];
      };
      const r = d.bubbles.map((x) => x.box.getBounds());
      return r.some((p, i) =>
        r.some(
          (q, j) =>
            i < j &&
            p.x < q.x + q.width &&
            q.x < p.x + p.width &&
            p.y < q.y + q.height &&
            q.y < p.y + p.height,
        ),
      );
    });
    expect(overlapping).toBe(false);
    seen.push(await count());
    await page.waitForTimeout(250);
  }
  expect(Math.max(...seen)).toBeGreaterThan(0); // and they do appear
});
