// All sound is synthesised with WebAudio: no files. Browsers only allow audio after a user
// gesture, so nothing is created until the first tap or key press.
import { onSettingsChange, settings } from '../game/settings';
import type { TimeOfDay } from '../shared/ids';
import { BAR_SECONDS, phrase } from './music';

export type Sfx = 'step' | 'blip' | 'unlock' | 'chime' | 'thunder';
export type Loop = 'rain' | 'hum';

interface Running {
  gain: GainNode;
}

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  /** Music has its own gain, so switching it off silences bars already scheduled. */
  private tune: GainNode | null = null;
  private tuneAt = 0;
  private bar = 0;
  private tuneStarted = false;
  private readonly loops = new Map<Loop, Running>();
  /** The last few sounds asked for, so tests can tell that they happen. */
  readonly played: string[] = [];

  constructor() {
    onSettingsChange(() => this.applyVolume());
  }

  /** Call from a tap or key press. Safe to call repeatedly. */
  unlock(): void {
    if (typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.tune = this.ctx.createGain();
      this.tune.connect(this.master);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.applyVolume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private applyVolume(): void {
    const s = settings();
    if (this.master) this.master.gain.value = s.sound ? s.volume * 0.6 : 0;
    if (this.tune) this.tune.gain.value = s.music ? 1 : 0;
  }

  private note(value: string): void {
    this.played.push(value);
    if (this.played.length > 50) this.played.shift();
  }

  private tone(
    freq: number,
    at: number,
    length: number,
    level: number,
    type: OscillatorType = 'square',
    out: GainNode = this.master!,
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + at;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(level, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + length);
  }

  private hiss(filter: BiquadFilterType, freq: number, level: number, length?: number): Running {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    const shape = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    shape.type = filter;
    shape.frequency.value = freq;
    gain.gain.value = level;
    source.connect(shape).connect(gain).connect(this.master!);
    source.start();
    if (length !== undefined) {
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
      source.stop(ctx.currentTime + length);
    }
    return { gain };
  }

  play(sfx: Sfx, pitch = 1): void {
    this.note(sfx);
    if (!this.ctx) return;
    if (sfx === 'step') this.hiss('lowpass', 420, 0.18, 0.07);
    else if (sfx === 'blip') this.tone(330 * pitch, 0, 0.05, 0.08);
    else if (sfx === 'unlock')
      [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.09, 0.22, 0.16));
    else if (sfx === 'chime') {
      this.tone(880, 0, 0.35, 0.14, 'triangle');
      this.tone(698, 0.22, 0.5, 0.14, 'triangle');
    } else this.hiss('lowpass', 160, 0.7, 1.8);
  }

  /** Call every frame the tune should play: the next bar is scheduled just before it is due. */
  music(time: TimeOfDay): void {
    if (!settings().music) return;
    if (!this.tuneStarted) {
      this.tuneStarted = true;
      this.note('music');
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.tuneAt - now > 0.2) return;
    const start = Math.max(this.tuneAt, now + 0.05);
    for (const n of phrase(this.bar++, time))
      this.tone(n.freq, start - now + n.at, n.length, 0.05, 'triangle', this.tune!);
    this.tuneAt = start + BAR_SECONDS;
  }

  /** Start, adjust or stop (level 0) a continuous sound. */
  loop(name: Loop, level: number): void {
    const running = this.loops.get(name);
    if (level <= 0) {
      if (!running) return;
      running.gain.gain.value = 0;
      return;
    }
    if (!running) this.note(name);
    if (!this.ctx) return;
    const made =
      running ?? (name === 'rain' ? this.hiss('highpass', 1800, 0) : this.hiss('lowpass', 90, 0));
    this.loops.set(name, made);
    made.gain.gain.value = level * (name === 'rain' ? 0.12 : 0.5);
  }
}

export const sound = new Sound();

export function installAudioUnlock(): void {
  for (const type of ['pointerdown', 'keydown'])
    window.addEventListener(type, () => sound.unlock());
}
