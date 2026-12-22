// Split text into dialogue-box pages of at most `lines` wrapped lines.
import { wrapText } from '../art/font';

export function paginate(text: string, maxWidth: number, scale: number, lines: number): string[] {
  const wrapped = wrapText(text, maxWidth, scale);
  const pages: string[] = [];
  for (let i = 0; i < wrapped.length; i += lines)
    pages.push(wrapped.slice(i, i + lines).join('\n'));
  return pages.length > 0 ? pages : [''];
}
