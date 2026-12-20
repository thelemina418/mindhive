/**
 * Where the nurses and the builders work, and at what warmth (spec 02, The
 * tended hive, Each step 1 and 3; spec 04, Building kinds): a nursery's
 * nurses and a lodge's builders work at its cell's warmth, the warmest
 * places filled first, and the hive's own builders at 1. Pure.
 */
import { buildingLevel } from './buildings';
import { TUNING } from './tuning';
import { warmthAt, type Warmth } from './warmth';
import type { BuildingKind, BuildingLevels, Buildings } from './state';

/** Each place a building of `kind` among `buildings` gives, at its cell's warmth: its room a level. */
function places(buildings: Buildings, levels: BuildingLevels, warmth: Warmth, kind: 'nursery' | 'lodge', more: (key: string) => number = () => 1): number[] {
  const out: number[] = [];
  for (const [key, k] of Object.entries(buildings) as [string, BuildingKind][]) {
    if (k !== kind) continue;
    const n = TUNING[kind].room * buildingLevel(levels, key);
    for (let i = 0; i < n; i++) out.push(warmthAt(warmth, key) * more(key));
  }
  return out;
}

/** What `nurses` nurses work at, added up: each in the warmest nursery place left, × `faster` there (♃'s talismans, spec 07) (`nurse.hatch` a second each, × this). */
export function nursing(buildings: Buildings, levels: BuildingLevels, warmth: Warmth, nurses: number, faster?: (key: string) => number): number {
  return places(buildings, levels, warmth, 'nursery', faster)
    .sort((a, b) => b - a)
    .slice(0, nurses)
    .reduce((n, w) => n + w, 0);
}

/** Each of `builders` builders' work a second, fastest first, each doing `work` a second at warmth 1 (`builderWork`): the hive's own `builders.room` at 1, then the lodges' places at their cells' warmth. */
export function builderRates(buildings: Buildings, levels: BuildingLevels, warmth: Warmth, builders: number, work: number): number[] {
  const own = Array.from({ length: TUNING.builders.room }, () => work);
  const lodges = places(buildings, levels, warmth, 'lodge').map((w) => w * work);
  return [...own, ...lodges].sort((a, b) => b - a).slice(0, builders);
}
