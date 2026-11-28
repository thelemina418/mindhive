/**
 * The Supernals' three points (spec 07, The Abyss; #36): Binah, Chokmah and
 * Kether light in turn as the Supernals sanctum absorbs Spirit. Derived from
 * the qi the sanctum has absorbed and the crossing alone, so they need no
 * save state; lighting a point grants nothing (ADR 0002). Pure.
 */
import { gte, mul, ZERO } from './num';
import { TUNING } from './catalogue';
import { inRubedo } from './arc';
import type { Judged } from './state';

/** The part of `Judged` the points read: the hive, the qi absorbed per qliphah and the crossing. */
type Lighting = Pick<Judged, 'hive' | 'absorbed' | 'abyssCrossed'>;

/** The Supernals' points in the order they light. Only Kether crosses the Abyss. */
export const SUPERNAL_POINTS = ['Binah', 'Chokmah', 'Kether'] as const;
export type SupernalPoint = (typeof SUPERNAL_POINTS)[number];

/** The share of the sanctum's resistance at which `point` lights: `TUNING.supernalPoints`, and Kether's the whole of it. */
export const supernalThreshold = (point: SupernalPoint): number => (point === 'Kether' ? 1 : TUNING.supernalPoints[point]);

/**
 * Whether `point` is lit. Every point is lit once the Abyss is crossed, and
 * Kether only then; Binah and Chokmah light once the hive's Supernals sanctum
 * has absorbed their share of its resistance.
 */
export function pointLit(state: Lighting, point: SupernalPoint): boolean {
  if (inRubedo(state)) return true;
  if (point === 'Kether') return false;
  const site = state.hive.sanctums.Supernals;
  if (!site) return false;
  const at = state.hive.cells[site];
  if (at?.kind !== 'sealed') return false;
  return gte(state.absorbed?.[site] ?? ZERO, mul(at.resistance, supernalThreshold(point)));
}

/** The points lit, in the order they light. */
export const pointsLit = (state: Lighting): SupernalPoint[] => SUPERNAL_POINTS.filter((p) => pointLit(state, p));

/** The next point to light, or null once the Abyss is crossed. */
export const nextPoint = (state: Lighting): SupernalPoint | null => SUPERNAL_POINTS.find((p) => !pointLit(state, p)) ?? null;
