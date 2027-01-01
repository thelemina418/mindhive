/**
 * The game state: one serialisable object. Every change goes through
 * `apply(state, action)`, and time through `advance` and `advanceTo`
 * (engine.ts). Imports no engine logic but the map's layout, the shells and `TUNING`, so every module may import it. Its parts
 * live by concept in `ladder-state.ts`, `hive-state.ts` and `session-state.ts`, re-exported here.
 */
import { D, ZERO, type Num, type Numbers } from './num';
import type { Planet } from './planets';
import type { StoryId } from './story';
import { layOut, type ShellMap } from './map';
import { shellById, underVow, type Shell, type ShellId } from './shells';
import { TUNING } from './tuning';
import { NO_QUEEN, type Ladder, type Queen, type Mark } from './ladder-state';
import { NO_PROFILE, type Profile } from './profile';
import { DEFAULT_ORDERS, NO_CASTES, type Buildings, type CellLevels, type Combs, type CellWax, type Groundworks, type ShellHusks, type HiveLife, type Orders } from './hive-state';
import { session, type Away, type Habit, type Plan, type Session } from './session-state';
import type { AbilityId } from './ability-state';
import { NO_RESEARCH, type Research } from './research-state';
import { NO_HEROES, type Heroes, type HiveHero } from './hero-state';
import type { Breather, BreatherReport, HistoryEntry, SessionReport } from './history';
import { NO_GRIMOIRE, type Grimoire } from './grimoire';
import { NO_TALLY } from './tally';
import type { CarriedPlate } from './carried';

export type { Breather, BreatherEntry, BreatherReport, HistoryEntry, SessionEntry, SessionReport } from './history';
export { isBreather, isSession } from './history';
export * from './ladder-state';
export * from './hive-state';
export * from './session-state';
export * from './hero-state';
export * from './ability-state';
export * from './research-state';

/** The sheets the game can be drawn on (ADR 0024): `system` follows the system's setting. */
export const SHEETS = ['light', 'dark', 'system'] as const;
export type Sheet = (typeof SHEETS)[number];
export const isSheet = (value: unknown): value is Sheet => (SHEETS as readonly unknown[]).includes(value);

export interface GameState {
  /** The one in-run currency (GLOSSARY.md, Honey). Nothing makes it until the shell (spec 02). */
  readonly honey: Num;
  /** The pollen the hive has (spec 09, Pollen and abilities), which the swarm clears. */
  readonly pollen: Num;
  readonly session: Session;
  /** All credited focus time, in seconds. */
  readonly credited: number;
  /** Credited seconds per planet: ☉ from all focus, every other planet from the sessions given to it. */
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
  readonly plan: Plan;
  /** The end of the last session or breather, until it is dismissed. */
  readonly report: SessionReport | BreatherReport | null;
  readonly history: readonly HistoryEntry[];
  /** The banked breather's length in seconds, or null with none banked. */
  readonly banked: number | null;
  /** The breather running, or null. */
  readonly breather: Breather | null;
  /** Daily intentions in minutes, per planet. */
  readonly intentions: Readonly<Partial<Record<Planet, number>>>;
  /** The player's own words for what a planet means (GLOSSARY.md, Own line), each planet that has them. */
  readonly ownLines: Readonly<Partial<Record<Planet, string>>>;
  /** Overrun (GLOSSARY.md): a planned session runs on past its length. */
  readonly overrun: boolean;
  /** Whether the end of a session or breather sounds no chime. */
  readonly mute: boolean;
  /** Whether the hive screen's single keys act (#524): the arrows always do. */
  readonly keys: boolean;
  /** The sheet the game is drawn on (ADR 0024): the light one (a new game's, #543), the dark one, or the system's setting. */
  readonly sheet: Sheet;
  /** How amounts from a million up are written (#613): in letters (the default) or scientific. Display alone. */
  readonly numbers: Numbers;
  /** The player's name and their snake, as their card shows them (#690). */
  readonly profile: Profile;
  readonly openingSeen: boolean;
  /** What of the story has been told (`story.ts`), each once. */
  readonly told: readonly StoryId[];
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
  /** Each Queen power's level (spec 09, What lasts): bought in any tending, kept forever. */
  readonly queen: Queen;
  /** The Heroes won, their trees and the one planned for the next hive (spec 09, Heroes): kept forever. */
  readonly heroes: Heroes;
  /** The level of the vow the attempt now is bound to (`vows.ts`), 0 with none, from the swarm that began it until the next. */
  readonly vow: number;
  /** Whether the next attempt is to be under the vow, set under Plan until set aside: bound at the swarm to a shell banished before, at its next level (`vowNext`). */
  readonly nextVow: boolean;
  /** The shell the next swarm goes to (spec 06, Between shells: Marking). */
  readonly mark: Mark;
  /** The slot for a second hive (spec 09, The second hive): null until it is bought. */
  readonly second: SecondSlot | null;
  /** The map: the hive's ground and the shell's, each cell's side, hold and yield, and the seed its deposits were rolled from. */
  readonly map: ShellMap;
  /** The hive's life: its brood and the time played but not yet stepped. */
  readonly hive: HiveLife;
  /** Each cell's level and the work toward its next (spec 09, Cells): kept beside the map, so the layout stays the deposit roll's. */
  readonly levels: CellLevels;
  /** The hive's Works (spec 09, Works): kept beside the map, by key; one goes with its cell. */
  readonly groundworks: Groundworks;
  /** The Hero leading the hive (spec 09, Heroes), or null for none. */
  readonly hero: HiveHero | null;
  /** The abilities the hive has taken, first first (spec 09, Pollen and abilities): kept to its swarm. */
  readonly abilities: readonly AbilityId[];
  /** What the hive's scouts study with its pollen (spec 09, Research; #716): kept to its swarm. */
  readonly research: Research;
  /** The wax on each held cell (spec 09, Push back): kept beside the map, by key. */
  readonly wax: CellWax;
  /** The shell's husks: the seconds to its next surge and those in flight (spec 09, Push back). */
  readonly husks: ShellHusks;
  /** The orders the player sets in tending (spec 04, Orders): they act from the next played second. */
  readonly orders: Orders;
  /** The hive's buildings (spec 09, Buildings): each kind's level. */
  readonly buildings: Buildings;
  /** Each held deposit's comb level (spec 04, Combs): kept beside the map, so a cell the shell takes back keeps it; the swarm clears it. */
  readonly combs: Combs;
  /** The cells Regnum began the attempt holding (spec 06, Virtues): ground the hive began on, so the shell's unrest counts from them. None until Lilith has fallen. Stored, not derived: Regnum's rank can rise mid-attempt, and the attempt keeps the cells it began on. */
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

/** The shell's husks at an attempt's start: the first surge due after its `every` seconds, none in flight. */
export const startingHusks = (shell: Shell): ShellHusks => ({ next: shell.surges?.every ?? 0, flying: [], demons: {} });

/** A new attempt's buildings: none raised yet. */
export const NO_BUILDINGS: Buildings = { heart: { level: 0 }, nursery: { level: 0 }, lodge: { level: 0 }, armoury: { level: 0 }, chandlery: { level: 0 }, shrine: { level: 0 }, 'dance floor': { level: 0 } };

/** The fields an attempt holds, which the swarm clears and a new attempt begins with. */
export type AttemptField = 'honey' | 'pollen' | 'map' | 'buildings' | 'combs' | 'regnum' | 'woken' | 'levels' | 'groundworks' | 'hero' | 'abilities' | 'research' | 'wax' | 'husks' | 'hive';

/** A hive at rest (spec 09, The second hive): all that is its own, just as it was left, the shell it attempts and its plan for the hive after it among them. */
export interface RestingHive extends Pick<GameState, AttemptField | 'orders' | 'vow' | 'nextVow' | 'mark'> {
  readonly shell: ShellId;
  readonly next: Heroes['next'];
}

/** When the hive at rest takes over in a session: at the `fall` of the shell's heart, or once its `last` cell is taken. */
export type SwapsAt = 'fall' | 'last';

/** The second slot, bought: the hive at rest, null while there is none, and when the two change about by themselves. Each hive keeps its slot, the first or the second, whichever plays: `slot` is the one the hive that plays is in (#611). */
export interface SecondSlot {
  readonly hive: RestingHive | null;
  readonly swapsAt: SwapsAt;
  readonly slot: 0 | 1;
}

/** The honey an attempt on `id` starts with: the shell's own where play has set it (ADR 0019), else `honey.start`. */
export const attemptHoney = (id: ShellId): number => TUNING.played[id]?.start?.honey ?? TUNING.honey.start;

/** The bees an attempt on `id` starts with: the shell's own where play has set it, else `brood.start`. */
export const attemptBees = (id: ShellId): number => TUNING.played[id]?.start?.bees ?? TUNING.brood.start;

/**
 * What an attempt begins with (spec 06, Swarm): `shell` laid out from `seed`,
 * the shell's starting honey (`attemptHoney`), no wax (its husks never strike the ground it begins on) and its first surge due, no
 * building raised (the Heart stands at level 0), no cell levels, Works or combs, no Hero, no ability, a
 * new hive of the shell's bees, all of them workers, and no reliquary taken. The
 * swarm clears exactly these, and a new
 * game starts with them. The shell is as a vow at `vow` leaves it (`underVow`).
 */
export const attempt = (seed: number, id: ShellId, vow = 0): Pick<GameState, AttemptField> => {
  const shell = underVow(shellById(id), vow);
  const map = layOut(seed, shell);
  return {
  honey: D(attemptHoney(id)),
  pollen: ZERO,
  map,
  wax: {},
  husks: startingHusks(shell),
  buildings: NO_BUILDINGS,
  combs: {},
  regnum: [],
  woken: [],
  levels: {},
  groundworks: {},
  hero: null,
  abilities: [],
  research: NO_RESEARCH,
  hive: { brood: attemptBees(id), trained: NO_CASTES, training: NO_CASTES, carry: 0, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null, returning: {}, changes: [], tally: NO_TALLY, reliquaries: [] },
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
  plan: { planet: null, habit: null, length: null },
  report: null,
  history: [],
  banked: null,
  breather: null,
  intentions: {},
  ownLines: {},
  overrun: true,
  mute: false,
  keys: true,
  sheet: 'light',
  numbers: 'letters',
  profile: NO_PROFILE,
  openingSeen: false,
  told: [],
  carried: 'never',
  carriedDeeds: 'never',
  beganAgain: 'never',
  grimoire: NO_GRIMOIRE,
  deeds: null,
  ladder: { shell, defeats: [], completions: [], reliquaries: {} },
  jelly: ZERO,
  queen: NO_QUEEN,
  heroes: NO_HEROES,
  vow: 0,
  nextVow: false,
  mark: 'highest',
  second: null,
  orders: DEFAULT_ORDERS,
  ...attempt(seed, shell),
});
