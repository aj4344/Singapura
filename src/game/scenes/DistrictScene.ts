// The district on screen: map, residents, the player, camera and input. The sim is stepped here
// and only ever changed through its commands.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { frameOf, PLAYER_ID } from '../../art/textures';
import { teachable } from '../../dialogue/runner';
import { timeOfDay } from '../../sim/clock';
import { pixelText } from '../../ui/text';
import { GAME_W, TILE } from '../constants';
import { approachTile, Player } from '../player';
import { saveNow } from '../persist';
import { textScale } from '../settings';
import { Effects } from '../render/effects';
import { ActorSprite, feet, ResidentViews } from '../render/residents';
import { Sky } from '../render/sky';
import { DEPTH, drawMap } from '../render/world';
import { runtime } from '../runtime';
import type { Session } from '../session';
import type { UIScene } from './UIScene';

/** How close (in tiles) the player must be to talk: enough to reach over a stall counter. */
export const TALK_RANGE = 2.2;
const BUBBLE_MS = 2200;
const STEP_EVERY_S = 0.28;
const SAVE_EVERY_S = 10;
/** How often to work out who has something new to teach. */
const MARK_EVERY_MS = 500;

interface Bubble {
  who: string;
  box: Phaser.GameObjects.Container;
  until: number;
}

export class DistrictScene extends Phaser.Scene {
  private session!: Session;
  private views!: ResidentViews;
  private sky!: Sky;
  private player!: Player;
  private avatar!: ActorSprite;
  private prompt!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private pendingTalk: string | null = null;
  private pendingMap = false;
  private bubbles: Bubble[] = [];
  private effects!: Effects;
  private sinceStep = 0;
  private sinceSave = 0;
  private readonly marks = new Map<string, Phaser.GameObjects.Image>();
  private learners: string[] = [];
  private markAt = 0;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super('District');
  }

  private get ui(): UIScene {
    return this.scene.get('UI') as UIScene;
  }

  create(data: { arrived?: boolean } = {}): void {
    this.session = runtime.session!;
    const { map, sim, district } = this.session;
    const lights = drawMap(this, map);
    this.views = new ResidentViews(this, this.session);
    this.sky = new Sky(this, lights);

    const meta = sim.world.district(district).meta;
    const spawn = sim.world.spot(district, meta.spawn);
    let at = this.session.player ?? { x: spawn.x, y: spawn.y, facing: 'up' as const };
    // A saved position can be inside something if the map has changed since.
    if (!this.session.grid.walkable(Math.round(at.x), Math.round(at.y)))
      at = { x: spawn.x, y: spawn.y, facing: 'up' };
    this.player = new Player(at.x, at.y);
    this.player.facing = at.facing;
    this.bubbles = [];
    this.marks.clear(); // the old images went with the last district
    this.learners = [];
    this.markAt = 0;
    this.pendingTalk = null;
    this.pendingMap = false;
    this.avatar = new ActorSprite(this, PLAYER_ID);
    this.avatar.place(this.player.x, this.player.y);

    const talk = frameOf('icon/ui_talk');
    this.prompt = this.add.image(0, 0, talk.key, talk.frame).setDepth(DEPTH.bubbles);
    this.prompt.setVisible(false);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.width * TILE, map.height * TILE);
    cam.startFollow(this.avatar.sprite, true, 0.15, 0.15);
    cam.centerOn(this.avatar.sprite.x, this.avatar.sprite.y);
    cam.setBackgroundColor(col('leaf'));

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p.worldX, p.worldY));

    this.unsubscribe = sim.onEvent((e) => {
      if (e.type === 'chatter' && e.district === district) this.chat(e.a, e.lineA, e.b, e.lineB);
    });
    this.events.once('shutdown', () => this.unsubscribe?.());
    this.sinceStep = 0;
    this.sinceSave = 0;
    this.effects = new Effects(
      this,
      !!this.session.content.districts[district]!.meta.features.parallaxSky,
    );
    // Always pass the data: Phaser keeps a scene's last start data until it is replaced.
    this.scene.launch('UI', { quiet: false });
    if (data.arrived) runtime.sound.play('chime');
    this.events.once('shutdown', () => runtime.sound.loop('rain', 0));
    this.welcome();
    saveNow();
  }

  /** During the intro, the district's greeter speaks to the player on arrival. */
  private welcome(): void {
    const { flags, content, district } = this.session;
    const meta = content.districts[district]!.meta;
    const greeter = meta.greeter;
    if (!greeter || flags.has('intro_done')) return;
    // Arriving from the intro train ends the intro.
    if (!meta.intro) flags.add('intro_done');
    this.time.delayedCall(700, () => this.talkTo(greeter));
  }

  /** Close enough to the station entrance to board a train. */
  atStation(): boolean {
    const { sim, district } = this.session;
    const s = sim.world.district(district).stationSpot;
    return Math.hypot(this.player.x - s.x, this.player.y - s.y) <= 2.5;
  }

  openMap(): void {
    if (this.ui.blocking) return;
    this.pendingMap = false;
    this.player.stop();
    this.session.paused = true;
    this.scene.launch('MrtMap', { canTravel: this.atStation() });
    this.scene.bringToTop('MrtMap');
  }

  private tappedEntrance(wx: number, wy: number): boolean {
    for (const layer of this.session.map.layers) {
      if (layer.type !== 'objectgroup') continue;
      for (const o of layer.objects)
        if (
          o.name === 'mrt_entrance' &&
          wx >= o.x &&
          wx < o.x + o.width &&
          wy >= o.y &&
          wy < o.y + o.height
        )
          return true;
    }
    return false;
  }

  /** The nearest resident the player could talk to right now. */
  nearby(): string | null {
    let best: string | null = null;
    let bestD = TALK_RANGE;
    for (const id of this.session.sim.world.residentIds) {
      const p = this.views.position(id);
      if (!p) continue;
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d <= bestD) {
        best = id;
        bestD = d;
      }
    }
    return best;
  }

  talkTo(id: string): void {
    const p = this.views.position(id);
    if (!p) return;
    this.pendingTalk = null;
    this.player.stop();
    const dx = p.x - this.player.x;
    const dy = p.y - this.player.y;
    this.player.facing =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.ui.openDialogue(id);
  }

  talkNearby(): void {
    const id = this.nearby();
    if (id) this.talkTo(id);
  }

  /** Residents with a marker over them: they can still teach a card. */
  get marked(): string[] {
    return [...this.marks].filter(([, m]) => m.visible).map(([id]) => id);
  }

  private findLearners(): string[] {
    const { content, met, cards, district, sim } = this.session;
    const { now } = this.session.guide();
    return content.residents
      .filter(
        (r) =>
          sim.state.residents[r.id]?.district === district &&
          teachable(content.dialogues[r.dialogueId]!, {
            ...now,
            district,
            cards,
            met: met.has(r.id),
          }).length > 0,
      )
      .map((r) => r.id);
  }

  /** A card icon over anyone with something new, out of the way of prompts and speech. */
  private updateMarks(near: string | null): void {
    if (this.time.now >= this.markAt) {
      this.markAt = this.time.now + MARK_EVERY_MS;
      this.learners = this.findLearners();
    }
    const show = new Set(
      this.learners.filter(
        (id) => id !== near && this.views.position(id) && !this.bubbles.some((b) => b.who === id),
      ),
    );
    const icon = frameOf('icon/ui_card');
    for (const id of show)
      if (!this.marks.has(id))
        this.marks.set(id, this.add.image(0, 0, icon.key, icon.frame).setDepth(DEPTH.bubbles - 1));
    for (const [id, mark] of this.marks) {
      mark.setVisible(show.has(id));
      if (!mark.visible) continue;
      const s = this.views.sprite(id);
      mark.setPosition(s.x, s.y - 30);
    }
  }

  /** A tap or click on the world: talk to whoever was tapped, or walk there. */
  private tap(wx: number, wy: number): void {
    if (this.ui.blocking) return;
    const target = this.session.sim.world.residentIds.find((id) => {
      if (!this.views.position(id)) return false;
      const s = this.views.sprite(id);
      return Math.abs(wx - s.x) <= 10 && wy >= s.y - 22 && wy <= s.y + 4;
    });
    const { grid } = this.session;
    this.pendingTalk = null;
    this.pendingMap = false;
    if (!target && this.tappedEntrance(wx, wy)) {
      const s = this.session.sim.world.district(this.session.district).stationSpot;
      if (this.atStation()) this.openMap();
      else if (this.player.walkTo(grid, s)) this.pendingMap = true;
      return;
    }
    if (target) {
      const p = this.views.position(target)!;
      if (Math.hypot(p.x - this.player.x, p.y - this.player.y) <= TALK_RANGE) {
        this.talkTo(target);
        return;
      }
      const tile = approachTile(grid, p, this.player, TALK_RANGE - 0.4);
      if (tile && this.player.walkTo(grid, tile)) this.pendingTalk = target;
      return;
    }
    const tile = grid.nearestWalkable(wx / TILE - 0.5, wy / TILE - 0.5);
    if (tile) this.player.walkTo(grid, tile);
  }

  private footsteps(dt: number, walking: boolean): void {
    if (!walking) return;
    this.sinceStep += dt;
    if (this.sinceStep < STEP_EVERY_S) return;
    this.sinceStep = 0;
    runtime.sound.play('step');
    const p = feet(this.player.x, this.player.y);
    this.effects.dust(p.x, p.y);
  }

  private chat(a: string, lineA: number, b: string, lineB: number): void {
    this.bubble(a, lineA);
    this.time.delayedCall(BUBBLE_MS, () => this.bubble(b, lineB)); // the answer comes after
  }

  private bubble(who: string, line: number): void {
    const content = this.session.content;
    const resident = content.residents.find((r) => r.id === who);
    const text = resident && content.dialogues[resident.dialogueId]?.chatter[line];
    if (!text || !this.views.position(who)) return;
    const label = pixelText(this, 0, 0, text, {
      color: 'ink',
      maxWidth: textScale() === 3 ? 220 : 150,
      align: 'center',
      origin: [0.5, 1],
    });
    const w = Math.ceil(label.width) + 10;
    const h = Math.ceil(label.height) + 8;
    const back = this.add.graphics();
    back.fillStyle(col('ink')).fillRect(-w / 2 - 1, -h - 1, w + 2, h + 2);
    back.fillStyle(col('bone')).fillRect(-w / 2, -h, w, h);
    label.setPosition(0, -4);
    const box = this.add.container(0, 0, [back, label]).setDepth(DEPTH.bubbles);
    this.bubbles.push({ who, box, until: this.time.now + BUBBLE_MS });
  }

  private updateBubbles(): void {
    this.bubbles = this.bubbles.filter((b) => {
      const p = this.views.position(b.who);
      if (!p || this.time.now > b.until) {
        b.box.destroy();
        return false;
      }
      const at = feet(p.x, p.y);
      const half = b.box.getBounds().width / 2 + 2;
      const view = this.cameras.main.worldView;
      const x = Phaser.Math.Clamp(at.x, view.x + half, view.x + GAME_W - half);
      b.box.setPosition(Math.round(x), Math.round(at.y - 26));
      return true;
    });
    // Neighbours talk over each other: the newest bubble wins the space.
    const kept: Phaser.Geom.Rectangle[] = [];
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      // The bounds are the text's; the box around it is a little bigger.
      const r = Phaser.Geom.Rectangle.Inflate(this.bubbles[i]!.box.getBounds(), 6, 5);
      if (kept.some((k) => Phaser.Geom.Intersects.RectangleToRectangle(k, r))) {
        this.bubbles[i]!.box.destroy();
        this.bubbles.splice(i, 1);
      } else kept.push(r);
    }
  }

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.session.update(dt);

    const blocked = this.ui.blocking;
    const down = (...names: string[]) => names.some((n) => this.keys[n]!.isDown);
    const dx = blocked ? 0 : +down('D', 'RIGHT') - +down('A', 'LEFT');
    const dy = blocked ? 0 : +down('S', 'DOWN') - +down('W', 'UP');
    if (dx || dy) {
      this.pendingTalk = null;
      this.pendingMap = false;
    }
    if (!blocked) this.player.update(this.session.grid, dt, dx, dy);

    this.avatar.place(this.player.x, this.player.y);
    this.avatar.show(
      this.player.moving && !blocked
        ? { anim: `${PLAYER_ID}/walk/${this.player.facing}` }
        : { frame: `char/${PLAYER_ID}/walk/${this.player.facing}/0` },
    );
    this.views.update();

    if (this.pendingTalk) {
      const p = this.views.position(this.pendingTalk);
      if (p && Math.hypot(p.x - this.player.x, p.y - this.player.y) <= TALK_RANGE)
        this.talkTo(this.pendingTalk);
      else if (!p || this.player.path.length === 0) this.pendingTalk = null;
    }

    this.session.player = { x: this.player.x, y: this.player.y, facing: this.player.facing };
    this.footsteps(dt, this.player.moving && !blocked);
    this.sinceSave += dt;
    if (this.sinceSave >= SAVE_EVERY_S && !blocked) {
      this.sinceSave = 0;
      saveNow();
    }
    if (this.pendingMap && this.player.path.length === 0) {
      this.pendingMap = false;
      if (this.atStation()) this.openMap();
    }

    const near = blocked ? null : this.nearby();
    this.prompt.setVisible(!!near);
    if (this.scene.isActive('UI')) {
      if (near) this.ui.tip('talk');
      else if (!blocked && this.atStation() && this.session.cards.size) this.ui.tip('map');
    }
    if (near) {
      const s = this.views.sprite(near);
      this.prompt.setPosition(s.x, s.y - 30 + Math.round(Math.sin(this.time.now / 200)));
    }
    this.updateBubbles();
    this.updateMarks(near);
    const { minute, rain } = this.session.sim.state;
    const indoor = this.session.content.districts[this.session.district]!.meta.features.indoor;
    const outside = indoor ? 0 : rain;
    if (this.sky.update(minute, outside, dt)) runtime.sound.play('thunder');
    runtime.sound.loop('rain', this.session.paused ? 0 : outside);
    runtime.sound.music(timeOfDay(minute));
    this.effects.update(dt);
  }
}
