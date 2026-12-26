import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderReview, REVIEW_FILE } from '../../tools/content-review';

describe('docs/CONTENT_REVIEW.md', () => {
  it('lists every card and line in the content (npm run content:review)', () => {
    const current = readFileSync(REVIEW_FILE, 'utf8');
    expect(current).toBe(renderReview(current));
  });
});
