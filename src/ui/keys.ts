// Key presses for scenes. Phaser replays its whole key queue each time another key event lands in
// the same frame, so quick typing would trigger actions twice. Here every press counts once, and
// for one scene only.
import type Phaser from 'phaser';

const handled = new WeakSet<KeyboardEvent>();

export function onKeyPress(scene: Phaser.Scene, fn: (e: KeyboardEvent) => void): void {
  scene.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
    if (handled.has(e)) return;
    handled.add(e);
    fn(e);
  });
}
