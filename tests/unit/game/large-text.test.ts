// "Large" text is 3× the pixel font. Menu labels sit in fixed-width rows, so each must still fit.
import { describe, expect, it } from 'vitest';
import { LINE_HEIGHT, measureLine, wrapText } from '../../../src/art/font';
import { loadStrings, t } from '../../../src/i18n';
import { parseContent } from '../../../src/shared/content';
import { loadRawContent } from '../../../tools/lib/load-content';

const content = parseContent(loadRawContent()).bundle!;
loadStrings(content.strings);
const width = (s: string) => measureLine(s, 3);
const onOff = ['pause.on', 'pause.off'].map((k) => t(k));

describe('large text fits', () => {
  it('keeps every pause-menu label inside its row', () => {
    const labels = [
      t('pause.title'),
      t('pause.resume'),
      t('pause.sleep'),
      t('pause.controls'),
      t('pause.reset'),
      t('pause.confirm'),
      ...onOff.map((value) => t('pause.sound', { value })),
      ...onOff.map((value) => t('pause.music', { value })),
      ...onOff.map((value) => t('pause.motion', { value })),
      ...['pause.normal', 'pause.large'].map((k) => t('pause.text', { value: t(k) })),
    ];
    for (const label of labels) expect(width(label), label).toBeLessThanOrEqual(288 - 36);
  });

  it('keeps the volume clear of its minus and plus buttons', () => {
    expect(width(t('pause.volume', { value: 100 }))).toBeLessThanOrEqual(288 - 108);
  });

  it('keeps the controls help above the back button', () => {
    for (const key of ['pause.help_keys', 'pause.help_touch']) {
      const height = wrapText(t(key), 288 - 36, 3).length * LINE_HEIGHT * 3;
      expect(100 + height, key).toBeLessThanOrEqual(512 - 100);
    }
  });

  it('keeps every district name inside the screen', () => {
    for (const d of Object.values(content.districts))
      expect(width(d.meta.name), d.meta.name).toBeLessThanOrEqual(288 - 18);
  });
});
