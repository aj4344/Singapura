// The game is portrait, so a phone on its side shows only a narrow strip of it. A small note in
// the spare margin asks for the phone to be turned upright. Desktop windows never see it.
import { NAME_TO_HEX } from '../art/palette';

/** Above this height there is room to play on a sideways screen (tablets). */
const LOW_SCREEN = 560;

export function installRotateHint(text: string): void {
  const note = document.createElement('div');
  note.id = 'rotate-hint';
  note.textContent = text;
  note.style.cssText =
    'position:fixed;left:8px;top:50%;transform:translateY(-50%);box-sizing:border-box;' +
    'padding:10px;font:16px monospace;text-align:center;pointer-events:none;' +
    `color:${NAME_TO_HEX.bone};background:${NAME_TO_HEX.night};border:2px solid ${NAME_TO_HEX.teal}`;
  document.body.appendChild(note);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const update = () => {
    const { innerWidth: w, innerHeight: h } = window;
    note.style.display = touch && w > h && h < LOW_SCREEN ? 'block' : 'none';
    // The canvas is 9:16 and centred: the note takes the margin to its left.
    note.style.width = `${Math.floor((w - (h * 9) / 16) / 2) - 16}px`;
  };
  update();
  window.addEventListener('resize', update);
}
