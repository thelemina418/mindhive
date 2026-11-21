/**
 * Conquest (04-conquest.md, Targeting and diversion): the target absorbing
 * diverted qi, and the cell it leaves behind once its resistance is met. Pure.
 */
import { add, div, gt, gte, min, mul, sub, toNumber, ZERO, type Num } from './num';
import { keyOf, type Allowance, type CellKey, type Hex, type Planet, type SigilKind } from './hive';
import { TUNING } from './catalogue';
import { hiveRates } from './routing';
import type { GameState, Mode } from './state';

/**
 * The qi/s the target absorbs while the hive runs in `mode`: its diversion in
 * flow (in hidden flow `pass` holds it for the report instead), ×`TUNING.breather`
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
 * resistance (none carries over). Unchanged with no sealed target.
 */
export function absorb(state: GameState, qi: Num): GameState {
  const at = unabsorbed(state);
  if (!at || !gt(qi, 0)) return state;
  if (gte(qi, at.left)) return conquer(state);
  return { ...state, absorbed: { ...state.absorbed, [at.key]: add(state.absorbed[at.key] ?? ZERO, qi) } };
}

/**
 * Conquers the target: its cell becomes open and empty, the target is
 * cleared, its absorbed qi is dropped (none carries over) and the cell joins
 * `hive.conquered`. A sanctum unseals its planet, for good, and the ☿
 * sanctum also grants its sigil allowance to this hive (gone on swarm).
 * Unchanged with no sealed target.
 */
export function conquer(state: GameState): GameState {
  const at = unabsorbed(state);
  if (!at) return state;
  const { [at.key]: _dropped, ...absorbed } = state.absorbed;
  const { hive } = state;
  const cell = hive.cells[at.key];
  const sanctum = cell?.kind === 'sealed' ? cell.sanctum : null;
  return {
    ...state,
    absorbed,
    unsealed: sanctum && !state.unsealed.includes(sanctum) ? [...state.unsealed, sanctum] : state.unsealed,
    hive: {
      ...hive,
      cells: { ...hive.cells, [at.key]: { kind: 'open' } },
      target: null,
      conquered: [...hive.conquered, at.key],
      allowance: sanctum ? withSanctumSigils(hive.allowance, sanctum) : hive.allowance,
    },
  };
}

/** The sigil allowance each sanctum grants when conquered (04-conquest.md, Sanctums). */
const SANCTUM_SIGILS: Partial<Record<Planet, Partial<Record<SigilKind, number>>>> = { Mercury: { Conduit: 1 } };

function withSanctumSigils(allowance: Allowance, sanctum: Planet): Allowance {
  const granted = Object.entries(SANCTUM_SIGILS[sanctum] ?? {}) as [SigilKind, number][];
  if (granted.length === 0) return allowance;
  const sigils = { ...allowance.sigils };
  for (const [sigil, n] of granted) sigils[sigil] = (sigils[sigil] ?? 0) + n;
  return { ...allowance, sigils };
}
