import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../../tools/lib/load-content';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('src/sim purity (PRD §11.2, also enforced by ESLint)', () => {
  const sources = [...files(join(ROOT, 'src', 'sim')), ...files(join(ROOT, 'src', 'shared'))];

  it('never imports Phaser or game/UI code', () => {
    for (const f of sources) {
      const text = readFileSync(f, 'utf8');
      expect(/from ['"]phaser/.test(text), f).toBe(false);
      expect(/from ['"][./]*\/(game|ui|audio|save|dialogue)\//.test(text), f).toBe(false);
    }
  });

  it('never uses Math.random, Date or the DOM', () => {
    for (const f of files(join(ROOT, 'src', 'sim'))) {
      const code = readFileSync(f, 'utf8')
        .replace(/\/\/.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      expect(/Math\.random/.test(code), f).toBe(false);
      expect(/\bDate\b/.test(code), f).toBe(false);
      expect(/\b(window|document|localStorage|navigator)\./.test(code), f).toBe(false);
    }
  });
});
