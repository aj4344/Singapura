// The MRT ride (PRD §3.1): train cars, the viaduct they run on, and a cloud. The coloured stripe
// along the train is left dark here; the Transit scene paints it in the colour of the line.
import { draw, type PixelGrid } from '../grid';

export const CAR_W = 88;
export const CAR_H = 34;
/** Where the line-coloured stripe goes on a car: [y, height]. */
export const STRIPE: readonly [number, number] = [22, 3];

function car(cab: boolean): PixelGrid {
  return draw(CAR_W, CAR_H, (g) => {
    g.rect(0, 3, 87, 26, 'b');
    g.hline(2, 84, 2, 'b');
    g.hline(8, 30, 1, 's').hline(52, 74, 1, 's');
    // windows and two pairs of doors
    for (const x of [4, 32, 40, 68]) g.rect(x, 8, 7, 9, 'n').rect(x + 1, 9, 5, 7, 's');
    for (const x of [16, 52]) {
      g.rect(x, 6, 12, 21, 's');
      g.rect(x + 1, 8, 4, 9, 'n').rect(x + 7, 8, 4, 9, 'n');
      g.vline(x + 5, 6, 26, 'n').vline(x + 6, 6, 26, 'n');
    }
    // passengers' heads behind the glass
    for (const [x, c] of [
      [6, '2'],
      [34, '1'],
      [42, '3'],
      [70, '1'],
    ] as const)
      g.rect(x, 12, 3, 4, c).hline(x, x + 2, 11, 'k');
    g.rect(0, STRIPE[0], 87, STRIPE[1], 'n');
    g.hline(0, 86, 28, 'n');
    for (const x of [8, 18, 60, 70]) g.rect(x, 29, 7, 3, 'n');
    if (cab) {
      // a sloped front with a windscreen and a headlight
      g.erase(84, 0, 4, 6).erase(86, 6, 2, 5);
      g.rect(78, 7, 7, 10, 'n').rect(79, 8, 5, 6, 'c');
      g.rect(84, 24, 2, 3, 'y');
    } else g.rect(86, 8, 2, 18, 'n');
    g.outline('k');
  });
}

/** The glass of a car, lit from inside. */
const windows = draw(CAR_W, CAR_H, (g) => {
  for (const x of [4, 32, 40, 68]) g.rect(x + 1, 9, 5, 7, 'f');
  for (const x of [16, 52]) g.rect(x + 1, 8, 4, 9, 'f').rect(x + 7, 8, 4, 9, 'f');
  for (const x of [6, 34, 42, 70]) g.rect(x, 11, 3, 5, 'n');
});

export const TRAIN: Record<string, PixelGrid> = {
  car: car(false),
  cab: car(true),
  windows,
  /** A repeating piece of elevated track with one pillar. */
  viaduct: draw(48, 56, (g) => {
    g.rect(0, 0, 48, 3, 'n');
    for (let x = 1; x < 48; x += 4) g.hline(x, x + 1, 0, 's');
    g.rect(0, 3, 48, 9, 'b');
    g.hline(0, 47, 4, 'f').hline(0, 47, 11, 'n');
    g.rect(16, 12, 16, 3, 'b').hline(17, 30, 14, 'n');
    g.rect(19, 15, 10, 41, 'b');
    g.vline(27, 15, 55, 's').vline(28, 15, 55, 'n').vline(19, 15, 55, 'f');
  }),
  cloud: draw(40, 14, (g) => {
    g.ellipse(0, 5, 22, 9, 'b').ellipse(9, 0, 18, 12, 'b').ellipse(20, 4, 20, 10, 'b');
  }),
};
