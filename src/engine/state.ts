/**
 * The game's state and actions, as types, with the small constructors and
 * lookups every engine module shares. Imports no other engine logic, so the
 * engine's modules can depend on it without depending on each other.
 */
import { add, ZERO, type Num } from './num';
import type { CellKey, Hex, Hive, Planet, SigilKind, Variety } from './hive';
import type { Concept, Grimoire } from './grimoire';
import type { Breather, HistoryEntry, SessionReport, BreatherReport } from './history';

export { isBreather, isSession } from './history';
export type { Breather, BreatherEntry, BreatherReport, HistoryEntry, SessionConquest, SessionEntry, SessionReport, SwarmEntry } from './history';

/**
 * The three things the player can be doing (philosophy.md). Focus and breather
 * produce; tending is frozen. Saves before version 20 call the focus session
 * `flow`: the save keeps every field name, and only this mode's value was
 * migrated (spec 10).
 */
export type Mode = 'focus' | 'breather' | 'tending';

/**
 * The whole game, as plain data. Every economy value is a `Num`; timestamps are
 * wall-clock milliseconds handed in by the host (the engine reads no clock).
 */
export interface GameState {
  /** The seed the current hive was laid out from (`generateHive`). */
  readonly seed: number;
  /** How many swarms have refounded the hive; 0 until spec 06. */
  readonly swarms: number;
  readonly honey: Num;
  /**
   * Honey made since the hive was founded, in focus and breathers (confirmed
   * hidden focus included), whatever has been spent: what royal jelly scales by.
   * Reset by a swarm.
   */
  readonly hiveHoney: Num;
  /** The swarm currency, paid by each swarm and kept across all of them. */
  readonly royalJelly: Num;
  /** Qi fixed by ☽ glyphs during focus, held for the next breather. */
  readonly tide: Num;
  /**
   * The hive's cells, their contents, the arc's max radius and the base
   * allowance (before planet levels, which `allowance` adds).
   */
  readonly hive: Hive;
  /**
   * Qi each qliphah has absorbed towards its resistance, keyed by cell. Kept
   * when the target changes, so a qliphah targeted again resumes; dropped on
   * conquest.
   */
  readonly absorbed: Readonly<Record<CellKey, Num>>;
  /**
   * The planets whose sanctums have been conquered, in the order unsealed.
   * Permanent: never reset, across swarms included.
   */
  readonly unsealed: readonly Planet[];
  readonly session: Session;
  /**
   * Credited time in seconds: trusted time plus provisional time the player
   * confirmed as Working. Real-life progress keys off this one number
   * (ADR-0002), so it only ever rises.
   */
  readonly credited: number;
  /**
   * Credited focus seconds per planet, from sessions whose Hour it is (ADR
   * 0012), and ☉'s from all of them: what planet levels key off. Real-life
   * progress (ADR-0002): only ever rises.
   */
  readonly planetTime: Readonly<Partial<Record<Planet, number>>>;
  /**
   * Dignity (spec 14): credited focus seconds per planet, from its habit,
   * since this hive was founded. Never ☉. Cleared by a swarm.
   */
  readonly dignity: Readonly<Partial<Record<Planet, number>>>;
  /** Whether the host last reported the tab as visible. */
  readonly visible: boolean;
  /** The honesty report owed for ended focus sessions, or null once answered. */
  readonly honesty: Away | null;
  /**
   * Wall-clock ms of the last clock event the state was brought up to with
   * `advanceTo`, or null before the first. Saved with the game, so a tab
   * reopened later reconciles the gap since then by the same trust rules.
   */
  readonly clock: number | null;
  /**
   * The player's habits, in the order made. Real-life progress: never reset
   * (ADR-0002).
   */
  readonly habits: readonly Habit[];
  /** How many habits have ever been made; the next habit's id is `h` + (this + 1). */
  readonly habitCount: number;
  /**
   * The plan: the habit, Hour and length the next focus session will use,
   * set by every begin and kept between sessions. With the habit and length
   * set, Begin focus starts at once.
   */
  readonly plan: Plan;
  /**
   * The result of the last focus session or breather, shown in tending until
   * `dismiss` or the next `beginFocus` or `takeBreather`; null when there is
   * none to show. While an honesty report is owed it holds only the trusted
   * part, and is settled when the report is answered.
   */
  readonly report: SessionReport | BreatherReport | null;
  /** Every ended focus session and breather, and every swarm, oldest first. Append-only real-life record (ADR-0002). */
  readonly history: readonly HistoryEntry[];
  /** The length in seconds of the banked breather, or null when none is banked. At most one is held. */
  readonly banked: number | null;
  /** The breather running now, or null outside one. */
  readonly breather: Breather | null;
  /**
   * The player's optional daily target per habit, in minutes, keyed by habit
   * id. Planning only (the Almanac): it changes nothing in the hive.
   */
  readonly intentions: Readonly<Record<string, number>>;
  /** The Grimoire's appeared and opened concepts. Appeared only ever grows. */
  readonly grimoire: Grimoire;
  /**
   * Each sign's level, 0 when absent. Bought with honey in tending; a hive-era
   * purchase like honey, so not real-life progress (ADR-0002).
   */
  readonly zodiac: SignLevels;
  /**
   * Each Queen row item's level, 0 when absent. Bought with royal jelly in
   * the bivouac only, and kept across every swarm.
   */
  readonly queen: QueenLevels;
  /**
   * The zodiac auto-buy toggle (spec 07): a permanent setting, on by default
   * and kept across swarms. Buys only in an arc whose rules have `autoBuy`.
   */
  readonly autoBuy: boolean;
  /**
   * Each decan's level, 0 when absent. Bought with honey in tending, like
   * sign levels, and cleared by a swarm.
   */
  readonly decans: DecanLevels;
  /**
   * The decans revealed, in the order revealed: all 36 at once when ♄ is
   * unsealed, those not yet revealed appended in zodiac order. A permanent record, kept by every swarm.
   */
  readonly revealedDecans: readonly Decan[];
  /**
   * Whether the Abyss is crossed: the Supernals sanctum conquered (spec 07).
   * A permanent fact, kept by every swarm; spec 08 opens its far side from it.
   */
  readonly abyssCrossed: boolean;
  /**
   * The Spirit gathered towards the current Philosopher's Stone (spec 08,
   * #52), filled in Rubedo by Spirit at the Heart. Kept by every swarm.
   */
  readonly stone: Num;
  /** How many Stones have been made. Kept by every swarm. */
  readonly stonesMade: number;
  /**
   * Whether the finale (#53), shown the first time a Stone is made, has been
   * seen and left. False in a new game; once true it never shows again, for
   * later Stones too. Kept by every swarm.
   */
  readonly finaleSeen: boolean;
  /**
   * Whether the Opening (spec 10, #85), the plate shown once before the first
   * screen of a new game, has been left. False in a new game; once true it
   * never shows again. Kept by every swarm. Its words stay in the Grimoire.
   */
  readonly openingSeen: boolean;
  /**
   * The auto-swarm setting (spec 08, #55): whether it is on, and the royal
   * jelly a swarm must pay for the hive to swarm by itself (a whole number of
   * at least 1, or null before one is set). Off with no threshold in a new
   * game, and kept across swarms. Acts only in an arc whose rules have `autoSwarm`.
   */
  readonly autoSwarm: AutoSwarm;
  /**
   * The Overrun setting (spec 11): whether a planned focus session keeps
   * running past its plan, up to the longest session allowed. On in a new
   * game and kept across swarms.
   */
  readonly overrun: boolean;
  /**
   * Whether the chime at a session's or breather's end is muted (spec 11). Off
   * in a new game and kept across swarms. The engine only keeps it; the
   * browser's notifier reads it.
   */
  readonly mute: boolean;
  /**
   * The tithe (spec 12): how much of its qi a glyph bordering the target
   * diverts into it. Light in a new game, set in tending only, never while
   * a report is owed, and kept across swarms.
   */
  readonly tithe: Tithe;
  /**
   * Whether the game is in the bivouac (spec 13, ADR 0010): between a swarm
   * and the founding of the next hive, where royal jelly is spent on the
   * Queen row and nowhere else. False in a new game.
   */
  readonly bivouac: boolean;
  /**
   * The planets, ☉ among them (ADR 0013), that have held a habit since the last bivouac
   * (ADR 0011): set at each founding to the planets holding one, and added to
   * when a planet takes one outside the bivouac. Outside the bivouac, a planet
   * takes a habit only if it is not here, so a planet freed by archiving waits
   * for the next bivouac. Empty in a new game.
   */
  readonly heldSinceBivouac: readonly Planet[];
  /**
   * Whether the one-time Re-attunement (spec 14) is open: a save made under
   * the old rules, with a planet holding several habits, loads with it open
   * (`reattunementOpen`; a habit on ☉ keeps the rules since ADR 0013). While
   * open, habits re-attune outside the bivouac; it closes for good once every
   * planet holds at most one habit. False in a new game.
   */
  readonly reattunement: boolean;
}

/** A tithe: the share of its qi a glyph bordering the target diverts (`TUNING.tithe`). */
export type Tithe = 'Light' | 'Even' | 'Heavy';

/** The tithes, lightest first. */
export const TITHES: readonly Tithe[] = ['Light', 'Even', 'Heavy'];

/** A focus session's length: whole minutes, or untimed (counting up, ending by itself at `TUNING.focusLengths.untimed`). */
export type Length = number | 'untimed';

/** The habit, Hour and length the next focus session will use. The length is null while unset. */
export interface Plan {
  /** The habit to begin on, or null for none: a session with no habit builds no Dignity. */
  readonly habit: string | null;
  /**
   * The Hour (spec 15, ADR 0012): the planet the session levels, beside ☉.
   * Null until one is chosen; the plan's habit's planet is taken then (`planHour`).
   */
  readonly hour: Planet | null;
  readonly length: Length | null;
}

/** The auto-swarm setting: on or off, and its royal jelly threshold (null for none set). */
export interface AutoSwarm {
  readonly on: boolean;
  readonly threshold: Num | null;
}

/** One of the 36 decans: a sign's first, second or third ten degrees (spec 07). */
export type Decan = `${Sign} ${'I' | 'II' | 'III'}`;

/** A level for each decan, 0 when absent. */
export type DecanLevels = Readonly<Partial<Record<Decan, number>>>;

/** The Queen row's five items (spec 06, #64, #75). */
export type QueenItem = 'startingHoney' | 'multiplier' | 'conquest' | 'conduit' | 'kit';

/** A level for each Queen row item, 0 when absent. */
export type QueenLevels = Readonly<Partial<Record<QueenItem, number>>>;

/** A level for each sign, 0 when absent: a state's sign levels, or a per-sign number like a base cost. */
export type SignLevels = Readonly<Partial<Record<Sign, number>>>;

/** The twelve signs of the zodiac, in zodiac order (♈ to ♓). */
export type Sign =
  | 'Aries'
  | 'Taurus'
  | 'Gemini'
  | 'Cancer'
  | 'Leo'
  | 'Virgo'
  | 'Libra'
  | 'Scorpio'
  | 'Sagittarius'
  | 'Capricorn'
  | 'Aquarius'
  | 'Pisces';

/** `state` with `made` honey made by the hive: added to honey and to the hive's honey made. */
export const earn = <S extends Pick<GameState, 'honey' | 'hiveHoney'>>(state: S, made: Num): S => ({
  ...state,
  honey: add(state.honey, made),
  hiveHoney: add(state.hiveHoney, made),
});

/**
 * What the Goal line and the Supernals' points are judged from: the layout,
 * the unsealed planets, the swarm count (which gives the arc), the history
 * (the jelly the swarms paid), whether the Abyss is crossed and the qi each
 * qliphah has absorbed, and the Stone's progress (absent counts as not
 * crossed, none absorbed and no Stone gathered).
 */
export type Judged = Pick<GameState, 'hive' | 'unsealed' | 'swarms' | 'history'> & Partial<Pick<GameState, 'abyssCrossed' | 'absorbed' | 'stone' | 'stonesMade'>>;

/** The royal jelly every swarm so far has paid, in all: spent or not, it only grows. */
export const jellyPaid = (state: Pick<GameState, 'history'>): Num =>
  state.history.reduce((paid, e) => (e.kind === 'swarm' ? add(paid, e.jelly) : paid), ZERO);

/**
 * A real-world practice: a name, its attuned planet, and whether it is
 * archived. An archived habit leaves the plan sheet and the Almanac's rows but
 * keeps its history and planet time (ADR-0002), and can be restored.
 */
export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
  readonly archived: boolean;
}

/** The habit with id `id`, or undefined for none (null included). */
export const habitById = (state: Pick<GameState, 'habits'>, id: string | null): Habit | undefined =>
  id === null ? undefined : state.habits.find((h) => h.id === id);

/** The habit with id `id` if it is not archived: one a session may be planned or begun on. */
export const activeHabit = (state: Pick<GameState, 'habits'>, id: string | null): Habit | undefined => {
  const habit = habitById(state, id);
  return habit?.archived ? undefined : habit;
};

/** The habits not archived, in the order made. */
export const activeHabits = (state: Pick<GameState, 'habits'>): readonly Habit[] => state.habits.filter((h) => !h.archived);

/** The planet the current session's habit is attuned to, or null without one. */
export const sessionHabitPlanet = (state: Pick<GameState, 'habits' | 'session'>): Planet | null =>
  habitById(state, state.session.habit)?.planet ?? null;

/**
 * The habit whose planet's Dignity is being built (spec 15): the session's in
 * focus; otherwise the plan's, which in a breather is the session that banked
 * it (every begin sets the plan, and the plan cannot change outside tending).
 * None with no habit.
 */
export const practiceHabit = (state: Pick<GameState, 'habits' | 'session' | 'plan'>): Habit | undefined =>
  state.session.mode === 'focus' ? habitById(state, state.session.habit) : activeHabit(state, state.plan.habit);

/** Provisional (hidden focus) time and the production held back with it. */
export interface Away {
  readonly awaySeconds: number;
  /** Honey made in hidden focus. */
  readonly held: Num;
  /** Tide fixed in hidden focus. */
  readonly tide: Num;
  /**
   * The seconds each planet's level would be credited if confirmed as
   * Working: those earned while it was the session's Hour (ADR 0012). ☉'s
   * share is `awaySeconds`, all of it.
   */
  readonly planets: Readonly<Partial<Record<Planet, number>>>;
  /** The seconds each planet's Dignity would gain if confirmed as Working: those earned on its habit. */
  readonly dignity: Readonly<Partial<Record<Planet, number>>>;
  /**
   * Qi diverted into the target in hidden focus, held for the report: Working
   * adds it to `absorbed` (and may conquer), Not working drops it. Never more
   * than the target's remaining resistance.
   */
  readonly diverted: Num;
  /** Spirit that would have filled the Stone in hidden focus, held for the report: Working fills it, Not working drops it. */
  readonly stone: Num;
}

export const NONE_AWAY: Away = { awaySeconds: 0, held: ZERO, tide: ZERO, planets: {}, dignity: {}, diverted: ZERO, stone: ZERO };

/**
 * What the player is doing now, and since when (wall-clock ms). A focus session
 * records its habit and planned length in minutes (null for an untimed
 * session, and outside focus), its
 * trusted seconds (already credited), its provisional seconds (hidden, held
 * for the honesty report) and whether it is paused (a paused session passes no
 * time: nothing credited or made, and the countdown frozen). It also counts the
 * qi its trusted time diverted into the target since the last conquest, and
 * the cells it conquered and the planets those unsealed.
 */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
  readonly habit: string | null;
  /** The planet a focus session levels, beside ☉ (ADR 0012); null outside focus, and for a session saved before the Hour with no habit. */
  readonly hour: Planet | null;
  readonly minutes: number | null;
  readonly trusted: number;
  /** Honey made in this session's trusted time. */
  readonly made: Num;
  /** Stages of the Stone this session's trusted time filled (`stoneProgress`). */
  readonly stone: number;
  readonly provisional: Away;
  /**
   * An untimed session's current hidden stretch, held until it is known
   * whether it lasts past `TUNING.awayStretch`: then all of it joins the
   * provisional time; shown or ended sooner, it is trusted. Empty otherwise.
   */
  readonly stretch: Away;
  readonly paused: boolean;
  /** Qi absorbed by the target in this session's trusted time; reset when a cell is conquered. */
  readonly diverted: Num;
  /** Cells conquered in this session, in order. */
  readonly conquered: readonly CellKey[];
  /** Planets whose sanctums this session conquered, in order. */
  readonly unsealed: readonly Planet[];
}

export const session = (mode: Mode, since: number | null, habit: string | null = null, minutes: number | null = null, hour: Planet | null = null): Session => ({
  mode,
  since,
  habit,
  hour,
  minutes,
  trusted: 0,
  made: ZERO,
  stone: 0,
  provisional: NONE_AWAY,
  stretch: NONE_AWAY,
  paused: false,
  diverted: ZERO,
  conquered: [],
  unsealed: [],
});

/**
 * Every discrete change to the game. Each carries `at`, the wall-clock ms at
 * which the host observed it, so later accounting (trust, save) can work from
 * timestamps without the engine ever reading a clock.
 */
export type Action =
  /**
   * `minutes` null begins an untimed session. `hour` absent begins on the
   * plan's Hour (`planHour`); null begins with none, so only ☉ levels: the
   * pace's plain player, whose no-habit session levelled ☉ alone (ADR 0012).
   */
  | { readonly type: 'beginFocus'; readonly habit: string | null; readonly minutes: number | null; readonly hour?: Planet | null | undefined; readonly at: number }
  /** Sets the plan's habit, Hour and/or length as the Begin focus sheet changes; tending only. A field absent or undefined is left as it was. */
  | { readonly type: 'setPlan'; readonly habit?: string | null | undefined; readonly hour?: Planet | undefined; readonly length?: Length | undefined; readonly at: number }
  | { readonly type: 'endFocus'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  | { readonly type: 'createHabit'; readonly name: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'renameHabit'; readonly habit: string; readonly name: string; readonly at: number }
  | { readonly type: 'reattune'; readonly habit: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'setIntention'; readonly habit: string; readonly minutes: number | null; readonly at: number }
  | { readonly type: 'archiveHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'restoreHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'hide'; readonly at: number }
  | { readonly type: 'show'; readonly at: number }
  | { readonly type: 'answerHonesty'; readonly working: boolean; readonly at: number }
  | { readonly type: 'dismiss'; readonly at: number }
  | { readonly type: 'takeBreather'; readonly at: number }
  | { readonly type: 'skipBreather'; readonly at: number }
  | { readonly type: 'markSeen'; readonly concept: Concept; readonly at: number }
  | { readonly type: 'endBreather'; readonly at: number }
  | { readonly type: 'place'; readonly variety: Variety; readonly cell: Hex; readonly at: number }
  | { readonly type: 'placeSigil'; readonly sigil: SigilKind; readonly cell: Hex; readonly at: number }
  | { readonly type: 'move'; readonly from: Hex; readonly to: Hex; readonly at: number }
  | { readonly type: 'swap'; readonly a: Hex; readonly b: Hex; readonly at: number }
  | { readonly type: 'remove'; readonly cell: Hex; readonly at: number }
  | { readonly type: 'target'; readonly cell: Hex; readonly at: number }
  | { readonly type: 'clearTarget'; readonly at: number }
  | { readonly type: 'buySign'; readonly sign: Sign; readonly max: boolean; readonly at: number }
  | { readonly type: 'buyDecan'; readonly decan: Decan; readonly max: boolean; readonly at: number }
  | { readonly type: 'buyQueen'; readonly item: QueenItem; readonly max: boolean; readonly at: number }
  /** Revealed decan levels bought cheapest first, DECANS order on a tie, until none is affordable (the pace players' decan buying). */
  | { readonly type: 'buyCheapestDecans'; readonly at: number }
  | { readonly type: 'swarm'; readonly at: number }
  /** Ends the bivouac: the next hive founded from its seed, furnished from the Queen row. */
  | { readonly type: 'found'; readonly at: number }
  | { readonly type: 'setAutoBuy'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setAutoSwarm'; readonly setting: AutoSwarm; readonly at: number }
  | { readonly type: 'setOverrun'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setMute'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setTithe'; readonly tithe: Tithe; readonly at: number }
  | { readonly type: 'seeFinale'; readonly at: number }
  | { readonly type: 'seeOpening'; readonly at: number };
