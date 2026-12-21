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
import { DEFAULT_ORDERS, NO_KINDS, NO_STRENGTH, type BuildingKind, type BuildingLevels, type Buildings, type CellLevels, type PropolisHeld, type Combs, type CellWalls, type Talisman, type HerHusks, type HiveLife, type Orders, type Strength, type TemenosMark } from './hive-state';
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
  /** The carried plate (spec 07, Disclosure): owed by a save that arrived already holding an option, seen once dismissed, never owed by a new game. */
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
  /** The planets whose blessings Somnium's picks strengthen in a breather (spec 06, The spheres' virtues), in the order picked: chosen in the planet row in any tending, kept until changed, the first its rank allows acting. */
  readonly somnium: readonly Planet[];
  /** The kit (spec 06, Between shells: The kit): the kinds the next attempt brings, in order, kept until changed. */
  readonly kit: readonly BuildingKind[];
  /** The map: the hive's ground and the shell's, each cell's side, hold and yield, and the seed its deposits were rolled from. */
  readonly map: ShellMap;
  /** The hive's life: its brood and the time played but not yet stepped. */
  readonly hive: HiveLife;
  /** Each cell's level and the work toward its next (spec 02, The tended hive, Levels and warmth): kept beside the map, so the layout stays the deposit roll's. */
  readonly levels: CellLevels;
  /** Each held cell's wax walls (spec 02, The tended hive, Push back): kept beside the map, by key. */
  readonly walls: CellWalls;
  /** Her husks: the seconds to the next and those in flight (spec 02, The tended hive, Push back). */
  readonly husks: HerHusks;
  /** The orders the player sets in tending (spec 04, Orders): they act from the next played second. */
  readonly orders: Orders;
  /**
   * The buildings standing (spec 04, Buildings): each cell key with its kind.
   * Kept beside the map, not on its cells, so the layout stays the deposit roll's.
   */
  readonly buildings: Buildings;
  /**
   * The sites (GLOSSARY.md, Site): each cell key with the kind placed there
   * that does not stand yet, raised by the hive once its ground is held and
   * it can pay (spec 04, Placement and sites). Never on a building's cell.
   */
  readonly sites: Buildings;
  /** Each building's or site's level and the work toward its next, by cell (spec 04, The tended hive, Levels): kept beside `buildings` and `sites`, so it moves with them. */
  readonly buildingLevels: BuildingLevels;
  /** The propolis each building or site was placed for, by cell (spec 04, Late buildings: a further copy of a kind costs more, and keeps what it was placed for): one not listed holds its kind's. Kept beside `buildings` and `sites`, so it moves with them. */
  readonly propolisHeld: PropolisHeld;
  /** Each held deposit's comb level (spec 04, Combs and propolis): kept beside the map, so a cell she takes back keeps it; the swarm clears it. */
  readonly combs: Combs;
  /** The talismans placed (spec 07, Talismans): each on a held cell, moved in tending, back to its planet when a husk takes its cell and at the swarm. */
  readonly talismans: readonly Talisman[];
  /** The cells Regnum began the attempt holding (spec 06, Virtues): ground the hive began on, so her alarm counts from them. None until Lilith has fallen. Stored, not derived: Regnum's rank can rise mid-attempt, and the attempt keeps the cells it began on. */
  readonly regnum: readonly string[];
  /** The demons the attempt has woken (spec 02, Demons): each Halphas, Valefor or Raum the hive's front has come within `demons.wakes` of, by key. Stored, not derived: once woken a demon stays awake for the attempt though the front fall back. */
  readonly woken: readonly string[];
  /** The attempt's Temenos mark: held or not; it pays for nothing now a building costs no honey. */
  readonly temenos: TemenosMark;
  /**
   * The hive's strength (spec 05): the levels held of each kind and the
   * propolis bought, all bought with honey in tending. Kept apart from
   * everything a swarm keeps, so the swarm clears it alone.
   */
  readonly strength: Strength;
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

/** The fields an attempt holds, which the swarm clears and a new attempt begins with. */
export type AttemptField = 'honey' | 'map' | 'buildings' | 'sites' | 'buildingLevels' | 'propolisHeld' | 'combs' | 'talismans' | 'regnum' | 'woken' | 'levels' | 'walls' | 'husks' | 'temenos' | 'strength' | 'hive';

/**
 * What an attempt begins with (spec 06, Swarm): `shell` laid out from `seed`,
 * `honey.start` honey, its ground's starting walls and her first husk due, no buildings, sites, building or cell levels, combs or talismans, no champions, no Temenos mark
 * (the arrival sets it), no strength, and a new hive of `brood` cast
 * as every hive's first brood is: `brood.builders` of every `brood.start`
 * builders, rounded, no nurses, and the rest workers and soldiers by the
 * share, and no reliquary taken. The swarm clears exactly these, and a new
 * game starts with them; the swarm's arrival passes the Queen's brood and
 * honey (`begin`).
 */
export const attempt = (seed: number, id: ShellId, brood: number = TUNING.brood.start): Pick<GameState, AttemptField> => {
  const shell = shellById(id);
  const map = layOut(seed, shell);
  return {
  honey: D(TUNING.honey.start),
  map,
  walls: startingWalls(shell, map),
  husks: startingHusks(shell),
  buildings: {},
  sites: {},
  buildingLevels: {},
  propolisHeld: {},
  combs: {},
  talismans: [],
  regnum: [],
  woken: [],
  levels: {},
  temenos: 'none',
  strength: NO_STRENGTH,
  hive: { brood, builders: Math.round((brood * TUNING.brood.builders) / TUNING.brood.start), nurses: 0, champions: 0, raising: false, carry: 0, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null, changes: [], deployed: NO_KINDS, buildingsLost: NO_KINDS, tally: NO_TALLY, reliquaries: [], sworn: 0 },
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
  somnium: [],
  kit: [],
  orders: DEFAULT_ORDERS,
  ...attempt(seed, shell),
});
