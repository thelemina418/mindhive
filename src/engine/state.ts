/**
 * The game state: one serialisable object. Every change goes through
 * `apply(state, action)`, and time through `advance` and `advanceTo`
 * (engine.ts). Imports no engine logic but the map's layout, the shells and `TUNING`, so every module may import it.
 */
import { ZERO, type Num } from './num';
import type { Planet } from './planets';
import { layOut, type ShellMap } from './map';
import { shellById, type ShellId } from './shells';
import { TUNING } from './tuning';
import type { Breather, BreatherReport, HistoryEntry, SessionReport } from './history';
import { NO_GRIMOIRE, type Grimoire } from './grimoire';
import type { CarriedPlate } from './carried';

export type { Breather, BreatherEntry, BreatherReport, HistoryEntry, SessionEntry, SessionReport } from './history';
export { isBreather, isSession } from './history';

/** The phase of play: the hive plays in focus and breathers, and is frozen in tending. */
export type Mode = 'focus' | 'breather' | 'tending';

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
   * The planets that have held a habit since the last bivouac (ADR 0011): a
   * planet freed by archiving takes a new habit only at the bivouac.
   */
  readonly heldSinceBivouac: readonly Planet[];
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
  readonly openingSeen: boolean;
  /** The carried plate (spec 07, Disclosure): owed by a save that arrived already holding an option, seen once dismissed, never owed by a new game. */
  readonly carried: CarriedPlate;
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
  /** Each Queen power's level (spec 06, Queen powers): bought in the bivouac, kept forever. */
  readonly queen: Queen;
  /** The vows the attempt now is bound to (spec 06, Vows), from leaving the bivouac until the swarm. */
  readonly vows: readonly VowId[];
  /**
   * The bivouac (spec 06, The bivouac): the choice in progress between two
   * attempts, or null during an attempt. While it is open, `ladder.shell` is
   * the shell chosen and the map its layout as leaving will lay it out.
   */
  readonly bivouac: Bivouac | null;
  /** The map: the hive's ground and the shell's, each cell's side, hold and yield, and the seed its deposits were rolled from. */
  readonly map: ShellMap;
  /** The hive's life: its brood and the time played but not yet stepped. */
  readonly hive: HiveLife;
  /** The orders the player sets in tending (spec 04, Orders): they act from the next played second. */
  readonly orders: Orders;
  /**
   * The buildings standing (spec 04, Buildings): each cell key with its kind.
   * Kept beside the map, not on its cells, so the layout stays the deposit roll's.
   */
  readonly buildings: Buildings;
  /** The build plan (GLOSSARY.md, Build plan): the kinds the hive deploys, in order, and the next. */
  readonly buildPlan: BuildPlan;
  /**
   * The hive's strength (spec 05): the levels held of each kind and the
   * allowance points bought, all bought with honey in tending. Kept apart from
   * everything a swarm keeps, so the swarm clears it alone.
   */
  readonly strength: Strength;
}

/** The ladder as the state keeps it (spec 06): the shell attempted now, and one entry per defeat, kept forever. */
export interface Ladder {
  readonly shell: ShellId;
  /** In the order they happened. A shell's defeat count, and whether it is open, are read from these, with no flags. */
  readonly defeats: readonly Defeat[];
}

/** The bivouac's choice in progress: the shell chosen (always `ladder.shell`) and the vows taken for the next attempt. */
export interface Bivouac {
  readonly shell: ShellId;
  readonly vows: readonly VowId[];
}

/** Whether `state` is in the bivouac. */
export const inBivouac = (state: GameState): state is GameState & { readonly bivouac: Bivouac } => state.bivouac !== null;

/** A Queen power (GLOSSARY.md): Fecund, Viaticum, Quickening and Temenos. */
export type QueenPower = 'fecund' | 'viaticum' | 'quickening' | 'temenos';

/** The powers, in the order the bivouac's panel lists them. */
export const QUEEN_POWERS: readonly QueenPower[] = ['fecund', 'viaticum', 'quickening', 'temenos'];

/** Each Queen power's level, a whole number from 0. */
export type Queen = Readonly<Record<QueenPower, number>>;

/** A new game's Queen: no power held. */
export const NO_QUEEN: Queen = { fecund: 0, viaticum: 0, quickening: 0, temenos: 0 };

/** A vow (GLOSSARY.md): Adamant, Unwalled and Ascesis. */
export type VowId = 'adamant' | 'unwalled' | 'ascesis';

/** The vows, in the order the bivouac's panel lists them. */
export const VOWS: readonly VowId[] = ['adamant', 'unwalled', 'ascesis'];

/** One defeat: the shell whose heart was taken, the vows the attempt was bound to, and the credited seconds by then. */
export interface Defeat {
  readonly shell: ShellId;
  readonly vows: readonly VowId[];
  /** Credited seconds as handed to the `play` call the heart fell in: focus credits a call's seconds before playing them, so up to that call's length after the fall's step. */
  readonly credited: number;
}

/** A kind of strength (GLOSSARY.md, Strength). */
export type StrengthKind = 'brood' | 'stingers' | 'wax';

/** The kinds, in the order the strength panel lists them. */
export const STRENGTH_KINDS: readonly StrengthKind[] = ['brood', 'stingers', 'wax'];

/** The strength held: a whole level of each kind, and the allowance points bought, all from 0. */
export interface Strength {
  readonly levels: Readonly<Record<StrengthKind, number>>;
  readonly points: number;
}

/** A new attempt's strength: no levels, no points. */
export const NO_STRENGTH: Strength = { levels: { brood: 0, stingers: 0, wax: 0 }, points: 0 };

/** A building's kind (spec 04, Buildings). */
export type BuildingKind = 'comb' | 'fort' | 'spur' | 'nectary';

/** The kinds, in the order the plan panel and the report list them. */
export const BUILDING_KINDS: readonly BuildingKind[] = ['comb', 'fort', 'spur', 'nectary'];

/** The buildings standing: each cell key with its kind. */
export type Buildings = Readonly<Record<string, BuildingKind>>;

/** A count for each kind: deployments, or buildings lost. */
export type ByKind = Readonly<Record<BuildingKind, number>>;

/** None of any kind. */
export const NO_KINDS: ByKind = { comb: 0, fort: 0, spur: 0, nectary: 0 };

/**
 * The build plan (spec 04, Buildings): its kinds in order, at most
 * `TUNING.plan.length`, and the index of the next to deploy (0 for an empty
 * plan). It waits on that kind until it deploys, then moves on, cycling.
 */
export interface BuildPlan {
  readonly kinds: readonly BuildingKind[];
  readonly next: number;
}

/** A new game's plan: `comb · fort · comb`, at its first kind. */
export const DEFAULT_PLAN: BuildPlan = { kinds: ['comb', 'fort', 'comb'], next: 0 };

/** The push (GLOSSARY.md, Push): which front cells the soldiers strike first. */
export type Push = 'wide' | 'deposits' | 'heart';

/** The pushes, in the order the orders panel offers them. */
export const PUSHES: readonly Push[] = ['wide', 'deposits', 'heart'];

/**
 * The orders (spec 04, Orders): the caste mix, as the soldiers' and the
 * nurses' (spec 07) shares of the hatching in whole percent (0 to 100 in steps
 * of 5, at most 100 together), the push, and the rally marker: a cell's key or null.
 */
export interface Orders {
  readonly soldiers: number;
  readonly nurses: number;
  readonly push: Push;
  readonly rally: string | null;
}

/** One order as a readout: its name, its setting and its effect (null when it has none: `Rally · none`). */
export interface OrderReadout {
  readonly name: string;
  readonly value: string;
  readonly effect: string | null;
}

/** A new game's orders: the default caste mix (`TUNING.castes.soldiers`, no nurses), the push `wide` and no rally marker. */
export const DEFAULT_ORDERS: Orders = { soldiers: Math.round(TUNING.castes.soldiers * 100), nurses: 0, push: 'wide', rally: null };

/**
 * The hive's life (spec 02, The simulation): the brood, a fractional count of
 * bees, and `carry`, the milliseconds played but short of a whole one-second
 * step, kept so many small advances equal one large one. `played` counts the
 * whole steps played, and `gained` and `lost` the step at which ground last
 * changed hands each way (null if never), for the front's word. `cellsTaken`
 * and `cellsLost` count every cell that ever changed hands each way, and
 * `fellAt` is the step the shell fell at (null while it stands), for the return
 * report. `soldierBrood` is the soldiers' share of the brood, a fractional
 * count no greater than it: the hatching goes to the caste short of the
 * orders' share (spec 04, Orders); `nurseBrood` is the nurses' (spec 07).
 * `deployed` counts every building ever deployed, and `buildingsLost` every
 * one lost with its ground, by kind, for the return report.
 */
export interface HiveLife {
  readonly brood: number;
  readonly soldierBrood: number;
  readonly nurseBrood: number;
  readonly carry: number;
  readonly played: number;
  readonly gained: number | null;
  readonly lost: number | null;
  readonly cellsTaken: number;
  readonly cellsLost: number;
  readonly fellAt: number | null;
  readonly deployed: ByKind;
  readonly buildingsLost: ByKind;
}

/**
 * The hive as it stood when a focus session began or a breather was taken:
 * what the return report compares the hive's end with (`returnReport`).
 * Ground held, the cells ever taken and lost, the deposits held by yield,
 * honey, whole bees, cells to the shell's heart, the step played, the
 * buildings deployed and lost so far by kind, and royal jelly.
 */
export interface ReportStart {
  readonly ground: number;
  readonly cellsTaken: number;
  readonly cellsLost: number;
  readonly deposits: Readonly<Record<'4' | '8', number>>;
  readonly honey: Num;
  readonly bees: number;
  readonly toHeart: number;
  readonly played: number;
  readonly deployed: ByKind;
  readonly buildingsLost: ByKind;
  readonly jelly: Num;
}

/**
 * A real-world practice: a name, its attuned planet, and whether it is
 * archived. An archived habit leaves the plan sheet and the Almanac's rows but
 * keeps its history and planet time (ADR 0002), and can be restored.
 */
export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
  readonly archived: boolean;
}

/** A focus length: minutes, or untimed. */
export type Length = number | 'untimed';

/** The Plan (GLOSSARY.md): the habit and length the next focus session uses, kept between sessions. */
export interface Plan {
  /** A habit id, or null for none (or not yet chosen). */
  readonly habit: string | null;
  /** The length, or null while none has been chosen. */
  readonly length: Length | null;
}

/**
 * Away time: focus seconds held for the honesty report, and each planet's
 * share of them beside ☉ (whose share is all of them).
 */
export interface Away {
  readonly seconds: number;
  readonly planets: Readonly<Partial<Record<Planet, number>>>;
}

export const NONE_AWAY: Away = { seconds: 0, planets: {} };

/**
 * What the player is doing now, and since when (wall-clock ms). A focus
 * session records its habit and planned length in minutes (null for an
 * untimed session, and outside focus), its trusted seconds (already
 * credited), its provisional seconds (hidden, held for the honesty report),
 * an untimed session's current hidden stretch, and whether it is paused (a
 * paused session passes no time).
 */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
  readonly habit: string | null;
  readonly minutes: number | null;
  readonly trusted: number;
  readonly provisional: Away;
  /**
   * An untimed session's current hidden stretch, held until it is known
   * whether it lasts past `TUNING.awayStretch`: then all of it joins the
   * provisional time; shown or ended sooner, it is trusted.
   */
  readonly stretch: Away;
  readonly paused: boolean;
  /** The hive as it stood when the focus session began or the breather was taken; null in tending, and in a session from an older save. */
  readonly from: ReportStart | null;
}

export const session = (mode: Mode, since: number | null, habit: string | null = null, minutes: number | null = null, from: ReportStart | null = null): Session => ({
  mode,
  since,
  habit,
  minutes,
  trusted: 0,
  provisional: NONE_AWAY,
  stretch: NONE_AWAY,
  paused: false,
  from,
});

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
 * What an attempt begins with (spec 06, Swarm): `shell` laid out from `seed`,
 * no honey, no buildings, no strength, and a new hive of `brood` cast as
 * every hive's first brood is. The swarm clears exactly these, and a new game
 * starts with them; leaving the bivouac passes the Queen's brood.
 */
export const attempt = (seed: number, shell: ShellId, brood: number = TUNING.brood.start): Pick<GameState, 'honey' | 'map' | 'buildings' | 'strength' | 'hive'> => ({
  honey: ZERO,
  map: layOut(seed, shellById(shell)),
  buildings: {},
  strength: NO_STRENGTH,
  hive: { brood, soldierBrood: brood * TUNING.castes.soldiers, nurseBrood: 0, carry: 0, played: 0, gained: null, lost: null, cellsTaken: 0, cellsLost: 0, fellAt: null, deployed: NO_KINDS, buildingsLost: NO_KINDS },
});

/**
 * A new game: tending, no habits, nothing credited, the Opening unseen, and
 * Lilith (or `shell`, for a test or a crafted game) laid out from `seed`. The
 * host draws the seed for a new game; the default is for tests and shape checks.
 */
export const initialState = (seed = 0, shell: ShellId = 'lilith'): GameState => ({
  session: session('tending', null),
  credited: 0,
  planetTime: {},
  visible: true,
  honesty: null,
  clock: null,
  habits: [],
  habitCount: 0,
  heldSinceBivouac: [],
  plan: { habit: null, length: null },
  report: null,
  history: [],
  banked: null,
  breather: null,
  intentions: {},
  overrun: true,
  mute: false,
  openingSeen: false,
  carried: 'never',
  grimoire: NO_GRIMOIRE,
  deeds: null,
  ladder: { shell, defeats: [] },
  jelly: ZERO,
  queen: NO_QUEEN,
  vows: [],
  bivouac: null,
  orders: DEFAULT_ORDERS,
  buildPlan: DEFAULT_PLAN,
  ...attempt(seed, shell),
});
