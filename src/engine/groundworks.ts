/**
 * Works as the player orders them (spec 09, Works; ADR 0039): which may be
 * had here, how many the Lodge allows, and one ordered on a held cell or
 * taken down, in tending. The builders build them (`builders.ts`), and what
 * each does is `work-rules.ts`'s. Pure.
 */
import { hasMagic } from './classes';
import { levelIn } from './cell-levels';
import { buildersNow } from './hive';
import { actingNow } from './hero-rules';
import { HEART } from './map';
import { shellOf } from './shells';
import { TUNING } from './tuning';
import { WORK_KINDS, type GameState, type Groundwork, type Groundworks, type WorkKind } from './state';
import { workAsks } from './work-rules';

/** The Works offered on the shell attempted: a Rampart and a Trench only where it sends surges, a Spire only where magic is met. */
export const worksHere = (state: Pick<GameState, 'ladder' | 'map'>): readonly WorkKind[] => {
  const shell = shellOf(state);
  return WORK_KINDS.filter((k) => (k === 'rampart' || k === 'trench' ? shell.surges !== null : k === 'spire' ? hasMagic(shell) : true));
};

/** The Work on `key`, standing or under way; null with none. */
export const workOn = (state: Pick<GameState, 'groundworks'>, key: string): Groundwork | null => state.groundworks[key] ?? null;

/** How many of `groundworks` the Lodge counts, those under way among them: all but the free ones, and the one on `own`. */
export const worksCounted = (groundworks: Groundworks, own: string | null | undefined): number => Object.entries(groundworks).filter(([key, w]) => key !== own && w.free !== true).length;

/** How many Works the Lodge's raised levels allow. */
const allowed = (state: Pick<GameState, 'buildings'>): number => Math.floor(state.buildings.lodge.level / TUNING.works.each);

/** How many Works the hive has, but for the one an Architect's Raising day set off on (`hero.own`) and the free ones, and how many it may: one for each `works.each` raised levels of the Lodge, and an Architect's more (#597). */
export const worksOf = (state: Pick<GameState, 'groundworks' | 'buildings' | 'hero'>): { readonly has: number; readonly may: number } => ({
  has: worksCounted(state.groundworks, state.hero?.own),
  may: allowed(state) + (state.hero?.id === 'architect' ? TUNING.heroes.architect : 0),
});

/** The Lodge's raised level that allows one Work more than it does now. */
export const nextWorkAt = (state: Pick<GameState, 'groundworks' | 'buildings' | 'hero'>): number => (allowed(state) + 1) * TUNING.works.each;

/** Whether `cell` may ever have a Work: a held cell, never the Heart. */
export const takesWork = (state: Pick<GameState, 'map'>, cell: string): boolean => cell !== HEART && state.map.cells[cell]?.side === 'hive';

/** Whether the Lodge doesn't count a Work on `cell` now: a Raising day that ends with one acts there. */
export const isOwnWork = (state: Pick<GameState, 'hero' | 'ladder' | 'map'>, cell: string): boolean => state.hero?.own === cell && actingNow(state).raising?.cell === cell;

/** Whether `kind` may be ordered on `cell`: a held cell that isn't it already, `kind` offered here, and the Lodge allowing one more, or this one in another's place, or not counting it. */
export function mayOrderWork(state: GameState, cell: string, kind: WorkKind): boolean {
  const was = workOn(state, cell);
  const { has, may } = worksOf(state);
  return takesWork(state, cell) && worksHere(state).includes(kind) && was?.kind !== kind && (was !== null || has < may || isOwnWork(state, cell));
}

/** `state` with `kind` ordered on `cell`, nothing of it built; one there before is taken down, and leaves it free if it was. */
export const orderWork = (state: GameState, cell: string, kind: WorkKind): GameState => ({ ...state, groundworks: { ...state.groundworks, [cell]: { kind, work: 0, stands: false, ...(state.groundworks[cell]?.free === true ? { free: true as const } : {}) } } });

/** `state` with the Work on `cell` taken down. */
export const takeWorkDown = (state: GameState, cell: string): GameState => ({ ...state, groundworks: Object.fromEntries(Object.entries(state.groundworks).filter(([k]) => k !== cell)) });

/** How far the Work on `key` is built, 0 to 1; null with none. */
export function workBuilt(state: Pick<GameState, 'groundworks' | 'levels'>, key: string): number | null {
  const w = workOn(state, key);
  return w === null ? null : w.stands ? 1 : Math.min(1, w.work / workAsks(levelIn(state.levels, key)));
}

/** The seconds the hive's builders, as many as there are now, take over what is left of the Work on `key`, or over one ordered there; null with no builder on it. */
export function workSeconds(state: GameState, key: string): number | null {
  const under = workOn(state, key);
  // What kind it is changes nothing: a Yard hastens the cells beside it, never its own.
  const on = under === null || under.stands ? orderWork(state, key, 'granary') : state;
  const at = buildersNow(on).find((b) => b.key === key);
  return at === undefined || at.rate <= 0 ? null : Math.max(0, workAsks(levelIn(state.levels, key)) - on.groundworks[key]!.work) / at.rate;
}
