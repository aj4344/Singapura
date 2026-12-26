// Draw the residents from sim state. Reads only; never changes the sim.
import type Phaser from 'phaser';
import { CHAR_FOOT_Y, CHAR_H, POSES, type Pose } from '../../art/sprites/characters';
import { frameOf } from '../../art/textures';
import type { ResidentState } from '../../sim';
import { TILE } from '../constants';
import type { Session } from '../session';

/** World pixel position of the feet of someone standing on tile position (x, y). */
export const feet = (x: number, y: number) => ({
  x: x * TILE + TILE / 2,
  y: y * TILE + (TILE * 3) / 4,
});

/** What a resident should look like: a looping animation, or a single frame. */
export function lookFor(r: ResidentState): { anim: string } | { frame: string } {
  const walk = `${r.id}/walk/${r.facing}`;
  if (r.move) return { anim: walk };
  const pose = POSES.includes(r.action as Pose) ? (r.action as Pose) : null;
  if (pose) return { anim: `${r.id}/pose/${pose}` };
  if (r.seated) return { frame: `char/${r.id}/sit/${r.facing}` };
  return { frame: `char/${r.id}/walk/${r.facing}/0` };
}

export class ActorSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  private current = '';

  constructor(scene: Phaser.Scene, id: string) {
    const s = frameOf('shadow');
    this.shadow = scene.add.image(0, 0, s.key, s.frame).setAlpha(0.3);
    const f = frameOf(`char/${id}/walk/down/0`);
    this.sprite = scene.add.sprite(0, 0, f.key, f.frame).setOrigin(0.5, CHAR_FOOT_Y / CHAR_H);
  }

  setVisible(v: boolean): void {
    this.sprite.setVisible(v);
    this.shadow.setVisible(v);
  }

  place(x: number, y: number): void {
    const p = feet(x, y);
    this.sprite.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y);
    this.shadow.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y - 0.5);
  }

  show(look: { anim: string } | { frame: string }): void {
    const name = 'anim' in look ? look.anim : look.frame;
    if (name === this.current) return;
    this.current = name;
    if ('anim' in look) this.sprite.play(look.anim);
    else {
      const f = frameOf(look.frame);
      this.sprite.stop();
      this.sprite.setTexture(f.key, f.frame);
    }
  }
}

export class ResidentViews {
  private readonly actors = new Map<string, ActorSprite>();
  private readonly trays = new Map<string, Phaser.GameObjects.Image>();
  private readonly tissues = new Map<string, Phaser.GameObjects.Image>();

  constructor(
    scene: Phaser.Scene,
    private readonly session: Session,
  ) {
    const tray = frameOf('tray');
    for (const id of session.sim.world.residentIds) {
      this.actors.set(id, new ActorSprite(scene, id));
      this.trays.set(id, scene.add.image(0, 0, tray.key, tray.frame).setVisible(false));
    }
    const tissue = frameOf('tissue');
    const hawker = session.sim.state.hawkers[session.district];
    for (const seat of hawker?.seats ?? []) {
      const spot = session.sim.world.spot(session.district, seat.spot);
      this.tissues.set(
        seat.spot,
        scene.add
          .image(spot.x * TILE + 8, spot.y * TILE + 9, tissue.key, tissue.frame)
          .setDepth(spot.y * TILE + 6)
          .setVisible(false),
      );
    }
  }

  /** Where a visible resident is drawn, in tile units; null if not on screen. */
  position(id: string): { x: number; y: number } | null {
    const r = this.session.sim.state.residents[id];
    if (!r || r.district !== this.session.district || r.hidden) return null;
    const prev = this.session.previous.get(id);
    // Arrivals teleport to the station: don't slide across the map.
    if (!prev || Math.hypot(prev.x - r.x, prev.y - r.y) > 1) return { x: r.x, y: r.y };
    const a = this.session.alpha;
    return { x: prev.x + (r.x - prev.x) * a, y: prev.y + (r.y - prev.y) * a };
  }

  sprite(id: string): Phaser.GameObjects.Sprite {
    return this.actors.get(id)!.sprite;
  }

  update(): void {
    const { sim, district } = this.session;
    for (const [id, actor] of this.actors) {
      const r = sim.state.residents[id]!;
      const pos = this.position(id);
      actor.setVisible(!!pos);
      const tray = this.trays.get(id)!;
      tray.setVisible(!!pos && r.carrying !== null);
      if (!pos) continue;
      actor.place(pos.x, pos.y);
      actor.show(lookFor(r));
      if (r.carrying) {
        const p = feet(pos.x, pos.y);
        tray.setPosition(Math.round(p.x), Math.round(p.y) - 7).setDepth(p.y + 0.5);
      }
    }
    for (const seat of sim.state.hawkers[district]?.seats ?? [])
      this.tissues.get(seat.spot)?.setVisible(seat.chopedBy !== null);
  }
}
