import { describe, expect, it } from 'vitest';
import { parseContent } from '../../../src/shared/content';
import { ICON_KEYS } from '../../../src/art/sprites/icons';
import { bookPages, paginate } from '../../../src/game/book';
import { loadRawContent } from '../../../tools/lib/load-content';

const content = parseContent(loadRawContent(), { iconKeys: ICON_KEYS }).bundle!;

describe('Culture Book pages', () => {
  it('puts every card on exactly one district page of at most eight', () => {
    const pages = bookPages(content.cards);
    expect(
      pages
        .flatMap((p) => p.cards)
        .map((c) => c.id)
        .sort(),
    ).toEqual(content.cards.map((c) => c.id).sort());
    expect(Math.max(...pages.map((p) => p.cards.length))).toBeLessThanOrEqual(8);
    expect(pages[0]!.district).toBe('teck_lim');
    expect(new Set(pages.map((p) => p.district)).size).toBe(pages.length);
  });

  it('splits long text into pages without losing a line', () => {
    expect(paginate(['a', 'b', 'c', 'd', 'e'], 2)).toEqual([['a', 'b'], ['c', 'd'], ['e']]);
    expect(paginate([], 3)).toEqual([[]]);
  });
});

describe('Culture Book pages with less room', () => {
  it('splits a district into several pages, keeping card order', () => {
    const pages = bookPages(content.cards, 4);
    const teckLim = pages.filter((p) => p.district === 'teck_lim');
    expect(teckLim.map((p) => p.cards.length)).toEqual([4, 4]);
    expect(teckLim.flatMap((p) => p.cards)).toEqual(bookPages(content.cards)[0]!.cards);
    expect(pages.every((p) => p.cards.length <= 4)).toBe(true);
  });
});
