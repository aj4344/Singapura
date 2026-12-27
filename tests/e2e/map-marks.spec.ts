// The MRT map shows which stations still have cards to find.
import { expect, test, type Page } from '@playwright/test';
import { start } from './helpers';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const map = (page: Page) =>
  page.evaluate(() => {
    const scene = window.__chopeGame!.scene.getScene('MrtMap') as unknown as {
      cardMarks: (Box & { station: string; count: number })[];
      children: {
        list: {
          text?: string;
          x: number;
          y: number;
          width: number;
          height: number;
          originX: number;
          originY: number;
        }[];
      };
    };
    const texts = scene.children.list
      .filter((o) => o.text)
      .map((o) => ({
        text: o.text!,
        x: o.x - o.width * o.originX,
        y: o.y - o.height * o.originY,
        w: o.width,
        h: o.height,
      }));
    return { marks: scene.cardMarks, texts };
  });

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

async function openMap(page: Page) {
  await page.keyboard.press('m');
  await expect
    .poll(() => page.evaluate(() => window.__chopeGame!.scene.isActive('MrtMap')))
    .toBe(true);
  await page.waitForTimeout(200);
}

test('stations with cards left are marked, clear of names and dots', async ({ page }) => {
  const errors = await start(page);
  await openMap(page);
  const { marks, texts } = await map(page);
  expect(marks.map((m) => m.station).sort()).toEqual(
    ['bugis', 'chinatown', 'little_india', 'marina_bay', 'orchard', 'teck_lim'].sort(),
  );
  const stations = await page.evaluate(() => window.__chope!.content!.mrt.stations);
  for (const m of marks) {
    // The only text on a mark is its own count.
    const on = texts.filter((t) => overlaps(m, t));
    expect(
      on.map((t) => t.text),
      m.station,
    ).toEqual([String(m.count)]);
    for (const s of stations) {
      const dot = { x: s.map.x - 7, y: s.map.y - 7, w: 14, h: 14 };
      expect(overlaps(m, dot), `${m.station} over ${s.id}`).toBe(false);
    }
    expect(m.x).toBeGreaterThanOrEqual(4);
    expect(m.x + m.w).toBeLessThanOrEqual(284);
  }

  expect(marks.find((m) => m.station === 'marina_bay')!.count).toBe(4);
  expect(marks.find((m) => m.station === 'teck_lim')!.count).toBe(8);

  // Once a district is finished, its mark goes.
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const s = window.__chope!.session!;
    for (const c of s.content.cards) if (c.district === 'marina_bay') s.cards.add(c.id);
  });
  await openMap(page);
  expect((await map(page)).marks.map((m) => m.station)).not.toContain('marina_bay');
  expect(errors).toEqual([]);
});

test('the longest trip details stay above the buttons', async ({ page }) => {
  await start(page);
  // Every trip between two districts, seen away from a station: that adds the most lines.
  const worst = await page.evaluate(async () => {
    const g = window.__chopeGame!;
    const session = window.__chope!.session! as unknown as { district: string };
    const stations = window.__chope!.content!.mrt.stations;
    const home = session.district;
    let worst = { bottom: 0, text: '' };
    const frame = () => new Promise((done) => setTimeout(done, 80));
    for (const from of stations.filter((s) => s.district)) {
      session.district = from.district!;
      g.scene.getScene('UI').scene.launch('MrtMap', { canTravel: false });
      await frame();
      const map = g.scene.getScene('MrtMap') as unknown as {
        select: (id: string) => void;
        info: { text: string; y: number; height: number };
      };
      for (const to of stations) {
        map.select(to.id);
        const bottom = map.info.y + map.info.height;
        if (bottom > worst.bottom) worst = { bottom, text: `${from.id}: ${map.info.text}` };
      }
      g.scene.stop('MrtMap');
      await frame();
    }
    session.district = home;
    return worst;
  });
  expect(worst.bottom, worst.text).toBeLessThanOrEqual(466);
});
