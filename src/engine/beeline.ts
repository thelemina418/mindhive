/**
 * The beeline (spec 04, The beeline; GLOSSARY.md, Beeline; ADR 0025): a
 * chain of her cells the player draws in tending, each beside the one
 * before, the first beside the hive's ground. It is the aim's fourth
 * choice: while the aim is `beeline`, soldiers and champions strike its next
 * cell (the first of its cells the hive doesn't hold) first, when they can
 * reach it, and `wide` ranks the rest (the strike's order, `strike.ts`).
 * Drawing one sets the aim to it; when its last cell falls it is done and
 * the aim goes back to what it was drawn over. It steers soldiers only (ADR
 * 0018); the plain player's sites break their ties toward its next cell
 * while the aim is `beeline` (`src/pace/sites.ts`). Pure.
 */
import { byKey } from './front';
import { depthOf, distance, neighbours, type Cell } from './map';
import { add, type Num } from './num';
import { CHORONZON, shellOf, type Shell } from './shells';
import { unlined, type Aim, type Beeline, type GameState, type OrderReadout } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** Whether the shell is Choronzon, who scatters the beeline (spec 08): the only shell rule in the game. */
export const scattered = (state: GameState): boolean => state.ladder.shell === CHORONZON;

/**
 * The beeline in effect (spec 08, Choronzon and the supernal shells): none
 * while the shell is Choronzon, the orders' beeline otherwise. Every reader
 * of the beeline reads it.
 */
export const beelineInEffect = (state: GameState): Beeline | null => (scattered(state) ? null : state.orders.beeline);

/** The beeline's next cell on `cells`: the first of `chain` the hive doesn't hold, or null with none left (or no chain). */
export const nextOf = (cells: Cells, chain: readonly string[] | null): string | null => chain?.find((k) => cells[k]?.side !== 'hive') ?? null;

/** The next cell of the beeline in effect, on the map now, or null. */
export const beelineNext = (state: GameState): string | null => nextOf(state.map.cells, beelineInEffect(state)?.cells ?? null);

/**
 * The plain player's tie-break for its sites (`src/pace/sites.ts`), as a
 * sort's comparison: among cells its own rule ranks equal, the one nearest
 * `next` (the beeline's next cell) first, then by key. With none, by key alone.
 */
export const byBeeline =
  (shell: Shell, next: string | null) =>
  (a: string, b: string): number =>
    (next === null ? 0 : distance(shell, a, next) - distance(shell, b, next)) || byKey(a, b);

/**
 * The aim in effect (ADR 0025): the orders' aim, but `wide` for an aim of
 * `beeline` with no beeline in effect (none drawn, or on Choronzon).
 */
export const aimInEffect = (state: GameState): Aim => (state.orders.aim === 'beeline' && beelineInEffect(state) === null ? 'wide' : state.orders.aim);

/** Whether `chain` is a beeline on `cells` now: her cells, none twice, the first beside the hive's ground and each beside the one before. */
export function isChain(shell: Shell, cells: Cells, chain: readonly string[]): boolean {
  if (chain.length === 0 || new Set(chain).size !== chain.length) return false;
  if (!chain.every((k) => cells[k]?.side === 'shell')) return false;
  const beside = (a: string, b: string): boolean => neighbours(shell, a).includes(b);
  return neighbours(shell, chain[0]!).some((k) => cells[k]?.side === 'hive') && chain.every((k, i) => i === 0 || beside(chain[i - 1]!, k));
}

/** Whether a drag starting on `key` draws the beeline, its waits aside (spec 04, The beeline): off Choronzon, from a held cell beside her ground. */
export function beelineStart(state: GameState, key: string): boolean {
  const { cells } = state.map;
  return !scattered(state) && cells[key]?.side === 'hive' && neighbours(shellOf(state), key).some((n) => cells[n]?.side === 'shell');
}

/** Whether a beeline drawn by a drag from the held cell `from` along `chain` may go on to `key`: still a chain (`isChain`), its first cell beside `from`. */
export function beelineGoesOn(state: GameState, from: string, chain: readonly string[], key: string): boolean {
  const shell = shellOf(state);
  return isChain(shell, state.map.cells, [...chain, key]) && (chain.length > 0 || neighbours(shell, from).includes(key));
}

/**
 * The beeline a tap on `to` draws (spec 04, The beeline): the shortest chain
 * of her cells from the hive's ground to it, fewest cells first, then the
 * least hold in all, ties by key. Null when `to` is not hers or no chain
 * reaches it.
 */
export function shortestBeeline(state: GameState, to: string): string[] | null {
  const shell = shellOf(state);
  const cells = state.map.cells;
  if (cells[to]?.side !== 'shell') return null;
  const best = new Map<string, { hold: Num; prev: string | null }>();
  // Her cells beside the hive's ground, the first layer; each next layer reached from the last.
  let layer = Object.keys(cells)
    .filter((k) => cells[k]!.side === 'shell' && neighbours(shell, k).some((n) => cells[n]?.side === 'hive'))
    .sort(byKey);
  for (const k of layer) best.set(k, { hold: cells[k]!.hold, prev: null });
  while (layer.length > 0 && !best.has(to)) {
    const next = new Map<string, { hold: Num; prev: string }>();
    for (const from of layer) {
      for (const k of neighbours(shell, from)) {
        if (cells[k]?.side !== 'shell' || best.has(k)) continue;
        const hold = add(best.get(from)!.hold, cells[k]!.hold);
        const had = next.get(k);
        if (had === undefined || hold.lt(had.hold) || (hold.eq(had.hold) && byKey(from, had.prev) < 0)) next.set(k, { hold, prev: from });
      }
    }
    for (const [k, v] of next) best.set(k, v);
    layer = [...next.keys()].sort(byKey);
  }
  if (!best.has(to)) return null;
  const chain: string[] = [];
  for (let k: string | null = to; k !== null; k = best.get(k)!.prev) chain.unshift(k);
  return chain;
}

const same = (a: readonly string[] | undefined, b: readonly string[]): boolean => a !== undefined && a.length === b.length && a.every((k, i) => k === b[i]);

/** Whether `setBeeline` would change something: a chain of her cells (`isChain`), or none, and not the beeline drawn. Never on Choronzon, who scatters it. */
export const mayBeeline = (state: GameState, beeline: readonly string[] | null): boolean =>
  !scattered(state) && (beeline === null ? state.orders.beeline !== null : !same(state.orders.beeline?.cells, beeline) && isChain(shellOf(state), state.map.cells, beeline));

/**
 * `state` with the beeline drawn along `beeline`, replacing any, and the aim
 * set to `beeline`, remembering the aim it was drawn over; or the beeline
 * cleared, an aim of `beeline` going back to that aim (`unlined`). A beeline
 * first drawn flags its Grimoire entry.
 */
export function setBeeline(state: GameState, beeline: readonly string[] | null): GameState {
  const { orders } = state;
  if (beeline === null) return { ...state, orders: unlined(orders) };
  const { flagged } = state.grimoire;
  const grimoire = flagged.includes('Beeline') ? state.grimoire : { ...state.grimoire, flagged: [...flagged, 'Beeline' as const] };
  const was = orders.aim === 'beeline' ? (orders.beeline?.was ?? 'wide') : orders.aim;
  return { ...state, orders: { ...orders, beeline: { cells: [...beeline], was }, aim: 'beeline' }, grimoire };
}

/** Whether the beeline's readout shows, in the map's line: from the first beeline drawn, which flags its Grimoire entry (spec 03, Disclosure). */
export const showsBeeline = (state: GameState): boolean => state.grimoire.flagged.includes('Beeline');

/** The beeline's readout (spec 04, The beeline): `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`. */
export function beelineReadout(state: GameState): OrderReadout {
  const beeline = beelineInEffect(state);
  if (beeline === null) return { name: 'Beeline', value: 'none', effect: null };
  const { cells } = beeline;
  const taken = cells.filter((k) => state.map.cells[k]?.side === 'hive').length;
  return { name: 'Beeline', value: `${cells.length} ${cells.length === 1 ? 'cell' : 'cells'}`, effect: `${taken} taken · ends at depth ${depthOf(shellOf(state), cells.at(-1)!)}` };
}
