/**
 * Targeting (04-conquest.md, Targeting and diversion): which qliphah the
 * hive's bordering glyphs divert qi into. Pure; the caller checks the mode.
 */
import { along, DIRECTIONS, keyOf, neighbours, ring, type Hex, type Hive } from './hive';
import { CATALOGUE, type Element } from './catalogue';
import { toNumber } from './num';
import type { HiveRates } from './routing';
import { isMapped } from './arc';
import type { GameState } from './state';
import { abyssGated } from './shells';
import { isFree } from './placement';

/** Whether `cell` borders the hive: an open cell or the Heart lies beside it. */
export const bordersHive = (hive: Hive, cell: Hex): boolean =>
  neighbours(cell).some((n) => {
    const kind = hive.cells[keyOf(n)]?.kind;
    return ring(n) <= hive.maxRadius && (kind === 'open' || kind === 'heart');
  });

/**
 * Whether `cell` may be targeted: a mapped qliphah bordering the hive. That is
 * one within the arc's radius, or a sealed sanctum mapped beyond it (the ♄
 * sanctum in Albedo, spec 07). Ordinary cells beyond the radius are never mapped.
 * The Supernals sanctum cannot be targeted while the Abyss is gated: until
 * the hive's six planetary shells have fallen (`abyssGated`, #47).
 */
export function isTargetable(hive: Hive, cell: Hex): boolean {
  const k = keyOf(cell);
  if (k === hive.sanctums.Supernals && abyssGated(hive)) return false;
  return hive.cells[k]?.kind === 'sealed' && isMapped(hive, cell) && bordersHive(hive, cell);
}

/** Whether `target` is the first cell that is not empty along a straight line from `cell`, in any direction. */
function chargesInto(hive: Hive, cell: Hex, target: Hex): boolean {
  return DIRECTIONS.some((d) => {
    let at = along(cell, d);
    while (isFree(hive, at)) at = along(at, d);
    return keyOf(at) === keyOf(target);
  });
}

/**
 * Whether the glyph on `cell` reaches the hive's target, and so diverts into
 * it: the target lies within its variety's reach (1, bordering, unless the
 * variety says more, as Ishtar does), or, for a charging glyph (Enyalios), at
 * the end of a straight line of empty cells from it. False with no target or
 * no glyph.
 */
export function reachesTarget(hive: Hive, cell: Hex): boolean {
  const { target } = hive;
  const content = hive.contents[keyOf(cell)];
  if (!target || content?.kind !== 'glyph') return false;
  const info = CATALOGUE[content.variety];
  const apart = ring({ q: target.q - cell.q, r: target.r - cell.r });
  return (apart >= 1 && apart <= (info.reach ?? 1)) || (!!info.charges && chargesInto(hive, cell, target));
}

/** Whether the target may change now: in tending, with no honesty report owed (its held diversion is for the target). */
export const targetUnlocked = (state: Pick<GameState, 'session' | 'honesty'>): boolean =>
  state.session.mode === 'tending' && !state.honesty;

/** Whether the player may target `cell` now: the target unlocked, and `cell` targetable (`isTargetable`). */
export const canTarget = (state: Pick<GameState, 'hive' | 'session' | 'honesty'>, cell: Hex): boolean =>
  targetUnlocked(state) && isTargetable(state.hive, cell);

/** Makes `cell` the target, replacing any other. Unchanged when it cannot be targeted or already is. */
export function setTarget(hive: Hive, cell: Hex): Hive {
  if (!isTargetable(hive, cell) || (hive.target && keyOf(hive.target) === keyOf(cell))) return hive;
  return { ...hive, target: cell };
}

/** Clears the target. Unchanged when there is none. */
export const clearTarget = (hive: Hive): Hive => (hive.target ? { ...hive, target: null } : hive);

/** A glyph diverting qi into the target: its cell, the tint of the qi it diverts (raw when null), and the qi/s. */
export interface Mote {
  readonly from: Hex;
  readonly tint: Element | null;
  readonly rate: number;
}

/**
 * Every glyph diverting qi into the hive's target now, for its motes: those
 * that reach the target with a diversion above 0, each with the tint of the
 * qi leaving its cell on its route. None in tending or while a focus session
 * is paused: then nothing is diverted.
 */
export function motesOf(state: Pick<GameState, 'hive' | 'session'>, rates: Pick<HiveRates, 'byCell' | 'routes'>): Mote[] {
  const { hive, session } = state;
  if (!hive.target || session.mode === 'tending' || session.paused) return [];
  return Object.entries(rates.byCell).flatMap(([k, flow]) => {
    const [q, r] = k.split(',').map(Number) as [number, number];
    const from = { q, r };
    const rate = toNumber(flow.diverted);
    if (rate <= 0 || !reachesTarget(hive, from)) return [];
    const tint = rates.routes.flatMap(({ cells, tints }) => {
      const i = cells?.findIndex((c) => keyOf(c) === k) ?? -1;
      return i >= 0 && tints ? [tints[i] ?? null] : [];
    })[0];
    return [{ from, tint: tint ?? null, rate }];
  });
}
