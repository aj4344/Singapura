// window.__chope: a small remote control for browser tests and screenshots. Only installed with
// ?e2e or ?debug=1, never in normal play.
import type Phaser from 'phaser';
import type { WeatherKind } from '../shared/ids';
import { parseTime, tickAt } from '../sim/clock';
import { session } from './runtime';
import type { DistrictScene } from './scenes/DistrictScene';
import type { UIScene } from './scenes/UIScene';

export function installTestApi(game: Phaser.Game): void {
  const district = () => game.scene.getScene('District') as DistrictScene;
  const ui = () => game.scene.getScene('UI') as UIScene;
  const api = {
    ready: () => game.scene.isActive('District') && district().ready,
    /** The district on screen, or null while travelling or at the title. */
    district: () =>
      game.scene.isActive('District') && district().ready ? district().districtId : null,
    scenes: () => game.scene.getScenes(true).map((s) => s.scene.key),
    /** How much is alive, to notice leaks over many trips. */
    alive: () => ({
      district: district().children.length,
      ui: ui().children.length,
      textures: game.textures.getTextureKeys().length,
      tweens: district().tweens.getTweens().length,
    }),
    target: () => district().target(),
    /** Is a resident drawn right now, and how solid? */
    drawn: (id: string) => district().drawn(id),
    session,
    /** Run the sim forward to the next time the clock shows HH:MM. */
    advanceTo(hhmm: string) {
      const { sim } = session();
      let target = tickAt(sim.state.day, parseTime(hhmm));
      if (target <= sim.state.tick) target = tickAt(sim.state.day + 1, parseTime(hhmm));
      sim.run(target - sim.state.tick);
    },
    weather: (w: WeatherKind | null) => session().sim.commands.forceWeather(w),
    teleport: (x: number, y: number) => district().teleport(x, y),
    /** Stand a few steps away from a resident, on open ground. False if they are not here. */
    approach(id: string) {
      const r = session().sim.state.residents[id]!;
      if (r.district !== district().districtId || r.hidden || r.move) return false;
      const spot = district()
        .openGround()
        .map((p) => ({ p, d: Math.abs(Math.hypot(p.x - r.x, p.y - r.y) - 4) }))
        .sort((a, b) => a.d - b.d)[0]!.p;
      district().teleport(spot.x, spot.y);
      return true;
    },
    /** Where a resident is on the page, in CSS pixels. */
    onPage(id: string) {
      const at = district().screenPosition(id);
      const box = game.canvas.getBoundingClientRect();
      const k = box.width / game.scale.gameSize.width;
      return { x: box.left + at.x * k, y: box.top + at.y * k };
    },
    residents: () => Object.keys(session().sim.state.residents),
    player: () => ({ x: district().body.x, y: district().body.y }),
    nearest: () => district().nearest(),
    talk: (id: string) => district().talk(id),
    dialogue: () => ui().dialogueSnapshot(),
    fps: () => game.loop.actualFps,
  };
  Object.assign(window, { __chope: api });
}
