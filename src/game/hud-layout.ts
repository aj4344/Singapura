// Where the top bar and the things under it sit. Large text needs a second row in the bar.
import { textScale } from './settings';

export function hudLayout() {
  const large = textScale() === 3;
  return {
    large,
    barHeight: large ? 70 : 34,
    stripY: large ? 73 : 37,
    stripHeight: large ? 30 : 21,
    /** First free y under the bar and the district strip. */
    below: large ? 106 : 62,
  };
}
