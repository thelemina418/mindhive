/**
 * The levers (spec 09, The shape; Buildings; ADR 0033): what a building's
 * levels give its caste, written once for the seven planets. A lever is a
 * row of `TUNING.levers.planets`; `workings` reads each building as it works
 * now, and `play` and every readout take from it a caste's room, how fast it
 * trains, and what one of its bees does a second. Pure.
 */
import { thrownBy, type Woken } from './demon-rules';
import { habitById } from './habit-lookups';
import { countedOn } from './cell-levels';
import { levelOf } from './levels';
import type { Cell } from './map';
import { mul, pow, type Num } from './num';
import { PLANETS, type Planet } from './planets';
import { shellOf, type Shell } from './shells';
import { BUILDING_KINDS, type Buildings, type BuildingKind, type CellLevels, type GameState, type Queen, type TrainedCaste } from './state';
import { TUNING, type Lever } from './tuning';

/** The planet whose lever each building is. */
const PLANET_OF: Readonly<Record<BuildingKind, Planet>> = Object.fromEntries(PLANETS.flatMap((p) => (TUNING.levers.planets[p] ? [[TUNING.levers.planets[p].building, p]] : []))) as Record<BuildingKind, Planet>;

/** The planet whose lever `kind` is. */
export const planetOf = (kind: BuildingKind): Planet => PLANET_OF[kind];

/** `kind`'s row of the table of levers. */
export const leverOf = (kind: BuildingKind): Lever => TUNING.levers.planets[PLANET_OF[kind]]!;

/** The building that trains `caste`. */
export const trainerOf = (caste: TrainedCaste): BuildingKind => BUILDING_KINDS.find((k) => leverOf(k).caste === caste)!;

/** The planet's building, or null while its lever is not built. */
export const buildingOf = (planet: Planet): BuildingKind | null => TUNING.levers.planets[planet]?.building ?? null;

/** What the levels of `planet`'s Queen power held multiply its lever by (spec 09, What lasts): `queen.gives` a level, for good. */
export const queenGives = (queen: Queen, planet: Planet): number => TUNING.queen.gives ** queen[planet];

/** What the player's practice gives each building (spec 09, Buildings, Free levels): its planet's level, and whether the focus session running is on that planet's habit. */
export type Practice = Readonly<Record<BuildingKind, { readonly free: number; readonly own: boolean }>>;

/** What practice gives now. It holds through a play: `creditAndPlay` splits where a planet reaches a level. */
export function practiceOf(state: Pick<GameState, 'planetTime' | 'session' | 'habits'>): Practice {
  const running = state.session.mode === 'focus' ? (habitById(state, state.session.habit)?.planet ?? null) : null;
  return Object.fromEntries(BUILDING_KINDS.map((k) => [k, { free: levelOf(state, PLANET_OF[k]), own: running === PLANET_OF[k] }])) as Practice;
}

/** The ground the buildings stand on: whose each cell is, its level, and the demons woken. */
export interface Standing {
  readonly shell: Shell;
  readonly cells: Readonly<Record<string, Cell>>;
  readonly levels: CellLevels;
  readonly woken: Woken;
}

/**
 * A building as it works now. `level` is the levels raised and `free` those
 * its planet gives, none before the first is raised; `acts` is the level it
 * works at: both, the free ones × `levers.own` in a session of its planet's
 * habit, less what an awake Raum takes, never below 1. `stands` is whether it is raised on ground the
 * hive holds: one that doesn't trains nothing, and its bees do no work.
 * `room` is the most of its caste it trains and keeps, `every` the seconds it
 * takes to train one, and `each` what one bee of its caste does a second.
 */
export interface Working {
  readonly kind: BuildingKind;
  readonly level: number;
  readonly free: number;
  readonly own: boolean;
  readonly acts: number;
  readonly stands: boolean;
  readonly room: number;
  readonly every: number;
  readonly each: number;
}

/** Every building as it works now. */
export type Workings = Readonly<Record<BuildingKind, Working>>;

/** The room a building of `level` and `free` levels has for its caste: none before its first, and never the session's own half, since a bee trained for that would have no room after it. */
const roomAt = (level: number, free: number): number => (level < 1 ? 0 : Math.floor(TUNING.levers.room * TUNING.levers.roomGrowth ** (level + free - 1) + 1e-9));

/** Each of `buildings` as it works on `ground`, given the player's practice and the Queen powers held. */
export function workings(ground: Standing, buildings: Buildings, practice: Practice, queen: Queen): Workings {
  const thrown = thrownBy(ground.shell, ground.cells, buildings, ground.woken);
  const counted = countedOn(ground.shell, ground.cells, ground.levels);
  const { own: half, train, trainGrowth } = TUNING.levers;
  const of = (kind: BuildingKind): Working => {
    const { level, cell } = buildings[kind];
    const lever = leverOf(kind);
    const { own } = practice[kind];
    const free = level < 1 ? 0 : practice[kind].free;
    const acts = level < 1 ? 0 : Math.max(1, level + free * (own ? half : 1) - (cell !== null && thrown.has(cell) ? TUNING.demons.raum : 0));
    return {
      kind,
      level,
      free,
      own,
      acts,
      // Workers work without a Heart raised: it stands from the start.
      stands: cell !== null && ground.cells[cell]?.side === 'hive',
      room: kind === 'heart' ? Infinity : roomAt(level, free),
      every: train / trainGrowth ** (acts - 1),
      each: lever.each * queenGives(queen, PLANET_OF[kind]) * lever.work ** acts * (cell === null ? 1 : lever.under ** counted(cell)),
    };
  };
  return Object.fromEntries(BUILDING_KINDS.map((k) => [k, of(k)])) as Workings;
}

/** `state` as `workings` reads it. */
export type Worked = Pick<GameState, 'ladder' | 'map' | 'levels' | 'woken' | 'buildings' | 'planetTime' | 'session' | 'habits' | 'queen'>;

/** Each building as it works now. */
export const workingNow = (state: Worked): Workings => workings({ shell: shellOf(state), cells: state.map.cells, levels: state.levels, woken: state.woken }, state.buildings, practiceOf(state), state.queen);

/** The honey the level after `level` costs (spec 09, Starting numbers): `price × priceGrowth^level`, rounded, the same on every shell and never less for a free level. */
export const levelPrice = (level: number): Num => mul(TUNING.levers.price, pow(TUNING.levers.priceGrowth, level)).round();

/** The building standing on `cell`, or null. The Heart's own cell is not one: workers still work it. */
export const buildingOn = (buildings: Buildings, cell: string): BuildingKind | null => BUILDING_KINDS.find((k) => k !== 'heart' && buildings[k].cell === cell) ?? null;

/** Whether `kind` was raised and stands on a cell she took: stopped (spec 09, Lost ground). */
export const stopped = (state: Pick<GameState, 'buildings' | 'map'>, kind: BuildingKind): boolean => {
  const { cell } = state.buildings[kind];
  return cell !== null && state.map.cells[cell]?.side !== 'hive';
};

