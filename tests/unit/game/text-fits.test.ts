// The boxes are fixed pixel sizes (UIScene, CultureBookScene, DistrictScene), so content that is
// too long would spill out of them.
import { describe, expect, it } from 'vitest';
import { LINE_HEIGHT, wrapText } from '../../../src/art/font';
import { parseContent } from '../../../src/shared/content';
import { loadRawContent } from '../../../tools/lib/load-content';
import { ICON_KEYS } from '../../../src/art/sprites/icons';

const content = parseContent(loadRawContent(), { iconKeys: ICON_KEYS }).bundle!;
const rows = (text: string, width: number) => wrapText(text, width, 2).length;
const line = LINE_HEIGHT * 2;
const dialogues = Object.values(content.dialogues);

describe('content fits on screen', () => {
  it('keeps every choice on one row', () => {
    const long = dialogues.flatMap((d) =>
      Object.values(d.nodes)
        .flatMap((n) => n.choices ?? [])
        .filter((c) => rows(c.text, 288 - 36) > 1)
        .map((c) => `${d.id}: ${c.text}`),
    );
    expect(long).toEqual([]);
  });

  it('keeps speech bubbles to three rows', () => {
    const long = dialogues.flatMap((d) =>
      d.chatter.filter((c) => rows(c, 150) > 3).map((c) => `${d.id}: ${c}`),
    );
    expect(long).toEqual([]);
  });

  it('keeps each card page above the back button', () => {
    for (const card of content.cards) {
      const bottom =
        112 + rows(card.body, 288 - 28) * line + 38 + rows(card.tryIt, 288 - 28) * line;
      expect(bottom, card.id).toBeLessThanOrEqual(512 - 56);
      expect(rows(card.title, 136 - 8), `${card.id} title`).toBeLessThanOrEqual(2);
      expect(130 + rows(card.hint, 288 - 32) * line, `${card.id} hint`).toBeLessThanOrEqual(456);
    }
  });
});
