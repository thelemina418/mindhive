/**
 * Conquest (04-conquest.md, Targeting and diversion): the target absorbing
 * diverted qi, and the cell it leaves behind once its resistance is met. Pure.
 */
import { add, div, gt, gte, lt, min, mul, sub, toNumber, ZERO, type Num } from './num';
import { cellsWithin, hexOf, keyOf, neighbours, ring, type CellKey, type Hex, type Hive } from './hive';
import { TUNING, type BuiltArc } from './catalogue';
import { arcOf } from './arc';
import { hiveRates } from './routing';
import { activePaths } from './paths';
import { isTargetable, reachesTarget } from './target';
import { withConduit } from './queen';
import { vowsConquered } from './vows';
import { carries } from './vow-regrowth';
import type { GameState, Mode } from './state';

/**
 * The qi/s the target absorbs while the hive runs in `mode`: its diversion in
 * focus (in hidden focus `pass` holds it for the report instead), ×`TUNING.breather`
 * in a breather; nothing in tending or with no target.
 */
export function absorbing(state: GameState, mode: Mode): Num {
  const { target } = state.hive;
  if (!target || mode === 'tending') return ZERO;
  const diverted = hiveRates(state, mode).diversion[keyOf(target)] ?? ZERO;
  return mode === 'breather' ? mul(diverted, TUNING.breather) : diverted;
}

/** The share of `cell`'s resistance absorbed so far, 0 to 1; 0 for a cell that is not a qliphah. */
export function absorbedShare(state: Pick<GameState, 'hive' | 'absorbed'>, cell: Hex): number {
  const at = state.hive.cells[keyOf(cell)];
  const absorbed = state.absorbed[keyOf(cell)];
  if (at?.kind !== 'sealed' || !absorbed) return 0;
  return toNumber(min(1, div(absorbed, at.resistance)));
}

/** The sealed target's key, its full resistance and the part of it not yet absorbed (`left`), or null with no sealed target. */
export function unabsorbed(state: GameState): { key: CellKey; resistance: Num; left: Num } | null {
  const { target } = state.hive;
  const cell = target && state.hive.cells[keyOf(target)];
  if (!target || cell?.kind !== 'sealed') return null;
  const key = keyOf(target);
  return { key, resistance: cell.resistance, left: sub(cell.resistance, state.absorbed[key] ?? ZERO) };
}

/**
 * Adds `qi` to the target's absorbed qi, conquering it when that meets its
 * resistance. None carries over, unless Regrowth is fulfilled (#195): then the
 * qi beyond it is absorbed by the next target, which it may conquer too.
 * Unchanged with no sealed target.
 */
export function absorb(state: GameState, qi: Num): GameState {
  const at = unabsorbed(state);
  if (!at || !gt(qi, 0)) return state;
  if (gte(qi, at.left)) return carries(state) ? absorb(conquer(state), sub(qi, at.left)) : conquer(state);
  return { ...state, absorbed: { ...state.absorbed, [at.key]: add(state.absorbed[at.key] ?? ZERO, qi) } };
}

/**
 * Conquers the target: its cell becomes open and empty, the target is
 * cleared, its absorbed qi is dropped (none carries over) and the cell joins
 * `hive.conquered`. With Mem, each qliphah beside it counts a share of its own
 * resistance as absorbed (`weakened`). A sanctum unseals its planet, for good, or,
 * the Supernals', crosses the Abyss, for good; unsealing ☿ grants its
 * Conduit for good (`withConduit`), so this hive has it at once. Then the
 * vows acting in this hive act on the fall (`vowsConquered`); a qliphah
 * they leave holding its resistance falls too (`filledBy`).
 * Unchanged with no sealed target.
 */
export function conquer(state: GameState): GameState {
  const at = unabsorbed(state);
  if (!at) return state;
  const { [at.key]: _dropped, ...kept } = state.absorbed;
  const { hive } = state;
  const absorbed = weakened(hive, arcOf(state), at.key, kept);
  const cell = hive.cells[at.key];
  const holder = cell?.kind === 'sealed' ? cell.sanctum : null;
  // The Supernals unseal no planet: conquering them crosses the Abyss, for good.
  const sanctum = holder === 'Supernals' ? null : holder;
  const unsealed = sanctum && !state.unsealed.includes(sanctum) ? [...state.unsealed, sanctum] : state.unsealed;
  const conquered: GameState = {
    ...state,
    absorbed,
    unsealed,
    abyssCrossed: state.abyssCrossed || holder === 'Supernals',
    hive: {
      ...hive,
      cells: { ...hive.cells, [at.key]: { kind: 'open' } },
      target: null,
      conquered: [...hive.conquered, at.key],
      allowance: withConduit(hive.allowance, unsealed, state.queen, state.vows.rewards),
    },
  };
  // The vows act on the fall before the hive targets afresh (Hardening's harder neighbours, #196).
  const vowed = vowsConquered(conquered, at.key);
  const filled = filledBy(conquered, vowed);
  if (filled.length) return filled.reduce((s, key) => (s.hive.cells[key]?.kind === 'sealed' ? conquer({ ...s, hive: { ...s.hive, target: hexOf(key) } }) : s), vowed);
  const next = autoTargeted(vowed);
  return next ? { ...vowed, hive: next } : vowed;
}

/**
 * The qliphoth the vows left holding qi that meets their resistance, which
 * they did not before (Hardening's reward lowering a resistance to or below
 * what a cell holds, #196): each falls as the target would on meeting it.
 * Empty with no vow acting, so a plain hive's conquests are untouched.
 */
function filledBy(before: GameState, after: GameState): CellKey[] {
  if (after === before) return [];
  const full = (s: GameState, key: CellKey): boolean => {
    const cell = s.hive.cells[key];
    const held = s.absorbed[key];
    return cell?.kind === 'sealed' && !!held && gte(held, cell.resistance);
  };
  return (Object.keys(after.absorbed) as CellKey[]).filter((key) => full(after, key) && !full(before, key));
}

/**
 * Mem: each qliphah within the arc's radius beside the cell `conquered`
 * counts `TUNING.paths.Mem` × strength of its own resistance as absorbed,
 * added to what it holds, never past its resistance. `absorbed` unchanged
 * without Mem.
 */
function weakened(hive: Hive, arc: BuiltArc, conquered: CellKey, absorbed: Record<CellKey, Num>): Record<CellKey, Num> {
  const mem = activePaths(hive, arc).find((p) => p.path === 'Mem');
  if (!mem) return absorbed;
  const share = TUNING.paths.Mem * mem.strength;
  const out = { ...absorbed };
  for (const n of neighbours(hexOf(conquered))) {
    const cell = hive.cells[keyOf(n)];
    if (ring(n) > hive.maxRadius || cell?.kind !== 'sealed') continue;
    out[keyOf(n)] = min(cell.resistance, add(out[keyOf(n)] ?? ZERO, mul(cell.resistance, share)));
  }
  return out;
}

/**
 * The qliphah the hive would target itself (06-albedo.md, Automated
 * targeting): of the qliphoth it may target, those that some bordering glyph
 * would divert qi into in focus (so a locked one needs its own tint), the one
 * with the least resistance left; ties go by `cellsWithin` order. Null when
 * none qualifies. The engine applies it after every conquest, in every arc
 * (spec 11, #89); the pace players read the same rule.
 */
export function nextAutoTarget(state: Pick<GameState, 'hive' | 'zodiac' | 'absorbed' | 'swarms' | 'unsealed' | 'vows'>): Hex | null {
  return autoTargeted(state)?.target ?? null;
}

/**
 * The hive with the target `nextAutoTarget` names, or null when none
 * qualifies. It is the very hive the choice was routed on, so its rates are
 * cached already.
 */
export function autoTargeted(state: Pick<GameState, 'hive' | 'zodiac' | 'absorbed' | 'swarms' | 'unsealed' | 'vows'>): Hive | null {
  const { hive } = state;
  const candidates: { cell: Hex; left: Num }[] = [];
  // One ring past the radius, for a sanctum mapped beyond it (the ♄ sanctum).
  for (const cell of cellsWithin(hive.maxRadius + 1)) {
    if (!isTargetable(hive, cell)) continue;
    const at = hive.cells[keyOf(cell)];
    if (at?.kind !== 'sealed' || !reachedBySomeGlyph(hive, cell)) continue;
    candidates.push({ cell, left: sub(at.resistance, state.absorbed[keyOf(cell)] ?? ZERO) });
  }
  // Least left first; the sort is stable, so a tie keeps `cellsWithin` order.
  // Routing the hive is the cost, so it runs only until one qualifies.
  candidates.sort((a, b) => (lt(a.left, b.left) ? -1 : lt(b.left, a.left) ? 1 : 0));
  for (const { cell } of candidates) {
    const targeted = targetingIfDiverted(state, cell);
    if (targeted) return targeted;
  }
  return null;
}

/**
 * The qi/s the hive diverts into `cell` in focus as laid out: zero unless
 * `cell` is the hive's target. The pace players read it of trial layouts.
 */
export const divertedInto = (state: Pick<GameState, 'hive' | 'zodiac' | 'swarms' | 'unsealed' | 'vows'>, cell: Hex): Num =>
  hiveRates(state, 'focus').diversion[keyOf(cell)] ?? ZERO;

/**
 * The hive with `cell` as its target, when some glyph would then divert qi
 * into it in focus; else null. It is the very hive routed, so its rates are
 * cached already.
 */
export function targetingIfDiverted(state: Pick<GameState, 'hive' | 'zodiac' | 'swarms' | 'unsealed' | 'vows'>, cell: Hex): Hive | null {
  const targeted: Hive = { ...state.hive, target: cell };
  return gt(divertedInto({ ...state, hive: targeted }, cell), 0) ? targeted : null;
}

/**
 * Whether some glyph would reach `cell` were it the target: only such a glyph
 * diverts, so a cheap test before routing the whole hive (`autoTargeted`).
 */
function reachedBySomeGlyph(hive: Hive, cell: Hex): boolean {
  const aimed = { ...hive, target: cell };
  return Object.keys(hive.contents).some((k) => reachesTarget(aimed, hexOf(k as CellKey)));
}

