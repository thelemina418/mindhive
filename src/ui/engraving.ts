/**
 * Which buildings are engraving themselves onto their cells (spec 04, UI): a
 * building that was not on its cell at the last frame starts engraving, and
 * engraves for `ENGRAVE_MS` of wall time. What stood at the first frame
 * stands already engraved. Pure: the map keeps the last answer.
 */
import type { BuildingKind } from '../engine/engine';

/** How long a new building takes to engrave itself, in wall-clock ms: as long as the CSS animation. */
export const ENGRAVE_MS = 1200;

/** The buildings at the last frame, and the wall time each one engraving began. */
export interface Engraving {
  readonly buildings: Readonly<Record<string, BuildingKind>>;
  readonly since: ReadonlyMap<string, number>;
}

/** The engraving at wall time `now` (ms), after `last` (null at the first frame). */
export function engrave(last: Engraving | null, buildings: Readonly<Record<string, BuildingKind>>, now: number): Engraving {
  if (last === null) return { buildings, since: new Map() };
  if (last.buildings === buildings && last.since.size === 0) return last;
  const since = new Map<string, number>();
  for (const [key, kind] of Object.entries(buildings)) {
    const began = last.buildings[key] === kind ? last.since.get(key) : now;
    if (began !== undefined && now - began < ENGRAVE_MS) since.set(key, began);
  }
  return { buildings, since };
}
