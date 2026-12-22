// Dialogue conditions (PRD §5): lines, choices and opening nodes can depend on the time of day,
// weather, district, weekday and the cards already collected.
import type { TimeOfDay, WeatherKind } from '../shared/ids';
import type { Condition } from '../shared/types';

export interface DialogueContext {
  time: TimeOfDay;
  weather: WeatherKind;
  district: string;
  weekend: boolean;
  cards: ReadonlySet<string>;
  /** Has the player talked to this resident before? */
  met: boolean;
}

export function passes(cond: Condition | undefined, ctx: DialogueContext): boolean {
  if (!cond) return true;
  if (cond.time && !cond.time.includes(ctx.time)) return false;
  if (cond.weather && !cond.weather.includes(ctx.weather)) return false;
  if (cond.district && !cond.district.includes(ctx.district)) return false;
  if (cond.weekend !== undefined && cond.weekend !== ctx.weekend) return false;
  if (cond.met !== undefined && cond.met !== ctx.met) return false;
  if (cond.hasCards && !cond.hasCards.every((c) => ctx.cards.has(c))) return false;
  if (cond.lacksCards && cond.lacksCards.some((c) => ctx.cards.has(c))) return false;
  return true;
}
