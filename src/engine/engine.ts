import { add, mul, sub, ZERO, type Num } from './num';
import { openingHive, type Hex, type Hive, type Planet, type Variety } from './hive';
import { move, place, remaining, remove, swap } from './placement';
import { TUNING, type PathName } from './catalogue';
import { hiveRates } from './routing';
import { planetAllowance, planetLevel } from './levels';
import { markSeen, openingGrimoire, reveal, type Concept, type Grimoire } from './grimoire';

export * from './hive';
export * from './catalogue';
export * from './routing';
export type { ActivePath } from './paths';
export { isFree, placedCount, remaining } from './placement';
export { goal, NIGREDO_GOALS } from './goal';
export { disclosure, type Disclosed } from './disclosure';
export { almanac, type Almanac, type AlmanacHabit, type AlmanacRow, type LocalDay } from './almanac';
export { CONCEPTS, grimoireEntries, hasUnseen, MILESTONES, reveal, type Concept, type Grimoire, type GrimoireEntry, type Milestone } from './grimoire';
export { levelProgress, levelThreshold, planetAllowance, planetLevel, type LevelProgress } from './levels';

/**
 * The three things the player can be doing (philosophy.md). Flow and breather
 * produce; tending is frozen.
 */
export type Mode = 'flow' | 'breather' | 'tending';

/**
 * The whole game, as plain data. Every economy value is a `Num`; timestamps are
 * wall-clock milliseconds handed in by the host (the engine reads no clock).
 */
export interface GameState {
  readonly honey: Num;
  /** Qi fixed by ☽ glyphs during flow, held for the next breather. */
  readonly tide: Num;
  /** The hive's cells, their contents, the arc's max radius and the allowance. */
  readonly hive: Hive;
  readonly session: Session;
  /**
   * Credited time in seconds: trusted time plus provisional time the player
   * confirmed as Working. Real-life progress keys off this one number
   * (ADR-0002), so it only ever rises.
   */
  readonly credited: number;
  /**
   * Credited flow seconds per planet, from habits attuned to it: what planet
   * levels key off. Real-life progress (ADR-0002): only ever rises.
   */
  readonly planetTime: Readonly<Partial<Record<Planet, number>>>;
  /** Whether the host last reported the tab as visible. */
  readonly visible: boolean;
  /** The honesty report owed for ended flow sessions, or null once answered. */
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
  /** The habit of the most recent flow session, preselected for the next; null before the first. */
  readonly lastHabit: string | null;
  /**
   * The result of the last flow session, shown once at its end and cleared by
   * `dismiss` or the next `beginFlow`; null when there is none to show. While
   * an honesty report is owed it holds only the trusted part, and is settled
   * when the report is answered.
   */
  readonly report: SessionReport | BreatherEntry | null;
  /** Every ended flow session and breather, oldest first. Append-only real-life record (ADR-0002). */
  readonly history: readonly (SessionEntry | BreatherEntry)[];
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
}

/**
 * A breather in progress. Its length is fixed when it is taken, and the whole
 * Tide store then held (`tide`) is scheduled to release at a steady rate over it.
 */
export interface Breather {
  /** Seconds, the Resh bonus included. */
  readonly length: number;
  /** Seconds run so far. */
  readonly elapsed: number;
  /** The Tide scheduled to release over the whole length. */
  readonly tide: Num;
  /** The Tide released so far. */
  readonly released: Num;
  /** Honey made so far, the hive's and the released Tide's. */
  readonly made: Num;
}

/** One ended breather, as the history keeps it and the report shows it. `at` is its end (wall-clock ms). */
export interface BreatherEntry {
  readonly at: number;
  /** Seconds run. */
  readonly seconds: number;
  readonly honey: Num;
  /** Tide released. */
  readonly released: Num;
}

/** Whether a history entry or report is a breather's. */
export const isBreather = (e: SessionEntry | BreatherEntry): e is BreatherEntry => 'released' in e;

/** One ended flow session, as the history keeps it. `at` is its end (wall-clock ms). */
export interface SessionEntry {
  readonly at: number;
  readonly habit: string;
  /** Credited seconds. */
  readonly credited: number;
  /** Honey made in credited time. */
  readonly honey: Num;
}

/** What the end-of-session summary shows: the session, its habit's planet and the breather it banked (seconds, or null). */
export interface SessionReport extends SessionEntry {
  readonly planet: Planet;
  readonly breather: number | null;
}

/**
 * The breather banked for `credited` seconds: a share of them, clamped, or
 * null under the minimum (TUNING.banking).
 */
export function bankedFor(credited: number): number | null {
  const b = TUNING.banking;
  if (credited < b.minCredited) return null;
  return Math.round(Math.min(b.maxSeconds, Math.max(b.minSeconds, credited * b.share)));
}

/** A real-world practice: only a name and its attuned planet. */
export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
}

/**
 * The planets a habit can be attuned to: the unsealed ones. Only ☉ and ☽ in
 * Nigredo's opening; unsealing a sanctum will add to this.
 */
export function unsealedPlanets(_state: GameState): readonly Planet[] {
  return ['Sun', 'Moon'];
}

const isUnsealed = (state: GameState, planet: Planet) => unsealedPlanets(state).includes(planet);

/** The id `createHabit` will give the next habit made. */
export const nextHabitId = (state: GameState): string => `h${state.habitCount + 1}`;

/** Provisional (hidden flow) time and the production held back with it. */
export interface Away {
  readonly awaySeconds: number;
  /** Honey made in hidden flow. */
  readonly held: Num;
  /** Tide fixed in hidden flow. */
  readonly tide: Num;
  /** The planet the time would credit if confirmed as Working, or null for none. */
  readonly planet: Planet | null;
}

const NONE_AWAY: Away = { awaySeconds: 0, held: ZERO, tide: ZERO, planet: null };

/** Two stretches of provisional time as one. */
const join = (a: Away, b: Away): Away => ({
  awaySeconds: a.awaySeconds + b.awaySeconds,
  held: add(a.held, b.held),
  tide: add(a.tide, b.tide),
  planet: a.planet ?? b.planet,
});

/** Adds `more` provisional time to the report owed, if there is any to add. */
function owe(owed: Away | null, more: Away): Away | null {
  if (more.awaySeconds <= 0) return owed;
  if (!owed) return more;
  return join(owed, more);
}

/**
 * What the player is doing now, and since when (wall-clock ms). A flow session
 * records its habit and planned length in minutes (null outside flow), its
 * trusted seconds (already credited), its provisional seconds (hidden, held
 * for the honesty report) and whether it is paused (a paused session passes no
 * time: nothing credited or made, and the countdown frozen).
 */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
  readonly habit: string | null;
  readonly minutes: number | null;
  readonly trusted: number;
  /** Honey made in this session's trusted time. */
  readonly made: Num;
  readonly provisional: Away;
  readonly paused: boolean;
}

export const session = (mode: Mode, since: number | null, habit: string | null = null, minutes: number | null = null): Session => ({
  mode,
  since,
  habit,
  minutes,
  trusted: 0,
  made: ZERO,
  provisional: NONE_AWAY,
  paused: false,
});

/**
 * The flow countdown, in seconds: the planned length less the session's trusted
 * and provisional time, never below zero. Zero outside flow.
 */
export function remainingSeconds(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'flow' || s.minutes === null) return 0;
  return Math.max(0, s.minutes * 60 - s.trusted - s.provisional.awaySeconds);
}

/**
 * The flow screen's `Ready to tend · N`: what the next tending could do. For
 * now the unplaced glyph allowance; affordable zodiac levels join it in spec 05.
 */
export function readyToTend(state: GameState): number {
  const planets = Object.keys(state.hive.allowance.planets) as Planet[];
  return planets.reduce((n, planet) => n + Math.max(0, remaining(state.hive, planet)), 0);
}

/** The preset flow lengths, in minutes. */
export const FLOW_LENGTHS = [25, 50, 90] as const;
/** The shortest and longest custom flow length, in minutes. */
export const MIN_FLOW_MINUTES = 10;
export const MAX_FLOW_MINUTES = 180;

/** Whether `minutes` is a flow length the player may choose: whole minutes from 10 to 180. */
export const isFlowLength = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes >= MIN_FLOW_MINUTES && minutes <= MAX_FLOW_MINUTES;

/** Whether `minutes` is a daily intention the player may set: whole minutes, 1 to a day's worth. */
export const isIntention = (minutes: number): boolean => Number.isInteger(minutes) && minutes >= 1 && minutes <= 24 * 60;

/**
 * Every discrete change to the game. Each carries `at`, the wall-clock ms at
 * which the host observed it, so later accounting (trust, save) can work from
 * timestamps without the engine ever reading a clock.
 */
export type Action =
  | { readonly type: 'beginFlow'; readonly habit: string; readonly minutes: number; readonly at: number }
  | { readonly type: 'endFlow'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  | { readonly type: 'createHabit'; readonly name: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'reattune'; readonly habit: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'setIntention'; readonly habit: string; readonly minutes: number | null; readonly at: number }
  | { readonly type: 'hide'; readonly at: number }
  | { readonly type: 'show'; readonly at: number }
  | { readonly type: 'answerHonesty'; readonly working: boolean; readonly at: number }
  | { readonly type: 'dismiss'; readonly at: number }
  | { readonly type: 'takeBreather'; readonly at: number }
  | { readonly type: 'markSeen'; readonly concept: Concept; readonly at: number }
  | { readonly type: 'endBreather'; readonly at: number }
  | { readonly type: 'place'; readonly variety: Variety; readonly cell: Hex; readonly at: number }
  | { readonly type: 'move'; readonly from: Hex; readonly to: Hex; readonly at: number }
  | { readonly type: 'swap'; readonly a: Hex; readonly b: Hex; readonly at: number }
  | { readonly type: 'remove'; readonly cell: Hex; readonly at: number };

export function initialState(): GameState {
  return {
    honey: ZERO,
    tide: ZERO,
    hive: openingHive(),
    session: session('tending', null),
    credited: 0,
    planetTime: {},
    visible: true,
    honesty: null,
    clock: null,
    habits: [],
    habitCount: 0,
    lastHabit: null,
    report: null,
    history: [],
    banked: null,
    breather: null,
    intentions: {},
    grimoire: openingGrimoire(),
  };
}

/**
 * Applies one action, then reveals any Grimoire concept the result shows.
 * An action that changes nothing returns the very same state.
 */
export const apply = (state: GameState, action: Action): GameState => reveal(applyAction(state, action));

function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'beginFlow':
      // The report must be answered first; flow never settles it silently.
      if (state.honesty || state.session.mode !== 'tending') return state;
      if (!isFlowLength(action.minutes) || !state.habits.some((h) => h.id === action.habit)) return state;
      return {
        ...state,
        session: session('flow', action.at, action.habit, action.minutes),
        lastHabit: action.habit,
        report: null,
      };
    case 'endFlow':
      return endSession(state, action.at);
    case 'dismiss':
      return state.report && !state.honesty ? { ...state, report: null } : state;
    case 'takeBreather': {
      if (state.session.mode !== 'tending' || state.banked === null || state.honesty) return state;
      const length = state.banked * (1 + TUNING.paths.Resh * strengthOf(state, 'Resh'));
      return {
        ...state,
        session: session('breather', action.at),
        breather: { length, elapsed: 0, tide: state.tide, released: ZERO, made: ZERO },
        banked: null,
        report: null,
      };
    }
    case 'endBreather':
      return endBreather(state, action.at);
    case 'markSeen':
      return markSeen(state, action.concept);
    case 'pause':
    case 'resume': {
      // Only flow pauses, and only a running session pauses (a paused one resumes).
      const s = state.session;
      if (s.mode !== 'flow' || s.paused === (action.type === 'pause')) return state;
      return { ...state, session: { ...s, paused: action.type === 'pause' } };
    }
    case 'createHabit': {
      const name = action.name.trim();
      if (!name || !isUnsealed(state, action.planet)) return state;
      const habit: Habit = { id: nextHabitId(state), name, planet: action.planet };
      return { ...state, habits: [...state.habits, habit], habitCount: state.habitCount + 1 };
    }
    case 'reattune': {
      // Earned planet level stays with the old planet; only the link moves.
      if (!isUnsealed(state, action.planet) || !state.habits.some((h) => h.id === action.habit)) return state;
      const habits = state.habits.map((h) => (h.id === action.habit ? { ...h, planet: action.planet } : h));
      return { ...state, habits };
    }
    case 'setIntention': {
      if (!state.habits.some((h) => h.id === action.habit)) return state;
      const { [action.habit]: _old, ...others } = state.intentions;
      if (action.minutes === null) return { ...state, intentions: others };
      if (!isIntention(action.minutes)) return state;
      return { ...state, intentions: { ...others, [action.habit]: action.minutes } };
    }
    case 'hide':
      return { ...state, visible: false };
    case 'show':
      return { ...state, visible: true };
    case 'answerHonesty': {
      const owed = state.honesty;
      if (!owed) return state;
      const answered: GameState = action.working
        ? credit(
            { ...state, honey: add(state.honey, owed.held), tide: add(state.tide, owed.tide), honesty: null },
            owed.planet,
            owed.awaySeconds,
          )
        : { ...state, honesty: null };
      const r = state.report;
      if (!r || isBreather(r)) return answered;
      return settle(
        answered,
        action.working ? { ...r, credited: r.credited + owed.awaySeconds, honey: add(r.honey, owed.held) } : r,
      );
    }
    case 'place':
      return layout(state, (h) => place(h, action.variety, action.cell));
    case 'move':
      return layout(state, (h) => move(h, action.from, action.to));
    case 'swap':
      return layout(state, (h) => swap(h, action.a, action.b));
    case 'remove':
      return layout(state, (h) => remove(h, action.cell));
  }
}

/**
 * Ends the flow session at `at`: provisional time becomes the honesty report
 * owed, and the session's result becomes the report. With nothing owed the
 * result is settled at once; otherwise `answerHonesty` settles it.
 */
function endSession(state: GameState, at: number): GameState {
  const s = state.session;
  const honesty = owe(state.honesty, s.provisional);
  const ended: GameState = { ...state, session: session('tending', at), honesty };
  const habit = s.mode === 'flow' ? state.habits.find((h) => h.id === s.habit) : undefined;
  if (!habit) return ended;
  const report: SessionReport = { at, habit: habit.id, planet: habit.planet, credited: s.trusted, honey: s.made, breather: null };
  return honesty ? { ...ended, report } : settle(ended, report);
}

/**
 * Settles a session's final result: banks its breather (replacing any held),
 * appends it to the history and shows it as the report.
 */
function settle(state: GameState, result: SessionReport): GameState {
  const breather = bankedFor(result.credited);
  const { at, habit, credited, honey } = result;
  return {
    ...state,
    report: { ...result, breather },
    banked: breather ?? state.banked,
    history: [...state.history, { at, habit, credited, honey }],
  };
}

/**
 * Changes the layout, only while tending (placement is locked in flow and
 * breathers). An illegal change returns the very same state.
 */
function layout(state: GameState, change: (hive: Hive) => Hive): GameState {
  if (state.session.mode !== 'tending') return state;
  const hive = change(state.hive);
  return hive === state.hive ? state : { ...state, hive };
}

/** A path's strength in the layout, 0 while inactive. */
const strengthOf = (state: GameState, path: PathName): number =>
  hiveRates(state).paths.find((p) => p.path === path)?.strength ?? 0;

/**
 * Ends the running breather at `at`, paying only for the time it ran: the
 * unreleased Tide stays in the store. The result is the report and joins the
 * history. Outside a breather it changes nothing.
 */
function endBreather(state: GameState, at: number): GameState {
  const b = state.breather;
  if (state.session.mode !== 'breather' || !b) return state;
  const result: BreatherEntry = { at, seconds: b.elapsed, honey: b.made, released: b.released };
  return {
    ...state,
    session: session('tending', at),
    breather: null,
    report: result,
    history: [...state.history, result],
  };
}

/**
 * Runs the breather for `seconds`: the hive at ×2 with no fixing, plus the
 * Tide released over them, which arrives at the Heart as Water qi and becomes
 * honey × the Samekh multiplier × (1 + the Water zodiac multiplier). Release
 * stops once the whole scheduled Tide is out. Breather time is trusted and is
 * not credited.
 */
function breathe(state: GameState, b: Breather, seconds: number): GameState {
  const hive = mul(hiveRates(state, 'breather').honey, SPEED.breather * seconds);
  const elapsed = b.elapsed + seconds;
  const released = mul(b.tide, Math.min(1, elapsed / b.length));
  const releasing = sub(released, b.released);
  const samekh = 1 + (TUNING.paths.Samekh - 1) * strengthOf(state, 'Samekh');
  const made = add(hive, mul(releasing, samekh * (1 + TUNING.zodiac.Water)));
  return {
    ...state,
    honey: add(state.honey, made),
    tide: sub(state.tide, releasing),
    breather: { ...b, elapsed, released, made: add(b.made, made) },
  };
}

/** How fast the hive runs in each mode: a breather runs it ×2, tending is frozen. */
const SPEED: Record<Mode, number> = { flow: 1, breather: TUNING.breather, tending: 0 };

/**
 * Passes `seconds` of wall-clock time in `mode`, making the hive's honey/s and
 * Tide/s (`hiveRates` for the mode, cached per layout) times the mode's speed.
 * A breather fixes no Tide; tending produces nothing. Visible flow is trusted:
 * produced and credited (to the session habit's planet too) at once. Hidden
 * flow is provisional: its time, honey and Tide are held for the honesty
 * report. A breather is trusted production but credits no time; a running one
 * also releases its Tide (see `breathe`). Zero, negative or non-finite
 * `seconds` change nothing, so credited time can never fall.
 */
export const advance = (state: GameState, seconds: number, mode: Mode): GameState => reveal(pass(state, seconds, mode));

function pass(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0) || !Number.isFinite(seconds)) return state;
  if (mode === 'breather') {
    if (state.session.mode === 'breather' && state.breather) return breathe(state, state.breather, seconds);
    // Outside a running breather (pace runs, previews): the hive at ×2, nothing released.
    return { ...state, honey: add(state.honey, mul(hiveRates(state, 'breather').honey, SPEED.breather * seconds)) };
  }
  const rates = hiveRates(state, mode);
  const made = mul(rates.honey, SPEED[mode] * seconds);
  const fixed = mul(rates.tide, SPEED[mode] * seconds);
  const s = state.session;
  if (mode === 'flow' && !state.visible) {
    const provisional = join(s.provisional, { awaySeconds: seconds, held: made, tide: fixed, planet: sessionPlanet(state) });
    return { ...state, session: { ...s, provisional } };
  }
  const produced = { ...state, honey: add(state.honey, made), tide: add(state.tide, fixed) };
  return credit({ ...produced, session: { ...s, trusted: s.trusted + seconds, made: add(s.made, made) } }, sessionPlanet(state), seconds);
}

/** The planet the current session's habit is attuned to, or null without one. */
const sessionPlanet = (state: GameState): Planet | null =>
  state.habits.find((h) => h.id === state.session.habit)?.planet ?? null;

/**
 * Credits `seconds` of flow time: to `credited`, and to `planet`'s time when
 * there is one. A planet whose level rises gets its new allowance at once, as
 * unplaced glyphs; the hive is replaced only then, so the rates cache holds.
 */
function credit(state: GameState, planet: Planet | null, seconds: number): GameState {
  const credited = state.credited + seconds;
  if (!planet) return { ...state, credited };
  const before = state.planetTime[planet] ?? 0;
  const time = before + seconds;
  const planetTime = { ...state.planetTime, [planet]: time };
  const { allowance } = state.hive;
  const hive =
    planetLevel(time) === planetLevel(before)
      ? state.hive
      : { ...state.hive, allowance: { ...allowance, planets: { ...allowance.planets, [planet]: planetAllowance(planet, time) } } };
  return { ...state, credited, planetTime, hive };
}

/**
 * Brings the state up to wall-clock `now` (ms): the gap since `clock` passes
 * through `advance` in the session's mode, classified by the presence at the
 * start of the gap (visible is trusted, hidden flow is provisional). A flow
 * gap that reaches the planned end is split there: flow up to that instant,
 * the session ended at it (as `endFlow` does), then tending for the rest, so
 * one big gap gives the same result as many small ones. A breather's gap is
 * split the same way at its end, so it ends by itself while the app is closed.
 * A paused session passes no time at all. With no clock yet it only starts
 * one; it never runs the clock backwards.
 */
export const advanceTo = (state: GameState, now: number): GameState => reveal(passTo(state, now));

function passTo(state: GameState, now: number): GameState {
  if (state.clock === null) return { ...state, clock: now };
  if (!(now > state.clock)) return state;
  const seconds = (now - state.clock) / 1000;
  // A paused flow session passes time as tending does: it makes nothing.
  const mode = state.session.paused ? 'tending' : state.session.mode;
  if (mode === 'breather' && state.breather) {
    const left = state.breather.length - state.breather.elapsed;
    if (seconds < left) return { ...pass(state, seconds, mode), clock: now };
    return { ...endBreather(pass(state, left, mode), state.clock + left * 1000), clock: now };
  }
  if (mode !== 'flow') return { ...pass(state, seconds, mode), clock: now };
  const left = remainingSeconds(state);
  if (seconds < left) return { ...pass(state, seconds, 'flow'), clock: now };
  const ended = endSession(pass(state, left, 'flow'), state.clock + left * 1000);
  return { ...ended, clock: now };
}
