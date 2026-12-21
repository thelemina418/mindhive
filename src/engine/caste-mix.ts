/**
 * The caste mix (spec 04, The tended hive, Orders; spec 02, Castes and
 * room): each caste's room, the castes a brood splits into, where a new
 * bee goes, and the orders that set them, with their legality. Pure.
 */
import { neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { isShare } from './orders';
import { TUNING } from './tuning';
import { levelIn } from './warmth';
import { levelsOf } from './buildings';
import { combIn, combRoom } from './comb-levels';
import { championsRoom } from './champion-post';
import { optionsHeld } from './options';
import { edgeCap } from './elites';
import { NO_REACH, strikersOf, struckFront, type Reach } from './strike';
import { swayOf } from './sway';
import { combsNow, levelsNow } from './talisman-rules';
import { KEPT, type BuildingLevels, type Buildings, type CellLevels, type Combs, type GameState, type HiveLife, type Kept, type OrderReadout, type Orders, type Want } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The hive's bees: the whole bees of the brood, and its four castes. */
export interface Bees {
  readonly total: number;
  readonly workers: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly nurses: number;
  readonly champions: number;
}

/** How many bees of each caste the hive has work for now (GLOSSARY.md, Room), the champions the armouries have room for, and what the front can use: the soldiers' room and the harriers. */
export interface Room {
  readonly workers: number;
  readonly builders: number;
  readonly nurses: number;
  readonly soldiers: number;
  readonly champions: number;
  readonly use: number;
}

/** Float error a whole bee forgives: a brood a hair short of a whole bee, by sums of hatches, counts it. */
const SLACK = 1e-6;

/** The whole bees of a brood. */
export const wholeBees = (brood: number): number => Math.floor(brood + SLACK);

/** The edges of the front in `cells` (GLOSSARY.md, Edge): each held cell beside each cell of hers. */
export function edgesOf(shell: Shell, cells: Cells): number {
  let n = 0;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    for (const b of neighbours(shell, key)) if (cells[b]?.side === 'hive') n++;
  }
  return n;
}

/** The soldiers' room across the front's edges in `cells`: `castes.perEdge` across each, and an elite's close cap across each into a close cell (`edgeCap`); the edges ♂'s 2-point talismans reach two away counted, and no end to it across an edge of ♂'s 3-point one's cell (`reach`, spec 07). */
function soldiersRoom(shell: Shell, cells: Cells, reach: Reach = NO_REACH): number {
  let n = 0;
  for (const key of struckFront(shell, cells, reach.far)) {
    const from = strikersOf(shell, cells, key, reach.far);
    if (from.some((k) => reach.open.has(k))) return Infinity;
    n += from.length * edgeCap(shell, cells, key, reach.edge);
  }
  return n;
}

/** The workers' room on one held cell: `harvest.perCell`, `levels.room` more a level, and its comb's room (spec 04, Combs and propolis); none on a cell a building takes (spec 04, The tended hive, Building kinds). */
export function workersRoom(levels: CellLevels, buildings: Buildings, combs: Combs, key: string): number {
  if (buildings[key] !== undefined) return 0;
  return TUNING.harvest.perCell + TUNING.levels.room * levelIn(levels, key) + combRoom(combIn(combs, key));
}

/** The workers' room on the held cell `key` now. */
export const cellRoom = (state: Pick<GameState, 'levels' | 'buildings' | 'combs' | 'talismans' | 'ladder' | 'map' | 'session'>, key: string): number => workersRoom(state.levels, state.buildings, combsNow(state), key);

/**
 * Each caste's room (spec 02, Castes and room; spec 04, The tended hive,
 * Building kinds): workers on every held cell by its level and its comb,
 * none on a building's; builders the hive's own `builders.room` and
 * `lodge.room` a lodge level; nurses `nursery.room` a nursery level;
 * champions `armoury.room` an armoury level and the planets' `granted`
 * room (♂'s level 1, spec 07); soldiers `castes.perEdge`
 * across each edge of the front (an elite's close cap into a close cell),
 * and `champions` more where the champions stand (`championEdges`); and
 * what the front can use, its room and `castes.harriers` more while there
 * is a front.
 */
export function roomIn(shell: Shell, cells: Cells, levels: CellLevels, buildings: Buildings, buildingLevels: BuildingLevels, combs: Combs, champions = 0, granted = 0, reach?: Reach): Room {
  let workers = 0;
  for (const [key, cell] of Object.entries(cells)) if (cell.side === 'hive') workers += workersRoom(levels, buildings, combs, key);
  const front = soldiersRoom(shell, cells, reach);
  const soldiers = front + champions;
  const of = (kind: 'nursery' | 'lodge' | 'armoury'): number => TUNING[kind].room * levelsOf(buildings, buildingLevels, kind);
  return { workers, builders: TUNING.builders.room + of('lodge'), nurses: of('nursery'), soldiers, champions: of('armoury') + granted, use: soldiers + (front > 0 ? TUNING.castes.harriers : 0) };
}

/** Each caste's room now, the champions' edges and the planets' champions' room counted. */
export const room = (state: GameState): Room =>
  roomIn(shellOf(state), state.map.cells, state.levels, state.buildings, levelsNow(state), combsNow(state), championsRoom(state), optionsHeld(state).champions, swayOf(state).rules);

/** `state` with its nurses, builders and champions no more than their room: those past it are workers and soldiers again (spec 04, The tended hive: a building taken down or standing down). */
export function roomsAfter(state: GameState): GameState {
  const r = room(state);
  const { nurses, builders, champions } = state.hive;
  if (nurses <= r.nurses && builders <= r.builders && champions <= r.champions) return state;
  return { ...state, hive: { ...state.hive, nurses: Math.min(nurses, r.nurses), builders: Math.min(builders, r.builders), champions: Math.min(champions, r.champions) } };
}

/** How many of a `pool` of workers and soldiers are soldiers: the share, rounded, and no more than the front can `use` when the tick box is on. */
export function soldiersOf(pool: number, orders: Pick<Orders, 'soldiers' | 'onlyUsable'>, use: number): number {
  const share = Math.round((orders.soldiers / 100) * pool);
  return Math.max(0, Math.min(pool, orders.onlyUsable ? Math.min(share, use) : share));
}

/** The castes of `hive` under `orders`, the front able to `use` so many soldiers: builders and nurses as kept, champions apart, Teth's soldiers (`sworn`) soldiers whatever the share, the rest split by the soldiers' share every second. */
export function castesOf(hive: Pick<HiveLife, 'brood' | 'builders' | 'nurses' | 'champions'> & Partial<Pick<HiveLife, 'sworn'>>, orders: Pick<Orders, 'soldiers' | 'onlyUsable'>, use: number): Bees {
  const total = wholeBees(hive.brood);
  const pool = Math.max(0, total - hive.builders - hive.nurses - hive.champions);
  const sworn = Math.min(pool, hive.sworn ?? 0);
  const soldiers = sworn + soldiersOf(pool - sworn, orders, Math.max(0, use - sworn));
  return { total, workers: pool - soldiers, builders: hive.builders, soldiers, nurses: hive.nurses, champions: hive.champions };
}

/** The hive's bees now. */
export const bees = (state: GameState): Bees => castesOf(state.hive, state.orders, room(state).use);

/** What a kept caste wants of the new bees: its number, or all its room, never past its room. */
export const wantOf = (want: Want, roomFor: number): number => (want === 'all' ? roomFor : Math.min(want, roomFor));

/** The kept castes in the order a new bee is offered them. */
export const offered = (first: Kept): readonly Kept[] => (first === KEPT[0] ? KEPT : [...KEPT].reverse());

/**
 * The kept castes once `hatched` whole bees join the hive (spec 02, Each
 * step 1): each joins the first kept caste, in the mix's order, short of
 * what it wants; otherwise it joins the pool of workers and soldiers.
 */
export function hatchInto(kept: Readonly<Record<Kept, number>>, hatched: number, orders: Pick<Orders, Kept | 'first'>, roomFor: Readonly<Record<Kept, number>>): Record<Kept, number> {
  const out = { ...kept };
  for (let i = 0; i < hatched; i++) {
    const to = offered(orders.first).find((c) => out[c] < wantOf(orders[c], roomFor[c]));
    if (to === undefined) break;
    out[to]++;
  }
  return out;
}

/** Whether `setCastes` would change something: a share, and not the one set. */
export const mayCastes = (state: GameState, soldiers: number): boolean => isShare(soldiers) && soldiers !== state.orders.soldiers;

/** `state` with the soldiers' share set: the hive keeps to it from now, so it moves bees at once. */
export const setCastes = (state: GameState, soldiers: number): GameState => ({ ...state, orders: { ...state.orders, soldiers } });

/** Whether `setOnlyUsable` would change something. */
export const mayOnlyUsable = (state: GameState, onlyUsable: boolean): boolean => onlyUsable !== state.orders.onlyUsable;

/** `state` kept to what the front can use or off: no more soldiers than the front can use. */
export const setOnlyUsable = (state: GameState, onlyUsable: boolean): GameState => ({ ...state, orders: { ...state.orders, onlyUsable } });

/** Whether `setWant` would change something: all its room, or a whole number up to the caste's room, and not the one set. */
export const mayWant = (state: GameState, caste: Kept, want: Want): boolean =>
  KEPT.includes(caste) && want !== state.orders[caste] && (want === 'all' || (Number.isInteger(want) && want >= 0 && want <= room(state)[caste]));

/** `state` with what a kept caste wants of the new bees set: the bees already hatched keep their caste. */
export const setWant = (state: GameState, caste: Kept, want: Want): GameState => ({ ...state, orders: { ...state.orders, [caste]: want } });

/** Whether `setFirst` would change something: a kept caste, not the one first. */
export const mayFirst = (state: GameState, caste: Kept): boolean => KEPT.includes(caste) && caste !== state.orders.first;

/** `state` with `caste` offered a new bee first. */
export const setFirst = (state: GameState, caste: Kept): GameState => ({ ...state, orders: { ...state.orders, first: caste } });

/**
 * Whether `moveBees` may move `count` bees to a kept caste from the workers
 * and soldiers (or, negative, from it to them): a whole number, not 0, the
 * bees there to move, and never past the caste's room.
 */
export function mayMoveBees(state: GameState, caste: Kept, count: number): boolean {
  if (!KEPT.includes(caste) || !Number.isInteger(count) || count === 0) return false;
  const b = bees(state);
  if (count < 0) return b[caste] >= -count;
  return b.workers + b.soldiers >= count && b[caste] + count <= room(state)[caste];
}

/** `state` with `count` bees moved to a kept caste (negative, from it): a number that stood at the caste's count follows the move. */
export function moveBees(state: GameState, caste: Kept, count: number): GameState {
  const was = state.hive[caste];
  const want = state.orders[caste];
  return {
    ...state,
    hive: { ...state.hive, [caste]: was + count },
    orders: want === was ? { ...state.orders, [caste]: was + count } : state.orders,
  };
}

/** Whether the nurses' rows show: the hive has room for a nurse (a nursery stands), or keeps one. */
export const showsNurses = (state: GameState): boolean => room(state).nurses > 0 || state.hive.nurses > 0;

/** A kept caste's name, as its rows read it. */
const KEPT_NAME: Readonly<Record<Kept, string>> = { nurses: 'Nurses', builders: 'Builders' };

/** What a kept caste wants, as a readout reads it. */
const wantWord = (want: Want): string => (want === 'all' ? 'all its room' : String(want));

/** The caste mix's rows beside the soldiers' share: the workers and each kept caste with its room, what each kept caste is hatched up to, and which is offered a new bee first. */
export interface CasteReadout {
  readonly workers: OrderReadout;
  readonly kept: Readonly<Record<Kept, OrderReadout>>;
  readonly wants: Readonly<Record<Kept, OrderReadout>>;
  readonly first: OrderReadout;
}

/**
 * The caste mix's readouts (spec 04, The tended hive, Orders): `Workers · 6 ·
 * room 8`, `Builders · 2 · room 4`, `Builders hatched to · all its room`,
 * and `New bees · nurses first`.
 */
export function casteReadout(state: GameState): CasteReadout {
  const b = bees(state);
  const r = room(state);
  const kept = (c: Kept): OrderReadout => ({ name: KEPT_NAME[c], value: String(b[c]), effect: `room ${r[c]}` });
  const wants = (c: Kept): OrderReadout => ({ name: `${KEPT_NAME[c]} hatched to`, value: wantWord(state.orders[c]), effect: null });
  return {
    workers: { name: 'Workers', value: String(b.workers), effect: `room ${r.workers}` },
    kept: { nurses: kept('nurses'), builders: kept('builders') },
    wants: { nurses: wants('nurses'), builders: wants('builders') },
    first: { name: 'New bees', value: `${state.orders.first} first`, effect: null },
  };
}
