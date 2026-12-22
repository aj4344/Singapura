// Walks one conversation: which line is showing, which choices are offered, and when a card
// unlocks. No Phaser and no text layout here; the dialogue box draws whatever this says.
import type { Dialogue, DialogueChoice } from '../shared/types';
import { passes, type DialogueContext } from './conditions';

export interface DialogueView {
  text: string;
  /** Choices to offer once this line has been read. Empty unless it is the node's last line. */
  choices: readonly DialogueChoice[];
}

export class DialogueRunner {
  private nodeId = '';
  private lines: string[] = [];
  private index = 0;
  private done = false;

  constructor(
    private readonly dialogue: Dialogue,
    private readonly context: () => DialogueContext,
    private readonly onUnlock: (cardId: string) => void = () => {},
  ) {
    const ctx = context();
    const start = dialogue.start.find((s) => passes(s.if, ctx));
    if (start) this.enter(start.node);
    else this.done = true;
  }

  get ended(): boolean {
    return this.done;
  }

  get node(): string {
    return this.nodeId;
  }

  view(): DialogueView | null {
    if (this.done) return null;
    return { text: this.lines[this.index]!, choices: this.atLastLine() ? this.choices() : [] };
  }

  /** Go to the next line or node. Does nothing while a choice is waiting to be made. */
  advance(): void {
    if (this.done) return;
    if (!this.atLastLine()) {
      this.index++;
      this.reached();
      return;
    }
    if (this.choices().length > 0) return;
    this.enter(this.dialogue.nodes[this.nodeId]!.next ?? 'end');
  }

  choose(i: number): void {
    const choice = this.view()?.choices[i];
    if (choice) this.enter(choice.next);
  }

  private atLastLine(): boolean {
    return this.index >= this.lines.length - 1;
  }

  private choices(): DialogueChoice[] {
    const ctx = this.context();
    return (this.dialogue.nodes[this.nodeId]?.choices ?? []).filter((c) => passes(c.if, ctx));
  }

  private enter(id: string): void {
    const node = this.dialogue.nodes[id];
    if (id === 'end' || !node) {
      this.done = true;
      return;
    }
    const ctx = this.context();
    this.nodeId = id;
    this.index = 0;
    this.lines = node.lines.flatMap((l) =>
      typeof l === 'string' ? [l] : passes(l.if, ctx) ? [l.text] : [],
    );
    this.reached();
  }

  /** A node's card unlocks with its last line, once the whole explanation has been given. */
  private reached(): void {
    const unlock = this.dialogue.nodes[this.nodeId]?.unlock;
    if (unlock && this.atLastLine()) this.onUnlock(unlock);
  }
}
