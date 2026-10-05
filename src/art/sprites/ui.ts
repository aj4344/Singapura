// UI pieces for nine-slice panels, buttons and speech bubbles.
import { draw } from '../grid';

/** 12×12 sources sliced 4/4/4/4 by NineSlice. */
export const UI_PIECES = {
  panel: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'n');
    g.frame(1, 1, 10, 10, 't');
    g.hline(2, 9, 0, 'k').hline(2, 9, 11, 'k').vline(0, 2, 9, 'k').vline(11, 2, 9, 'k');
    g.set(1, 1, 'k').set(10, 1, 'k').set(1, 10, 'k').set(10, 10, 'k');
  }),
  panel_light: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'b');
    g.frame(1, 1, 10, 10, 'f');
    g.hline(2, 9, 0, 'k').hline(2, 9, 11, 'k').vline(0, 2, 9, 'k').vline(11, 2, 9, 'k');
    g.set(1, 1, 'k').set(10, 1, 'k').set(1, 10, 'k').set(10, 10, 'k');
    g.hline(2, 9, 10, 'y');
  }),
  button: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'y');
    g.hline(2, 9, 1, 'f');
    g.hline(2, 9, 9, 'r').hline(2, 9, 10, 'r');
    g.hline(2, 9, 0, 'k').hline(2, 9, 11, 'k').vline(0, 2, 9, 'k').vline(11, 2, 9, 'k');
    g.set(1, 1, 'k').set(10, 1, 'k').set(1, 10, 'k').set(10, 10, 'k');
  }),
  button_dark: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'n');
    g.hline(2, 9, 1, 't');
    g.hline(2, 9, 9, 'k').hline(2, 9, 10, 'k');
    g.hline(2, 9, 0, 'k').hline(2, 9, 11, 'k').vline(0, 2, 9, 'k').vline(11, 2, 9, 'k');
    g.set(1, 1, 'k').set(10, 1, 'k').set(1, 10, 'k').set(10, 10, 'k');
  }),
  bubble: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'b');
    g.hline(2, 9, 0, 'k').hline(2, 9, 11, 'k').vline(0, 2, 9, 'k').vline(11, 2, 9, 'k');
    g.set(1, 1, 'k').set(10, 1, 'k').set(1, 10, 'k').set(10, 10, 'k');
  }),
  bubble_tail: draw(7, 5, (g) => {
    g.rect(1, 0, 5, 1, 'b');
    g.rect(2, 1, 3, 1, 'b');
    g.set(3, 2, 'b');
    g.set(0, 0, 'k')
      .set(6, 0, 'k')
      .set(1, 1, 'k')
      .set(5, 1, 'k')
      .set(2, 2, 'k')
      .set(4, 2, 'k')
      .set(3, 3, 'k');
  }),
  slot: draw(12, 12, (g) => {
    g.rect(1, 1, 10, 10, 'k');
    g.frame(0, 0, 12, 12, 'n');
  }),
};
