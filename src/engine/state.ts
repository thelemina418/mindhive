/**
 * The game state: one serialisable object. Every change goes through
 * `apply(state, action)`, and time through `advance` and `advanceTo`
 * (engine.ts). Imports no engine logic but the map's layout, the shells and `TUNING`, so every module may import it. Its parts
 * live by concept in `ladder-state.ts`, `hive-state.ts` and `session-state.ts`, re-exported here.
 */
import { D, ZERO, type Num } from './num';
import type { Planet } from './planets';
import { depthOf, HEART, layOut, type ShellMap } from './map';
import { shellById, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import { NO_QUEEN, NO_VOWS, type Ladder, type Queen, type Scout, type Vows } from './ladder-state';
import { DEFAULT_ORDERS, NO_CASTES, NO_KINDS, type Buildings, type CellLevels, type Combs, type CellWalls, type HerHusks, type HiveLife, type Orders } from './hive-state';
import { session, type Away, type Habit, type Plan, type Session } from './session-state';
import type { Breather, BreatherReport, HistoryEntry, SessionReport } from './history';
import { NO_GRIMOIRE, type Grimoire } from './grimoire';
import { NO_TALLY } from './tally';
import type { CarriedPlate } from './carried';

export type { Breather, BreatherEntry, BreatherReport, HistoryEntry, SessionEntry, SessionReport } from './history';
export { isBreather, isSession } from './history';
export * from './ladder-state';
export * from './hive-state';
export * from './session-state';

/** The sheets the game can be drawn on (ADR 0024): `system` follows the system's setting. */
export const SHEETS = ['system', 'light', 'dark'] as const;
export type Sheet = (typeof SHEETS)[number];
export const isSheet = (value: unknown): value is Sheet => (SHEETS as readonly unknown[]).includes(value);

export interface GameState {
  /** The one in-run currency (GLOSSARY.md, Honey). Nothing makes it until the shell (spec 02). */
  readonly honey: Num;
  readonly session: Session;
  /** All credited focus time, in seconds. */
  readonly credited: number;
  /** Credited seconds per planet: ☉ from all focus, every other planet from its habit's sessions. */
  readonly planetTime: Readonly<Partial<Record<Planet, number>>>;
  /** Whether the game's tab is visible: hidden focus time may be held. */
  readonly visible: boolean;
  /** Away time held for the honesty report, or null when none is owed. */
  readonly honesty: Away | null;
  /** The wall-clock ms the state was last brought up to, or null before the first. */
  readonly clock: number | null;
  readonly habits: readonly Habit[];
  /** How many habits have ever been made: the next one's id. */
  readonly habitCount: number;
  /**
   * The planets that have held a habit since the last swarm (ADR 0011, 0028):
   * a planet freed by archiving takes a new habit only at the swarm.
   */
  readonly heldSinceSwarm: readonly Planet[];
  /** The habits re-attuned on the Tree, each to its planet, waiting for the swarm to move them (ADR 0028). */
  readonly attuning: Readonly<Record<string, Planet>>;
  readonly plan: Plan;
  /** The end of the last session or breather, until it is dismissed. */
  readonly report: SessionReport | BreatherReport | null;
  readonly history: readonly HistoryEntry[];
  /** The banked breather's length in seconds, or null with none banked. */
  readonly banked: number | null;
  /** The breather running, or null. */
  readonly breather: Breather | null;
  /** Daily intentions in minutes, per habit id. */
  readonly intentions: Readonly<Record<string, number>>;
  /** Overrun (GLOSSARY.md): a planned session runs on past its length. */
  readonly overrun: boolean;
  /** Whether the end of a session or breather sounds no chime. */
  readonly mute: boolean;
  /** The sheet the game is drawn on (ADR 0024): the light one, the dark one, or the system's setting (the default). */
  readonly sheet: Sheet;
  readonly openingSeen: boolean;
  /** The carried plate (spec 07, Disclosure): owed by a save that arrived with a planet at a level, seen once dismissed, never owed by a new game. */
  readonly carried: CarriedPlate;
  /** The carried plate's achievements (spec 08): owed by a save whose built `deeds` award any, seen once dismissed, never owed otherwise. */
  readonly carriedDeeds: CarriedPlate;
  /** The plate of an attempt begun again (#350): owed by a save whose attempt was in progress when the tended hive arrived, seen once dismissed, never owed otherwise. */
  readonly beganAgain: CarriedPlate;
  /** The Grimoire's entries read and its flagged concepts appeared (spec 03, Grimoire). */
  readonly grimoire: Grimoire;
  /**
   * What a save of the game as built had done, kept for chunk 08 to turn into
   * achievements (ADR 0017). Null for a game begun in the rewrite.
   */
  readonly deeds: Deeds | null;
  /** The ladder (spec 06): the shell attempted now, whose table entry the map was laid out from, and every defeat. */
  readonly ladder: Ladder;
  /** Royal jelly (GLOSSARY.md): paid by a shell's bounty, kept by the swarm. */
  readonly jelly: Num;
  /** Each Queen power's level (spec 06, Queen powers): bought in any tending, kept forever. */
  readonly queen: Queen;
  /** The vows the attempt now is bound to, at their levels (spec 06, Vows in levels), from the swarm that began it until the next. */
  readonly vows: Vows;
  /** The vows taken on the Tree for the next attempt, at their levels (spec 06, Between shells): bound at the swarm, and kept for the attempts after until set aside. */
  readonly nextVows: Vows;
  /** The shell the next swarm goes to (spec 06, Between shells: Scouting). */
  readonly scout: Scout;
  /** The map: the hive's ground and the shell's, each cell's side, hold and yield, and the seed its deposits were rolled from. */
  readonly map: ShellMap;
  /** The hive's life: its brood and the time played but not yet stepped. */
  readonly hive: HiveLife;
  /** Each cell's level and the work toward its next (spec 09, Cells): kept beside the map, so the layout stays the deposit roll's. */
  readonly levels: CellLevels;
  /** Each held cell's wax walls (spec 02, The tended hive, Push back): kept beside the map, by key. */
  readonly walls: CellWalls;
  /** Her husks: the seconds to the next and those in flight (spec 02, The tended hive, Push back). */
  readonly husks: HerHusks;
  /** The orders the player sets in tending (spec 04, Orders): they act from the next played second. */
  readonly orders: Orders;
  /** The hive's buildings (spec 09, Buildings): each kind's level and cell. Kept beside the map, not on its cells, so the layout stays the deposit roll's. */
  readonly buildings: Buildings;
  /** Each held deposit's comb level (spec 04, Combs): kept beside the map, so a cell she takes back keeps it; the swarm clears it. */
  readonly combs: Combs;
  /** The cells Regnum began the attempt holding (spec 06, Virtues): ground the hive began on, so her alarm counts from them. None until Lilith has fallen. Stored, not derived: Regnum's rank can rise mid-attempt, and the attempt keeps the cells it began on. */
  readonly regnum: readonly string[];
  /** The demons the attempt has woken (spec 02, Demons): each Halphas, Valefor or Raum the hive's front has come within `demons.wakes` of, by key. Stored, not derived: once woken a demon stays awake for the attempt though the front fall back. */
  readonly woken: readonly string[];
}

/**
 * The deeds of a save of the game as built (ADR 0017): its swarms, whether it
 * crossed the Abyss, `stonesMade`, the planets it unsealed, the vows it
 * fulfilled and the shells fallen in its last hive.
 */
export interface Deeds {
  readonly swarms: number;
  readonly abyssCrossed: boolean;
  readonly stonesMade: number;
  readonly unsealed: readonly Planet[];
  readonly vowsFulfilled: readonly string[];
  readonly shellsFallen: readonly string[];
}

/**
 * The walls a new attempt's ground starts with (spec 02, The tended hive,
 * Push back, Made exact #344): on a shell that sends husks, every cell
 * beside the Heart holds `wax.walls` full walls with their scaffolds; the
 * Heart, never struck, holds none. A shell that sends none gives none.
 */
export function startingWalls(shell: Shell, map: ShellMap): CellWalls {
  if (shell.husks === null) return {};
  const full = { wax: TUNING.wax.walls * TUNING.wax.wall, scaffolds: TUNING.wax.walls };
  return Object.fromEntries(Object.keys(map.cells).filter((k) => k !== HEART && map.cells[k]!.side === 'hive' && depthOf(shell, k) <= 1).map((k) => [k, full]));
}

/** Her husks at an attempt's start: the first due after her `every` seconds, none in flight. */
export const startingHusks = (shell: Shell): HerHusks => ({ next: shell.husks?.every ?? 0, flying: [], demons: {} });

/** A new attempt's buildings: the Heart stands from the start, at no level, and none of the others has been raised. */
export const NO_BUILDINGS: Buildings = { heart: { level: 0, cell: HEART }, nursery: { level: 0, cell: null }, lodge: { level: 0, cell: null }, armoury: { level: 0, cell: null } };

/** The fields an attempt holds, which the swarm clears and a new attempt begins with. */
export type AttemptField = 'honey' | 'map' | 'buildings' | 'combs' | 'regnum' | 'woken' | 'levels' | 'walls' | 'husks' | 'hive';

/** The honey an attempt on `id` starts with, before Viaticum's: her own where play has set it (ADR 0019), else `honey.start`. */
export const attemptHoney = (id: ShellId): number => TUNING.played[id]?.start?.honey ?? TUNING.honey.start;

/** The bees an attempt on `id` starts with, before Fecund's and Ascesis's: her own where play has set it, else `brood.start`. */
export const attemptBees = (id: ShellId): number => TUNING.played[id]?.start?.bees ?? TUNING.brood.start;

/**
 * What an attempt begins with (spec 06, Swarm): `shell` laid out from `seed`,
 * her starting honey (`attemptHoney`), its ground's starting walls and her first husk due, no
 * building raised (the Heart stands at level 0), no cell levels or combs, a
 * new hive of `brood` bees, all of them workers, and no reliquary taken. The
 * swarm clears exactly these, and a new
 * game starts with them; the swarm's arrival passes the Queen's brood and
 * honey (`begin`).
 */
export const attempt = (seed: number, id: ShellId, brood: number = attemptBees(id)): Pick<GameState, AttemptField> => {
  const shell = shellById(id);
  const map = layOut(seed, shell);
  return {
  honey: D(attemptHoney(id)),
  map,
  walls: startingWalls(shell, map),
  husks: startingHusks(shell),
  buildings: NO_BUILDINGS,
  combs: {},
  regnum: [],
  woken: [],
  levels: {},
  hive: { brood, trained: NO_CASTES, training: NO_CASTES, carry: 0, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null, changes: [], buildingsLost: NO_KINDS, tally: NO_TALLY, reliquaries: [] },
  };
};

/**
 * A new game: tending, no habits, nothing credited, the Opening unseen, and
 * Propylaia, the threshold (or `shell`, for a test or a crafted game), laid out from `seed`. The
 * host draws the seed for a new game; the default is for tests and shape checks.
 */
export const initialState = (seed = 0, shell: ShellId = 'propylaia'): GameState => ({
  session: session('tending', null),
  credited: 0,
  planetTime: {},
  visible: true,
  honesty: null,
  clock: null,
  habits: [],
  habitCount: 0,
  heldSinceSwarm: [],
  attuning: {},
  plan: { habit: null, length: null },
  report: null,
  history: [],
  banked: null,
  breather: null,
  intentions: {},
  overrun: true,
  mute: false,
  sheet: 'system',
  openingSeen: false,
  carried: 'never',
  carriedDeeds: 'never',
  beganAgain: 'never',
  grimoire: NO_GRIMOIRE,
  deeds: null,
  ladder: { shell, defeats: [], completions: [], reliquaries: {} },
  jelly: ZERO,
  queen: NO_QUEEN,
  vows: NO_VOWS,
  nextVows: NO_VOWS,
  scout: 'highest',
  orders: DEFAULT_ORDERS,
  ...attempt(seed, shell),
});
