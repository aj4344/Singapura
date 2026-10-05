// Dev helper: screenshot the game canvas at high resolution for visual QA.
//   npx tsx tools/shot.ts <url> <out.png> [--scale 3] [--wait 1500] [--eval "<js>"]... [--clip x,y,w,h]
// Each --eval runs in the page (in order, with --wait between them) before the capture.
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const url = args[0];
const out = args[1];
if (!url || !out) {
  console.error('usage: tsx tools/shot.ts <url> <out.png> [--scale n] [--wait ms] [--eval js]...');
  process.exit(1);
}
let scale = 3;
let wait = 1500;
const evals: string[] = [];
let clip: { x: number; y: number; width: number; height: number } | undefined;
for (let i = 2; i < args.length; i++) {
  if (args[i] === '--scale') scale = Number(args[++i]);
  else if (args[i] === '--wait') wait = Number(args[++i]);
  else if (args[i] === '--eval') evals.push(args[++i]!);
  else if (args[i] === '--clip') {
    const [x, y, width, height] = args[++i]!.split(',').map(Number) as [
      number,
      number,
      number,
      number,
    ];
    clip = { x, y, width, height };
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 288, height: 512 },
  deviceScaleFactor: scale,
});
const errors: string[] = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForTimeout(wait);
for (const js of evals) {
  await page.evaluate(js);
  await page.waitForTimeout(wait);
}
if (clip) await page.screenshot({ path: out, clip });
else await page.locator('canvas').screenshot({ path: out });
await browser.close();
if (errors.length) console.error('console errors:\n' + errors.join('\n'));
console.log(`saved ${out}`);
