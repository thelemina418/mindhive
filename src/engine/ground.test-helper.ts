/** Test helper: games whose ground is set by hand, for layouts and broods no play reaches. */
import { HERO_IDS } from './hero-state';
import { frontPlaces, HEART, heartOf, initialState, NO_CASTES, mapCells, shellById, STORIES, TRAINED, trainerOf, TUNING, withNext, type BuildingKind, type ByCaste, type Cell, type GameState, type HiveLife, type ShellId } from './engine';
import { D, type Num } from './num';
import { atRest } from './second-hive';

/** Lilith, the shell most tests play on (a new game attempts Propylaia, #305). */
export const LILITH = shellById('lilith');

/** What a cell of Propylaia's that is neither its heart nor its Malphas holds in full at `depth`. */
export const propylaiaHold = (depth: number): number => TUNING.played.propylaia!.holds.base * TUNING.played.propylaia!.holds.growth ** depth;

/** Lilith's heart, at column 14 of the middle row. */
export const LILITH_HEART = heartOf(LILITH);

/** A brood of `brood` bees, every one a worker. */
export const broodOf = (brood: number): Pick<HiveLife, 'brood' | 'trained'> => ({ brood, trained: NO_CASTES });

/** `state` with each of `kinds` raised that many levels, nothing paid: its first stands where a first level does. */
export const raised = (state: GameState, kinds: Partial<Readonly<Record<BuildingKind, number>>>): GameState =>
  (Object.entries(kinds) as [BuildingKind, number][]).reduce((s, [kind, levels]) => Array.from({ length: levels }).reduce<GameState>((t) => withNext(t, kind), s), state);

/** `state` with that many of each caste trained, set by hand, each one's building raised to level 1 if it stands nowhere. */
export function trained(state: GameState, castes: Partial<ByCaste>): GameState {
  const built = TRAINED.filter((c) => castes[c] !== undefined && state.buildings[trainerOf(c)].level === 0).reduce((s, c) => raised(s, { [trainerOf(c)]: 1 }), state);
  return { ...built, hive: { ...built.hive, trained: { ...built.hive.trained, ...castes } } };
}

/** `state` with soldiers from an armoury: two in five of its bees unless a number is given, as many as the front has places for. */
export const army = (state: GameState, soldiers = Math.min(frontPlaces(state), Math.floor(0.4 * state.hive.brood))): GameState => trained(state, { soldiers });

/** The level the cells of a hive built up by hand stand at. */
const BUILT = 3;

/** What one soldier of a level 1 armoury strikes for a second from a cell at level 0: `TUNING.levers`' ♂ row. */
export const STING = 1.08;

/**
 * A new game (seed 5) on `shell` (Lilith unless named) with the cells given
 * set by hand and `brood` bees, all workers: a layout play doesn't reach from a new game,
 * a brood below the 400 one starts with, or a shell no play reaches yet.
 */
export function crafted(cells: Record<string, Partial<Cell>>, brood = 20, shell: ShellId = 'lilith'): GameState {
  const s = initialState(5, shell);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  // The story told and every Hero met, so nothing is owed on a hollow or as it falls.
  return { ...s, map: { ...s.map, cells: all }, hive: { ...s.hive, ...broodOf(brood) }, heroes: { ...s.heroes, picked: HERO_IDS }, told: STORIES };
}

/** The keys the hive holds, sorted. */
export const held = (s: GameState): string[] =>
  Object.keys(s.map.cells)
    .filter((k) => s.map.cells[k]!.side === 'hive')
    .sort();

/** `shell` (seed 5) with the hive holding every cell but its heart, each built up to level 3, and its heart struck down to a hold of 0.01: the soldiers of its armoury take it outright in the first second played. */
export function lastCell(shell: ShellId = 'lilith'): GameState {
  const heart = heartOf(shellById(shell));
  const places = mapCells(shellById(shell));
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(places.map(({ key }) => [key, key === heart ? { hold: D(0.01) } : { side: 'hive', yield: 1 }]));
  const s = army(crafted(cells, 400, shell), 8);
  return { ...s, levels: Object.fromEntries(places.filter(({ key }) => key !== heart && key !== HEART).map(({ key }) => [key, { level: BUILT, work: 0 }])) };
}

/** `state` with every held cell but the Heart built up to level 3, set by hand, as play reaches only over an hour or more. */
export const builtUp = (state: GameState): GameState => ({
  ...state,
  levels: Object.fromEntries(Object.keys(state.map.cells).filter((k) => k !== HEART && state.map.cells[k]!.side === 'hive').map((k) => [k, { level: BUILT, work: 0 }])),
});

/** `state` with `keys` held by the hive too, set by hand: ground a hive that stalls (#340) won't take in a test's time. */
export const alsoHeld = (state: GameState, ...keys: string[]): GameState => ({
  ...state,
  map: { ...state.map, cells: { ...state.map.cells, ...Object.fromEntries(keys.map((k) => [k, { ...state.map.cells[k]!, side: 'hive' as const }])) } },
});

/** `state` with one more cell left to the shell, the last held in key order (at `hold`, where given): the shell's heart falls before its every cell is taken, so the fall is not its completion. */
export const oneMoreOnShell = (state: GameState, hold?: Num): GameState => {
  const key = Object.keys(state.map.cells).filter((k) => k !== HEART && state.map.cells[k]!.side === 'hive').at(-1)!;
  const cell = state.map.cells[key]!;
  return { ...state, map: { ...state.map, cells: { ...state.map.cells, [key]: { ...cell, side: 'shell', hold: hold ?? cell.hold } } } };
};

/** `state` with the Armoury's Queen power at `level`, as a hive comes to Lilith from Propylaia's fall (#480): without it Lilith's ground recovers as fast as a first armoury strikes. */
export const armed = (state: GameState, level = 2): GameState => ({ ...state, queen: { ...state.queen, Mars: level } });

/** `lastCell`, with a cell more that nothing takes: the shell's heart falls in the first second played, and its completion doesn't come with it. */
export const lastHeart = (shell: ShellId = 'lilith'): GameState => army(oneMoreOnShell(lastCell(shell), D(1e12)));

/** `state` with the second slot bought and a hive at rest in it: `other`, a new one on `shell` unless given. */
export const withSecond = (state: GameState, shell: ShellId, other: GameState = initialState(9, shell)): GameState => ({ ...state, second: { hive: atRest(other), swapsAt: 'fall', slot: 0 } });
