import { expect, test as base, type Page } from '@playwright/test';

/** The part of window.__chope (src/game/testApi.ts) the tests use. */
interface TestApi {
  ready(): boolean;
  session(): {
    cards: Set<string>;
    met: Set<string>;
    paused: boolean;
    transportCard: boolean;
    sim: { state: { tick: number; minute: number } };
    content: { cards: { id: string }[] };
  };
  advanceTo(hhmm: string): void;
  weather(w: 'clear' | 'rain' | null): void;
  teleport(x: number, y: number): void;
  approach(id: string): boolean;
  onPage(id: string): { x: number; y: number };
  player(): { x: number; y: number };
  nearest(): string | null;
  dialogue(): { text: string; typed: boolean; choices: string[] } | null;
  fps(): number;
  district(): string | null;
  scenes(): string[];
  alive(): Record<'district' | 'ui' | 'textures' | 'tweens', number>;
  target(): { kind: 'talk'; id: string } | { kind: 'station' } | null;
  drawn(id: string): number;
}
declare global {
  interface Window {
    __chope: TestApi;
  }
}

/** Committed screenshots are only rewritten on request: `UPDATE_SCREENSHOTS=1 npm run e2e`. */
export const SHOTS = process.env.UPDATE_SCREENSHOTS ? 'docs/screenshots' : 'test-results/shots';

/** Every test fails if the page logs an error. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(String(e)));
    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

export async function openTitle(page: Page, query = ''): Promise<void> {
  await page.goto(`/?e2e&seed=42${query}`);
  await page.waitForFunction(() => window.__chopeGame?.scene.isActive('Title'));
  await page.waitForTimeout(200);
}

export async function waitForDistrict(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__chope.ready());
}

/** Start in Teck Lim, without the airport introduction. */
export async function start(page: Page, query = ''): Promise<void> {
  await openTitle(page, `&fresh${query}`);
  await page.keyboard.press('Enter');
  await waitForDistrict(page);
}

export const dialogue = (page: Page) => page.evaluate(() => window.__chope.dialogue());
export const cards = (page: Page) =>
  page.evaluate(() => [...window.__chope.session().cards].sort());
export const player = (page: Page) => page.evaluate(() => window.__chope.player());

/** Play a conversation to its end, picking the choice that `wanted` finds, else the last one. */
export async function converse(page: Page, wanted: RegExp): Promise<string[]> {
  const heard: string[] = [];
  for (let i = 0; i < 80; i++) {
    const d = await dialogue(page);
    if (!d) return heard;
    if (heard.at(-1) !== d.text) heard.push(d.text);
    if (d.typed && d.choices.length > 0) {
      const hit = d.choices.findIndex((c) => wanted.test(c));
      await page.keyboard.press(`Digit${(hit < 0 ? d.choices.length - 1 : hit) + 1}`);
    } else await page.keyboard.press('Space');
    await page.waitForTimeout(40);
  }
  throw new Error(`conversation never ended: ${heard.join(' / ')}`);
}
