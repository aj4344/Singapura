import { expect, test, type Page } from '@playwright/test';

async function start(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/?e2e&seed=42');
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('UI'));
  return errors;
}

const scene = (page: Page) =>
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
      cards: [...s.cards],
      minute: s.sim.state.minute,
      book: g.scene.isActive('Book'),
      paused: s.paused,
    };
  });

/** Put a resident on screen and open their dialogue. */
const talkTo = (page: Page, id: string) =>
  page.evaluate((who) => {
    const s = window.__chope!.session!;
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
      talkTo(id: string): void;
    };
    const r = s.sim.state.residents[who]!;
    r.hidden = false;
    r.district = s.district;
    d.player.x = r.x;
    d.player.y = r.y;
    d.talkTo(who);
  }, id);

/** Press E until the dialogue ends, always taking the first choice. */
async function finishTalk(page: Page): Promise<void> {
  for (let i = 0; i < 60 && (await scene(page)).talking; i++) {
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
  }
}

test('walk with the keys and by tapping', async ({ page }) => {
  const errors = await start(page);
  const before = (await scene(page)).player;
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1000);
  await page.keyboard.up('ArrowUp');
  const after = (await scene(page)).player;
  expect(after.y).toBeLessThan(before.y - 2);

  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.2);
  await page.waitForTimeout(1500);
  expect((await scene(page)).player.y).toBeLessThan(after.y - 2);
  expect(errors).toEqual([]);
});

test('talk to a resident, earn a card and read it in the book', async ({ page }) => {
  const errors = await start(page);
  await talkTo(page, 'rachel');
  await expect.poll(async () => (await scene(page)).talking?.resident).toBe('rachel');
  await finishTalk(page);
  expect((await scene(page)).talking).toBeNull();
  expect((await scene(page)).cards).toEqual(['chope']);

  await page.waitForTimeout(400);
  await page.keyboard.press('e'); // close the new-card popup if it is still up
  await page.waitForTimeout(400);
  await page.keyboard.press('b');
  await expect.poll(async () => (await scene(page)).book).toBe(true);
  const paused = (await scene(page)).minute;
  await page.waitForTimeout(1200);
  expect((await scene(page)).minute).toBe(paused);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await scene(page)).book).toBe(false);
  await expect.poll(async () => (await scene(page)).minute).toBeGreaterThan(paused);
  expect(errors).toEqual([]);
});

test('every Teck Lim card can be earned by talking', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await start(page);
  const givers = ['rachel', 'raju', 'rosnah', 'siti', 'nathan', 'tan', 'aisyah', 'goh'];
  for (const who of givers) {
    await talkTo(page, who);
    await finishTalk(page);
    await page.waitForTimeout(300);
    await page.keyboard.press('e');
    await page.waitForTimeout(300);
  }
  expect((await scene(page)).cards).toHaveLength(8);
  expect(errors).toEqual([]);
});

// Phaser re-delivers an earlier key when a second one lands in the same frame.
test('keys pressed in quick succession each count once', async ({ page }) => {
  const errors = await start(page);
  await page.keyboard.press('b');
  await expect.poll(async () => (await scene(page)).book).toBe(true);
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const book = await page.evaluate(() => {
    const b = window.__chopeGame!.scene.getScene('Book') as unknown as {
      selected: number;
      open: { id: string } | null;
    };
    return { selected: b.selected, open: b.open?.id ?? null };
  });
  expect(book).toEqual({ selected: 1, open: 'kopi' });
  expect(errors).toEqual([]);
});

test('everything works by tapping alone', async ({ page }) => {
  const errors = await start(page);
  const box = (await page.locator('canvas').boundingBox())!;
  /** Tap a point given in the game's 288×512 space. */
  const tap = async (x: number, y: number) => {
    await page.mouse.click(box.x + (x / 288) * box.width, box.y + (y / 512) * box.height);
    await page.waitForTimeout(300);
  };

  // Stand a few tiles below the kopi stall, then tap the hawker behind it.
  await page.evaluate(() => {
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      player: { x: number; y: number };
    };
    d.player.x = 4;
    d.player.y = 22;
  });
  await page.waitForTimeout(1500);
  const raju = await page.evaluate(() => {
    const d = window.__chopeGame!.scene.getScene('District') as unknown as {
      views: { sprite(id: string): { x: number; y: number } };
      cameras: { main: { worldView: { x: number; y: number } } };
    };
    const s = d.views.sprite('raju');
    const view = d.cameras.main.worldView;
    return { x: s.x - view.x, y: s.y - view.y - 10 };
  });
  await tap(raju.x, raju.y);
  await expect.poll(async () => (await scene(page)).talking?.resident).toBe('raju');
  const stood = (await scene(page)).player;

  // Tap through the lines until the choices show, then tap the first choice.
  for (let i = 0; i < 20; i++) {
    const count = await page.evaluate(() => {
      const ui = window.__chopeGame!.scene.getScene('UI') as unknown as {
        choiceLayer: unknown;
        talk: { conversation: { choices: string[] } } | null;
      };
      return ui.choiceLayer ? ui.talk!.conversation.choices.length : 0;
    });
    if (count) {
      await tap(144, 292 - count * 30 - 2 + 14);
      break;
    }
    await tap(144, 450);
  }
  for (let i = 0; i < 40 && (await scene(page)).talking; i++) await tap(144, 450);
  expect((await scene(page)).cards).toEqual(['kopi']);
  await tap(144, 225); // close the new-card popup
  expect((await scene(page)).player).toEqual(stood); // UI taps never move the player

  await tap(150, 19); // the top bar is not part of the world
  await page.waitForTimeout(500);
  expect((await scene(page)).player).toEqual(stood);

  await tap(262, 487); // book button
  await expect.poll(async () => (await scene(page)).book).toBe(true);
  await tap(214, 111); // the kopi card
  await tap(144, 486); // back
  await tap(144, 486); // close
  await expect.poll(async () => (await scene(page)).book).toBe(false);
  expect((await scene(page)).player).toEqual(stood);
  expect(errors).toEqual([]);
});

test('leaving with Escape mid-explanation still keeps the card', async ({ page }) => {
  const errors = await start(page);
  await talkTo(page, 'rachel');
  const unlocking = () =>
    page.evaluate(() => {
      const ui = window.__chopeGame!.scene.getScene('UI') as unknown as {
        talk: { conversation: { unlock: string | null } } | null;
      };
      return ui.talk?.conversation.unlock ?? null;
    });
  for (let i = 0; i < 30 && !(await unlocking()); i++) {
    await page.keyboard.press('e');
    await page.waitForTimeout(150);
  }
  expect(await unlocking()).toBe('chope');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect((await scene(page)).talking).toBeNull();
  expect((await scene(page)).cards).toEqual(['chope']);
  expect(errors).toEqual([]);
});
