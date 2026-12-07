/**
 * Achievements (spec 08, The achievements): one-time deeds, each multiplying
 * one rate the hive already has by its `TUNING.achievements` factor, for
 * good. Derived from the defeats and the built save's deeds (`deeds`, a
 * count awarding one achievement at 1 or more, `shellsFallen` none), never
 * stored, so no swarm, abandoned attempt or tending loses one; they
 * gate nothing. The rates they multiply are the blessings' (`rateFactor` in
 * `blessings.ts`), so readouts equal play. Pure.
 */
import { VOWS } from './ladder-state';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** An achievement (GLOSSARY.md). Examen, Opus and Apertum are import-only: only the built save's `deeds` award them. */
export type AchievementId = 'votum' | 'triplex' | 'iterum' | 'transitus' | 'corona' | 'examen' | 'opus' | 'apertum';

/** A rate a blessing or an achievement multiplies, as its readouts name it (`BLESSING_EFFECT`). */
export type Rate = 'harvest' | 'breathers' | 'expansion' | 'deposits' | 'strike' | 'hatching' | 'holding';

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

/** Each achievement's deed: whether `state`'s defeats (or its built deeds) hold it. */
const DEED: Readonly<Record<AchievementId, (state: DeedsOf) => boolean>> = {
  votum: (s) => s.ladder.defeats.some((d) => d.vows.length > 0) || (s.deeds?.vowsFulfilled.length ?? 0) > 0,
  triplex: (s) => s.ladder.defeats.some((d) => VOWS.every((v) => d.vows.includes(v))),
  iterum: (s) => s.ladder.defeats.some((d, i) => s.ladder.defeats.findIndex((e) => e.shell === d.shell) < i),
  transitus: (s) => s.ladder.defeats.some((d) => d.shell === 'choronzon') || s.deeds?.abyssCrossed === true,
  corona: (s) => s.ladder.defeats.some((d) => d.shell === 'thaumiel'),
  examen: (s) => (s.deeds?.swarms ?? 0) >= 1,
  opus: (s) => (s.deeds?.stonesMade ?? 0) >= 1,
  apertum: (s) => (s.deeds?.unsealed.length ?? 0) > 0,
};

/** The achievements `state` holds, in `TUNING.achievements`' order. */
export const achievementsHeld = (state: DeedsOf): AchievementId[] => TUNING.achievements.filter((r) => DEED[r.id](state)).map((r) => r.id);

/** The rows of the achievements `state` holds, in `TUNING.achievements`' order. */
export const heldRows = (state: DeedsOf): readonly AchievementRow[] => TUNING.achievements.filter((r) => DEED[r.id](state));

/** What the achievements `state` holds multiply `rate` by: their factors' product, 1 with none. */
export const achievementFactor = (state: DeedsOf, rate: Rate): number => heldRows(state).reduce((f, r) => (r.rate === rate ? f * r.factor : f), 1);

/** An achievement's readout: `Transitus · hatching ×1.05`'s parts. */
export interface AchievementReadout {
  readonly id: AchievementId;
  readonly name: string;
  readonly rate: Rate;
  readonly factor: number;
}

/** The achievements `state` holds, as the bivouac, the Inspector and the return report read them. */
export const achievementReadout = (state: DeedsOf): readonly AchievementReadout[] => heldRows(state).map(({ id, rate, factor }) => ({ id, name: ACHIEVEMENT_NAME[id], rate, factor }));
