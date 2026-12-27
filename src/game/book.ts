// Culture Book layout: one page per district, and long text split into pages.
import type { Card } from '../shared/types';

export interface BookPage {
  district: string;
  cards: Card[];
}

/** Pages in the order districts first appear in the card list, split if a page holds fewer. */
export function bookPages(cards: readonly Card[], perPage = Infinity): BookPage[] {
  const pages = new Map<string, Card[]>();
  for (const card of cards) {
    const list = pages.get(card.district) ?? [];
    list.push(card);
    pages.set(card.district, list);
  }
  return [...pages].flatMap(([district, list]) =>
    paginate(list, perPage).map((cards) => ({ district, cards })),
  );
}

export function paginate<T>(rows: readonly T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < rows.length; i += perPage) pages.push(rows.slice(i, i + perPage));
  return pages.length ? pages : [[]];
}
