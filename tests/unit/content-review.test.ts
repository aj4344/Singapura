// CLAUDE.md: every cultural fact and Singlish line goes in docs/CONTENT_REVIEW.md. A test cannot
// tell what is a fact, but it can catch new cards, residents and lines with Singlish particles.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseContent } from '../../src/shared/content';
import { loadRawContent } from '../../tools/lib/load-content';

const page = readFileSync('docs/CONTENT_REVIEW.md', 'utf8');
const { bundle } = parseContent(loadRawContent());
const PARTICLES = /\b(lah|leh|lor|meh|hor|sia|liao|ah|aiyo|wah|eh|sayang|also can)\b/i;

describe('docs/CONTENT_REVIEW.md', () => {
  it('lists the full text of every card', () => {
    const missing = bundle!.cards.filter((c) => !page.includes(c.body) || !page.includes(c.tryIt));
    expect(missing.map((c) => c.id)).toEqual([]);
  });

  it('lists every resident', () => {
    const missing = bundle!.residents.filter((r) => !page.includes(`| \`${r.id}\` | ${r.name} |`));
    expect(missing.map((r) => r.id)).toEqual([]);
  });

  it('lists every line with a Singlish particle', () => {
    const missing: string[] = [];
    for (const d of Object.values(bundle!.dialogues)) {
      const lines = Object.values(d.nodes).flatMap((n) => [
        ...n.lines.map((l) => (typeof l === 'string' ? l : l.text)),
        ...(n.choices ?? []).map((c) => c.text),
      ]);
      for (const line of [...lines, ...d.chatter])
        if (PARTICLES.test(line) && !page.includes(line)) missing.push(`${d.id}: ${line}`);
    }
    expect(missing).toEqual([]);
  });
});
