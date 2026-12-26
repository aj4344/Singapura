// Scripted, branching dialogue (PRD §5): pure logic over a dialogue file. The UI draws what
// this returns; it never reads the JSON itself.
import type { TimeOfDay, WeatherKind } from '../shared/ids';
import type { Condition, Dialogue, DialogueNode } from '../shared/types';

export interface TalkContext {
  time: TimeOfDay;
  weather: WeatherKind;
  district: string;
  weekend: boolean;
  cards: ReadonlySet<string>;
  /** Has the player talked to this resident before? */
  met: boolean;
}

export function passes(cond: Condition | undefined, ctx: TalkContext): boolean {
  if (!cond) return true;
  if (cond.time && !cond.time.includes(ctx.time)) return false;
  if (cond.weather && !cond.weather.includes(ctx.weather)) return false;
  if (cond.district && !cond.district.includes(ctx.district)) return false;
  if (cond.weekend !== undefined && cond.weekend !== ctx.weekend) return false;
  if (cond.met !== undefined && cond.met !== ctx.met) return false;
  if (cond.hasCards && !cond.hasCards.every((c) => ctx.cards.has(c))) return false;
  if (cond.lacksCards && cond.lacksCards.some((c) => ctx.cards.has(c))) return false;
  return true;
}

export class Conversation {
  private node: DialogueNode | null;

  constructor(
    private readonly dialogue: Dialogue,
    private readonly ctx: TalkContext,
  ) {
    const start = dialogue.start.find((s) => passes(s.if, ctx));
    this.node = start ? (dialogue.nodes[start.node] ?? null) : null;
  }

  get done(): boolean {
    return this.node === null;
  }

  get lines(): string[] {
    return (this.node?.lines ?? []).flatMap((l) =>
      typeof l === 'string' ? [l] : passes(l.if, this.ctx) ? [l.text] : [],
    );
  }

  private get options() {
    return (this.node?.choices ?? []).filter((c) => passes(c.if, this.ctx));
  }

  get choices(): string[] {
    return this.options.map((c) => c.text);
  }

  /** Card unlocked by showing the current node. */
  get unlock(): string | null {
    return this.node?.unlock ?? null;
  }

  private go(next: string | undefined): void {
    this.node = next && next !== 'end' ? (this.dialogue.nodes[next] ?? null) : null;
  }

  choose(index: number): void {
    const c = this.options[index];
    if (c) this.go(c.next);
  }

  /** Move past a node that has no choices. */
  advance(): void {
    if (this.node && this.options.length === 0) this.go(this.node.next);
  }
}

/** Cards the player does not hold that this conversation could still unlock right now. */
export function teachable(dialogue: Dialogue, ctx: TalkContext): string[] {
  const start = dialogue.start.find((s) => passes(s.if, ctx));
  const queue = start ? [start.node] : [];
  const seen = new Set<string>();
  const found = new Set<string>();
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    const node = dialogue.nodes[id];
    if (!node || seen.has(id)) continue;
    seen.add(id);
    if (node.unlock && !ctx.cards.has(node.unlock)) found.add(node.unlock);
    const open = (node.choices ?? []).filter((c) => passes(c.if, ctx));
    const next = open.length ? open.map((c) => c.next) : [node.next];
    for (const n of next) if (n && n !== 'end') queue.push(n);
  }
  return [...found];
}
