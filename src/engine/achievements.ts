/**
 * Achievements (spec 08, The achievements): one-time deeds, each multiplying
 * one rate the hive already has by its `TUNING.achievements` factor, for
 * good. Derived from the defeats and the built save's deeds (`deeds`, a
 * count awarding one achievement at 1 or more, `shellsFallen` none), never
 * stored, so no swarm, abandoned attempt or tending loses one; they
 * gate nothing. `play` and every readout read them through
 * `achievementFactor`, so readouts equal play. Pure.
 */
import { type Defeat } from './ladder-state';
import { vowsTaken } from './vows';
import { TUNING } from './tuning';
import type { Deeds, GameState } from './state';

/** An achievement (GLOSSARY.md). Examen, Opus and Apertum are import-only: only the built save's `deeds` award them. */
export type AchievementId = 'votum' | 'triplex' | 'iterum' | 'transitus' | 'corona' | 'examen' | 'opus' | 'apertum';

/** A rate an achievement multiplies, as its readouts name it. */
export type Rate = 'harvest' | 'breathers' | 'expansion' | 'deposits' | 'strike' | 'hatching' | 'wax';

/** A row of `TUNING.achievements`: the achievement, the one rate it multiplies and by how much. */
export interface AchievementRow {
  readonly id: AchievementId;
  readonly rate: Rate;
  readonly factor: number;
}

/** What a deed is read from: the defeats, and the built save's deeds. */
export type DeedsOf = Pick<GameState, 'ladder' | 'deeds'>;

/** Each achievement's name, as every readout shows it. */
export const ACHIEVEMENT_NAME: Readonly<Record<AchievementId, string>> = {
  votum: 'Votum',
  triplex: 'Triplex',
  iterum: 'Iterum',
  transitus: 'Transitus',
  corona: 'Corona',
  examen: 'Examen',
  opus: 'Opus',
  apertum: 'Apertum',
};

/** The achievements the defeats award: whether `defeats` hold each one's deed. */
const BY_DEFEATS: Partial<Record<AchievementId, (defeats: readonly Defeat[]) => boolean>> = {
  // Votum under at least one vow, Triplex under three at once, each at any level (spec 06, Vows in levels).
  votum: (ds) => ds.some((d) => vowsTaken(d.vows).length > 0),
  triplex: (ds) => ds.some((d) => vowsTaken(d.vows).length >= 3),
  iterum: (ds) => ds.some((d, i) => ds.findIndex((e) => e.shell === d.shell) < i),
  transitus: (ds) => ds.some((d) => d.shell === 'choronzon'),
  corona: (ds) => ds.some((d) => d.shell === 'thaumiel'),
};

/** The achievements the built save's deeds award: whether `deeds` hold each one's deed. */
const BY_DEEDS: Partial<Record<AchievementId, (deeds: Deeds) => boolean>> = {
  votum: (d) => d.vowsFulfilled.length > 0,
  transitus: (d) => d.abyssCrossed,
  examen: (d) => d.swarms >= 1,
  opus: (d) => d.stonesMade >= 1,
  apertum: (d) => d.unsealed.length > 0,
};

/** Whether `deeds` alone hold `row`'s deed. */
const awardedBy = (deeds: Deeds | null) => (row: AchievementRow): boolean => deeds !== null && BY_DEEDS[row.id]?.(deeds) === true;

/** The rows of the achievements `state` holds, in `TUNING.achievements`' order: its defeats' or its built deeds'. */
export const heldRows = (state: DeedsOf): readonly AchievementRow[] =>
  TUNING.achievements.filter((r) => BY_DEFEATS[r.id]?.(state.ladder.defeats) === true || awardedBy(state.deeds)(r));

/** The achievements `state` holds, in `TUNING.achievements`' order. */
export const achievementsHeld = (state: DeedsOf): AchievementId[] => heldRows(state).map((r) => r.id);

/** What the achievements `state` holds multiply `rate` by: their factors' product, 1 with none. */
export const achievementFactor = (state: DeedsOf, rate: Rate): number => heldRows(state).reduce((f, r) => (r.rate === rate ? f * r.factor : f), 1);

/** An achievement's readout: `Transitus · hatching ×1.05`'s parts, `effect` being `hatching ×1.05`. */
export interface AchievementReadout {
  readonly id: AchievementId;
  readonly name: string;
  readonly rate: Rate;
  readonly factor: number;
  readonly effect: string;
}

/** A held row as every readout reads it. */
const readout = ({ id, rate, factor }: AchievementRow): AchievementReadout => ({ id, name: ACHIEVEMENT_NAME[id], rate, factor, effect: `${rate} ×${factor}` });

/** The achievements `state` holds, as the Tree, the Inspector and the return report read them. */
export const achievementReadout = (state: DeedsOf): readonly AchievementReadout[] => heldRows(state).map(readout);

/** Every achievement there is to earn, and any held that came with an import, each with whether it is held: what the Tree's sheet lists (#586). */
export function achievementRows(state: DeedsOf): readonly (AchievementReadout & { readonly held: boolean })[] {
  const held = new Set(achievementsHeld(state));
  return TUNING.achievements.filter((r) => BY_DEFEATS[r.id] !== undefined || held.has(r.id)).map((r) => ({ ...readout(r), held: held.has(r.id) }));
}

/** The achievements the built save's `deeds` alone award, defeats aside, as the carried plate reads them. */
export const deedsReadout = (deeds: Deeds | null): readonly AchievementReadout[] => TUNING.achievements.filter(awardedBy(deeds)).map(readout);
