// The visible district: loads its map, draws the city from the sim, moves the player, and starts
// conversations. The world's rules live in src/sim; this scene only reads its state.
import Phaser from 'phaser';
import { DialogueRunner } from '../../dialogue/runner';
import { frameOf, PLAYER_ID } from '../../art/textures';
import type { DistrictBundle } from '../../shared/types';
import { NavGrid, type SimEvent } from '../../sim';
import type { Point } from '../../sim/nav/pathfind';
import { t } from '../../i18n';
import { SpeechBubble } from '../../ui/bubble';
import { onKeyPress } from '../../ui/keys';
import { TALK_RANGE, TILE } from '../constants';
import { loadMap } from '../content';
import { PlayerBody, playerGrid, reachable, talkDistance, talkSpot } from '../input/player';
import { CharacterView, footX, footY } from '../render/characters';
import { DEPTH } from '../render/depth';
import { HawkerView } from '../render/hawker';
import { MapView, type NightLight } from '../render/tilemap';
import { WeatherView } from '../render/weather';
import { runtime, session } from '../runtime';
import { reduceMotion } from '../settings';
import type { UIScene } from './UIScene';

const BUBBLE_MS = 2600;
/** While a conversation is open the camera looks lower, so the box does not hide the speakers. */
const DIALOGUE_CAMERA_SHIFT = 120;

type Keys = Record<
  'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd',
  Phaser.Input.Keyboard.Key
>;

export class DistrictScene extends Phaser.Scene {
  districtId = 'teck_lim';
  ready = false;
  body!: PlayerBody;
  private district!: DistrictBundle;
  private player!: CharacterView;
  private readonly views = new Map<string, CharacterView>();
  private mapView!: MapView;
  private weather!: WeatherView;
  private hawker: HawkerView | null = null;
  private keys: Keys | null = null;
  private prompt!: Phaser.GameObjects.Image;
  private bubbles: SpeechBubble[] = [];
  /** Resident the player tapped and is walking towards. */
  private seeking: { id: string; repathAt: number } | null = null;
  private talkingTo: string | null = null;
  private nextDust = 0;
  private stopListening: (() => void) | null = null;

  constructor() {
    super('District');
  }

  init(data: { district?: string }): void {
    this.districtId = data.district ?? 'teck_lim';
    this.ready = false;
    this.views.clear();
    this.bubbles = [];
    this.seeking = null;
    this.talkingTo = null;
    this.hawker = null;
  }

  create(): void {
    this.scene.launch('UI');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.stopListening?.());
    void this.build();
  }

  private get ui(): UIScene {
    return this.scene.get('UI') as UIScene;
  }

  private async build(): Promise<void> {
    const map = await loadMap(this.districtId);
    const s = session();
    this.district = runtime.content!.districts[this.districtId]!;
    const { meta, spots } = this.district;
    const grid = NavGrid.fromTiled(map);
    s.sim.commands.attachGrid(this.districtId, grid);
    s.sim.commands.setActiveDistrict(this.districtId);

    this.mapView = new MapView(this, map);
    this.weather = new WeatherView(this);
    const spotMap = new Map(spots.map((sp) => [sp.id, sp]));
    const hawkerState = s.sim.state.hawkers[this.districtId];
    if (hawkerState) this.hawker = new HawkerView(this, hawkerState, spotMap);
    for (const id of s.sim.world.residentIds) this.views.set(id, new CharacterView(this, id));

    const staff = spots.filter((sp) => sp.kind === 'stall');
    this.body = new PlayerBody(playerGrid(grid, staff), spotMap.get(meta.spawn)!);
    this.player = new CharacterView(this, PLAYER_ID);
    const talk = frameOf('icon/ui_talk');
    this.prompt = this.add.image(0, 0, talk.key, talk.frame).setDepth(DEPTH.bubble - 1);
    this.prompt.setVisible(false);

    this.cameras.main.setBounds(0, 0, this.mapView.width, this.mapView.height);
    this.player.update({ x: this.body.x, y: this.body.y, facing: 'down', walking: false }, 0);
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);
    if (!reduceMotion()) this.cameras.main.fadeIn(350, 5, 7, 15);

    this.stopListening = s.sim.onEvent((e) => this.onSimEvent(e));
    this.bindInput();
    this.ready = true;
    this.ui.arrive(meta.name, meta.subtitle);
  }

  // ---------------------------------------------------------------- input

  private bindInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = kb.addKeys({
        up: 'UP',
        down: 'DOWN',
        left: 'LEFT',
        right: 'RIGHT',
        w: 'W',
        a: 'A',
        s: 'S',
        d: 'D',
      }) as Keys;
      kb.addCapture('SPACE');
      onKeyPress(this, (e) => {
        if (this.ui.dialogueOpen) this.ui.dialogueKey(e.code);
        else if (e.repeat) return;
        else if (e.code === 'KeyE' || e.code === 'Space') this.talkNearest();
        else if (e.code === 'KeyB') this.ui.openBook();
      });
    }
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.ready || this.ui.dialogueOpen) return;
      const wx = p.worldX;
      const wy = p.worldY;
      const hit = [...this.views.values()]
        .filter((v) => v.visible && v.hit(wx, wy))
        .sort((a, b) => Math.abs(a.sprite.x - wx) - Math.abs(b.sprite.x - wx))[0];
      if (hit) {
        this.seeking = { id: hit.id, repathAt: 0 };
        return;
      }
      this.seeking = null;
      this.body.walkTo({ x: Math.floor(wx / TILE), y: Math.floor(wy / TILE) });
    });
  }

  private direction(): [number, number] {
    const k = this.keys;
    if (!k || this.ui.dialogueOpen) return [0, 0];
    const on = (a: Phaser.Input.Keyboard.Key, b: Phaser.Input.Keyboard.Key) =>
      a.isDown || b.isDown ? 1 : 0;
    return [on(k.right, k.d) - on(k.left, k.a), on(k.down, k.s) - on(k.up, k.w)];
  }

  // ---------------------------------------------------------------- talking

  private distanceTo(id: string): number {
    return talkDistance(this.body, session().position(id), this.atCounter(id));
  }

  private atCounter(id: string): boolean {
    const r = session().sim.state.residents[id]!;
    return r.action === 'sell' && !r.move;
  }

  /** The visible resident closest to the player, if close enough to talk. */
  nearest(): string | null {
    let best: string | null = null;
    let bestD = TALK_RANGE;
    for (const [id, v] of this.views) {
      if (!v.visible) continue;
      const d = this.distanceTo(id);
      if (d <= bestD) {
        best = id;
        bestD = d;
      }
    }
    return best;
  }

  private talkNearest(): void {
    const id = this.nearest();
    if (id) this.talk(id);
  }

  talk(id: string): void {
    const s = session();
    const profile = s.content.residents.find((r) => r.id === id);
    const dialogue = profile && s.content.dialogues[profile.dialogueId];
    if (!profile || !dialogue || this.ui.dialogueOpen) return;
    this.seeking = null;
    this.body.stop();
    this.body.face(s.position(id));
    this.talkingTo = id;
    s.sim.commands.talkStart(id);
    s.paused = true;
    for (const b of this.bubbles) b.destroy();
    this.bubbles = [];
    this.cameras.main.setFollowOffset(0, -DIALOGUE_CAMERA_SHIFT);
    const met = s.met.has(id);
    const runner = new DialogueRunner(
      dialogue,
      () => s.dialogueContext(this.districtId, met),
      (card) => s.unlock(card),
    );
    this.ui.openDialogue(profile, runner, () => {
      s.met.add(id);
      s.sim.commands.talkEnd(id);
      s.paused = false;
      this.talkingTo = null;
      this.cameras.main.setFollowOffset(0, 0);
    });
  }

  // ---------------------------------------------------------------- sim events

  private onSimEvent(e: SimEvent): void {
    if (e.type === 'weather' && e.weather === 'rain') this.ui.toast(t('hud.rainStart'));
    if (e.type === 'chatter' && e.district === this.districtId) {
      this.say(e.a, e.lineA, 0);
      this.say(e.b, e.lineB, BUBBLE_MS + 200);
    }
  }

  private say(id: string, line: number, delay: number): void {
    const s = session();
    const profile = s.content.residents.find((r) => r.id === id);
    const text = profile && s.content.dialogues[profile.dialogueId]?.chatter[line];
    if (!text) return;
    this.time.delayedCall(delay, () => {
      const v = this.views.get(id);
      // One bubble at a time, so two conversations never cover each other.
      if (!v?.visible || s.paused || !this.onScreen(v) || this.bubbles.length > 0) return;
      this.bubbles.push(
        new SpeechBubble(
          this,
          text,
          () => (v.visible ? { x: v.sprite.x, y: v.sprite.y - 24 } : null),
          this.time.now + BUBBLE_MS,
        ),
      );
    });
  }

  private onScreen(v: CharacterView): boolean {
    return Phaser.Geom.Rectangle.Contains(this.cameras.main.worldView, v.sprite.x, v.sprite.y);
  }

  // ---------------------------------------------------------------- frame

  override update(now: number, deltaMs: number): void {
    if (!this.ready) return;
    const dt = Math.min(deltaMs, 100) / 1000;
    const s = session();
    s.update(deltaMs / 1000);
    this.movePlayer(dt, now);
    this.drawResidents(now);
    this.hawker?.update(now);
    const { state } = s.sim;
    this.weather.update(state.minute, state.rain, dt, now, this.mapView.lights, (l) => this.lit(l));
    this.bubbles = this.bubbles.filter((b) => {
      const alive = b.update(now, this.cameras.main);
      if (!alive) b.destroy();
      return alive;
    });
    this.drawPrompt(now);
  }

  /** Stall lights go off when the stall closes; every other light follows the sky. */
  private lit(l: NightLight): boolean {
    return this.hawker?.openNear(l.tile) ?? true;
  }

  private movePlayer(dt: number, now: number): void {
    const [dx, dy] = this.direction();
    if (dx !== 0 || dy !== 0) this.seeking = null;
    if (this.seeking) this.seek(this.seeking, now);
    if (!this.ui.dialogueOpen) this.body.update(dt, dx, dy);
    this.player.update(
      { x: this.body.x, y: this.body.y, facing: this.body.facing, walking: this.body.moving },
      now,
    );
    if (this.body.moving && now > this.nextDust && !reduceMotion()) {
      this.nextDust = now + 230;
      const f = frameOf('fx/dust');
      const { x, y } = this.player.sprite;
      const puff = this.add
        .image(x + (Math.random() * 6 - 3), y, f.key, f.frame)
        .setAlpha(0.6)
        .setDepth(y - 1);
      this.tweens.add({
        targets: puff,
        y: y - 4,
        alpha: 0,
        duration: 320,
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** Follow a tapped resident until close enough to talk. */
  private seek(seeking: { id: string; repathAt: number }, now: number): void {
    const view = this.views.get(seeking.id);
    if (!view?.visible) {
      this.seeking = null;
      return;
    }
    // Come properly close before talking, unless a counter is in the way.
    const d = this.distanceTo(seeking.id);
    if (d <= 1.5 || (d <= TALK_RANGE && !this.body.walkingTo)) {
      this.talk(seeking.id);
      return;
    }
    if (now < seeking.repathAt) return;
    seeking.repathAt = now + 400;
    const others = [...this.views.values()]
      .filter((v) => v.visible && v.id !== seeking.id)
      .map((v) => session().position(v.id));
    const counter = this.atCounter(seeking.id);
    const goal = talkSpot(session().position(seeking.id), counter);
    if (!this.body.walkTo(goal, counter ? 0 : 0.9, others)) this.seeking = null;
  }

  private drawResidents(now: number): void {
    const s = session();
    for (const [id, view] of this.views) {
      const r = s.sim.state.residents[id]!;
      const visible = r.district === this.districtId && !r.hidden;
      view.setVisible(visible);
      if (!visible) continue;
      const p = s.position(id);
      const walking = r.move !== null && !s.paused;
      const listening = this.talkingTo === id && !r.seated;
      const facing = listening ? this.facingPlayer(p) : r.facing;
      view.update(
        {
          x: p.x,
          y: p.y,
          facing,
          walking,
          jogging: r.action === 'jog',
          seated: r.seated && !r.move,
          ...(listening ? {} : { action: r.action }),
          tray: r.carrying === 'tray',
        },
        now,
      );
    }
  }

  private facingPlayer(p: { x: number; y: number }) {
    const dx = this.body.x - p.x;
    const dy = this.body.y - p.y;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }

  private drawPrompt(now: number): void {
    const id = this.ui.dialogueOpen ? null : this.nearest();
    const v = id ? this.views.get(id) : undefined;
    this.prompt.setVisible(v !== undefined);
    if (!v) return;
    const lift = reduceMotion() ? 0 : Math.floor(now / 350) % 2;
    this.prompt.setPosition(v.sprite.x + 7, v.sprite.y - 30 - lift);
  }

  /** Every tile the player can walk to from here. */
  openGround(): Point[] {
    return reachable(this.body.grid, { x: Math.round(this.body.x), y: Math.round(this.body.y) });
  }

  /** A resident's chest, in game pixels on screen. */
  screenPosition(id: string): Point {
    const s = this.views.get(id)!.sprite;
    const cam = this.cameras.main;
    return { x: s.x - cam.scrollX, y: s.y - 10 - cam.scrollY };
  }

  /** Put the player somewhere (debug tools and browser tests). */
  teleport(x: number, y: number): void {
    this.body.stop();
    this.body.x = x;
    this.body.y = y;
    this.cameras.main.centerOn(footX(x), footY(y));
  }
}
