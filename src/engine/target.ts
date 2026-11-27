/**
 * Targeting (04-conquest.md, Targeting and diversion): which qliphah the
 * hive's bordering glyphs divert qi into. Pure; the caller checks the mode.
 */
import { keyOf, neighbours, ring, type Hex, type Hive } from './hive';
import { CATALOGUE } from './catalogue';
import { isMapped } from './arc';
import type { GameState } from './state';
import { abyssGated } from './shells';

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

/**
 * Whether the glyph on `cell` reaches the hive's target, and so diverts into
 * it: the target lies within its variety's reach (1, bordering, unless the
 * variety says more, as Ishtar does). False with no target or no glyph.
 */
export function reachesTarget(hive: Hive, cell: Hex): boolean {
  const { target } = hive;
  const content = hive.contents[keyOf(cell)];
  if (!target || content?.kind !== 'glyph') return false;
  const apart = ring({ q: target.q - cell.q, r: target.r - cell.r });
  return apart >= 1 && apart <= (CATALOGUE[content.variety].reach ?? 1);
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
