/**
 * The focus session and its end (03-cadence.md, Focus session; End of session):
 * lengths and the countdown, crediting focus time, the honesty report and the
 * settled result, which banks a breather. Pure.
 */
import { add, div, sub, toNumber, ZERO, type Num } from './num';
import type { Planet } from './hive';
import { TUNING } from './catalogue';
import { absorb, unabsorbed } from './conquest';
import { regrown } from './vow-regrowth';
import { crystallise } from './crystal';
import { fillStone, stoneFilled } from './stone';
import { dignify } from './dignity';
import { activeHabit, habitById } from './habit-lookups';
import { earn, NONE_AWAY, session, type Away, type GameState, type SessionConquest, type SessionReport } from './state';

/** Whether `minutes` is a focus length the player may choose: whole minutes within the tuned bounds (10 to 180). */
export const isFocusLength = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes >= TUNING.focusLengths.min && minutes <= TUNING.focusLengths.max;

/** The focus session's running time so far, in seconds: its trusted and held hidden time. Zero outside focus. */
export function elapsedSeconds(state: GameState): number {
  const s = state.session;
  return s.mode === 'focus' ? s.trusted + s.provisional.awaySeconds + s.stretch.awaySeconds : 0;
}

/**
 * The focus countdown, in seconds: the planned length (an untimed session's
 * end, `TUNING.focusLengths.untimed`, when it has none) less the session's
 * running time, never below zero. Zero outside focus, and in overrun.
 */
export function remainingSeconds(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus') return 0;
  return Math.max(0, (s.minutes ?? TUNING.focusLengths.untimed) * 60 - elapsedSeconds(state));
}

/** Whether a planned focus session's running time has reached its plan. False for an untimed one, and outside focus. */
export function plannedEndReached(state: GameState): boolean {
  const s = state.session;
  return s.mode === 'focus' && s.minutes !== null && elapsedSeconds(state) >= s.minutes * 60;
}

/**
 * The running seconds left until the next end the holding tab announces: a
 * planned focus session's plan (none once reached, while paused, or for an
 * untimed one), or a running breather's length. Null when none is ahead. The
 * engine decides the end; the tab only sets its timer for it.
 */
export function secondsToAnnouncedEnd(state: GameState): number | null {
  const s = state.session;
  if (s.mode === 'focus') return s.minutes !== null && !s.paused && !plannedEndReached(state) ? s.minutes * 60 - elapsedSeconds(state) : null;
  if (s.mode === 'breather' && state.breather) return Math.max(0, state.breather.length - state.breather.elapsed);
  return null;
}

/** A planned session's running time past its plan, in seconds (overrun); zero before the plan, untimed or outside focus. */
export function pastPlanSeconds(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus' || s.minutes === null) return 0;
  return Math.max(0, elapsedSeconds(state) - s.minutes * 60);
}

/**
 * The running time, in seconds, at which the focus session ends by itself: a
 * planned one at its plan, or with Overrun on at the longest session allowed;
 * an untimed one at `TUNING.focusLengths.untimed`. Zero outside focus.
 */
export function endsAfter(state: GameState): number {
  const s = state.session;
  if (s.mode !== 'focus') return 0;
  if (s.minutes === null) return TUNING.focusLengths.untimed * 60;
  return Math.max(s.minutes, state.overrun ? TUNING.focusLengths.max : 0) * 60;
}

/**
 * What Begin focus starts at once: the plan's habit (null for none) and
 * minutes (null for untimed), or null while the length is unset. A plan whose
 * habit no longer exists, or is archived, counts as unset.
 */
export function plannedBegin(state: GameState): { habit: string | null; minutes: number | null } | null {
  const { habit, length } = state.plan;
  if (length === null || (habit !== null && !activeHabit(state, habit))) return null;
  return { habit, minutes: length === 'untimed' ? null : length };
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

/**
 * The breather a plan would bank, by the banking rule (`bankedFor`), for a
 * plan of `minutes` (null for untimed) with `elapsed` seconds run so far:
 * `{ banks }` its length in seconds, from the longer of the plan and the time
 * run; or for an untimed plan not yet long enough, `{ after }` the seconds it
 * must run first. Null when a timed plan banks none.
 */
export function plannedBreather(minutes: number | null, elapsed = 0): { banks: number } | { after: number } | null {
  const run = Math.max(minutes ?? 0, 0) * 60;
  const banks = bankedFor(Math.max(run, elapsed));
  if (banks !== null) return { banks };
  return minutes === null ? { after: TUNING.banking.minCredited } : null;
}

/**
 * The breather the focus session under way would bank, by `plannedBreather`,
 * from its plan and its trusted time only: held away time is not credited
 * until the honesty report is answered, so the banking rule does not count
 * it yet. Null outside focus.
 */
export function sessionBreather(state: GameState): { banks: number } | { after: number } | null {
  const s = state.session;
  return s.mode === 'focus' ? plannedBreather(s.minutes, s.trusted) : null;
}

/** Pauses (`paused` true) or resumes a focus session; only focus pauses, and only a running one. */
export function pauseFocus(state: GameState, paused: boolean): GameState {
  const s = state.session;
  if (s.mode !== 'focus' || s.paused === paused) return state;
  return { ...state, session: { ...s, paused } };
}

/**
 * `seconds` of provisional time earned with `hour` as the Hour and on a habit
 * of `practice` (none for null), with the production they held back: honey,
 * Tide and the Spirit into the Stone.
 */
export const away = (seconds: number, held: Num, tide: Num, hour: Planet | null, stone: Num = ZERO, practice: Planet | null = null): Away => ({
  awaySeconds: seconds,
  held,
  tide,
  planets: hour ? { [hour]: seconds } : {},
  dignity: practice ? { [practice]: seconds } : {},
  diverted: ZERO,
  stone,
});

/** Two per-planet second counts as one. */
function sum(a: Away['planets'], b: Away['planets']): Away['planets'] {
  const planets: Partial<Record<Planet, number>> = { ...a };
  for (const [p, seconds] of Object.entries(b) as [Planet, number][]) planets[p] = (planets[p] ?? 0) + seconds;
  return planets;
}

/** Two stretches of provisional time as one, each planet's seconds kept apart. */
export function join(a: Away, b: Away): Away {
  return {
    awaySeconds: a.awaySeconds + b.awaySeconds,
    held: add(a.held, b.held),
    tide: add(a.tide, b.tide),
    planets: sum(a.planets, b.planets),
    dignity: sum(a.dignity, b.dignity),
    diverted: add(a.diverted, b.diverted),
    stone: add(a.stone, b.stone),
  };
}

/**
 * Credits `seconds` of focus time to `credited` and to ☉, which levels from
 * all credited focus (ADR 0011), and to each other planet its share in
 * `planets`: the seconds it was the Hour (ADR 0012). A ☉ share is already in
 * `seconds`, so it is not counted twice. Allowance follows from
 * planet time, so nothing else changes.
 */
export function credit(state: GameState, seconds: number, planets: Away['planets']): GameState {
  const planetTime = { ...state.planetTime };
  if (seconds > 0) planetTime.Sun = (planetTime.Sun ?? 0) + seconds;
  for (const [p, s] of Object.entries(planets) as [Planet, number][]) if (p !== 'Sun') planetTime[p] = (planetTime[p] ?? 0) + s;
  return { ...state, credited: state.credited + seconds, planetTime };
}

/**
 * Applies held time as if it had passed visible: its honey earned, its Spirit
 * into the Stone, its Tide added, the qliphoth regrown over it (Regrowth),
 * its diversion absorbed by the target (which may conquer it), and its seconds credited, each planet its share.
 */
function applyHeld(state: GameState, held: Away): GameState {
  const produced = fillStone({ ...earn(state, held.held), tide: add(state.tide, held.tide) }, held.stone);
  // Bound by Regrowth (#195) the qliphoth regrew over the held time, before its diversion is absorbed.
  return credit(absorb(regrown(produced, held.awaySeconds), held.diverted), held.awaySeconds, held.planets);
}

/**
 * Whether focus time passing now is away time, held rather than credited:
 * the tab is hidden and, in a planned focus session, its running time has
 * reached the plan. An untimed session's hidden time is held in its stretch
 * until the stretch closes (`closeStretch`).
 */
export function holdsAway(state: GameState): boolean {
  if (state.visible) return false;
  const s = state.session;
  return !(s.mode === 'focus' && s.minutes !== null && elapsedSeconds(state) < s.minutes * 60);
}

/** Whether held time goes to the untimed session's current stretch rather than straight to provisional time. */
export const holdsInStretch = (state: GameState): boolean => state.session.mode === 'focus' && state.session.minutes === null;

/**
 * Closes an untimed session's hidden stretch (the tab shown, or the session
 * ending): longer than `TUNING.awayStretch`, all of it joins the provisional
 * time; otherwise it is trusted, as if it had passed visible: credited, its
 * production applied and its diversion absorbed by the target. Unchanged
 * with no stretch held.
 */
export function closeStretch(state: GameState): GameState {
  const s = state.session;
  const held = s.stretch;
  if (held.awaySeconds <= 0) return state;
  if (held.awaySeconds > TUNING.awayStretch) {
    return { ...state, session: { ...s, provisional: join(s.provisional, held), stretch: NONE_AWAY } };
  }
  const before: GameState = { ...state, session: { ...s, stretch: NONE_AWAY } };
  const absorbed = applyHeld(before, held);
  const newly = absorbed.hive.conquered.slice(before.hive.conquered.length);
  const target = unabsorbed(absorbed);
  const rise = target && newly.length === 0 ? sub(absorbed.absorbed[target.key] ?? ZERO, before.absorbed[target.key] ?? ZERO) : ZERO;
  const session = {
    ...before.session,
    trusted: s.trusted + held.awaySeconds,
    made: add(s.made, held.held),
    stone: s.stone + stoneFilled(before, absorbed),
    diverted: newly.length ? ZERO : add(s.diverted, rise),
    conquered: [...s.conquered, ...newly],
    unsealed: [...s.unsealed, ...absorbed.unsealed.slice(before.unsealed.length)],
  };
  return { ...absorbed, session };
}

/**
 * Ends the focus session at `at`: provisional time becomes the honesty report
 * owed, and the session's result becomes the report. With nothing owed the
 * result is settled at once, and a Kronos qi passed leaves its crystal;
 * otherwise `answerHonesty` settles it. Outside focus it changes nothing.
 */
export function endFocus(ending: GameState, at: number): GameState {
  if (ending.session.mode !== 'focus') return ending;
  const state = closeStretch(ending);
  const s = state.session;
  const owed = s.provisional.awaySeconds > 0 ? s.provisional : null;
  // beginFocus is refused while honesty is owed, so none is owed from before.
  const honesty = owed && state.honesty ? join(state.honesty, owed) : (owed ?? state.honesty);
  // A visible ending is credited at once, so Kronos crystallises its cell now; hidden time waits for Working.
  const visible = !owed && s.trusted > 0 ? crystallise(state) : state;
  // A session with no habit is reported on ☉.
  const habit = habitById(state, s.habit);
  // Its trusted time joins its planet's Dignity now, so the hive's rates hold still through a session.
  const ended: GameState = { ...dignify(visible, habit ? { [habit.planet]: s.trusted } : {}), session: session('tending', at), honesty };
  const report: SessionReport = {
    kind: 'session',
    at,
    ...(s.since === null ? {} : { start: s.since }),
    habit: habit?.id ?? null,
    hour: s.hour,
    planet: habit?.planet ?? 'Sun',
    credited: s.trusted,
    honey: s.made,
    stone: s.stone,
    breather: null,
    conquest: sessionConquest(state),
  };
  return honesty ? { ...ended, report } : settle(ended, report);
}

/** The focus session's conquest so far: the share of the target's resistance it diverted, and the cells it conquered. */
function sessionConquest(state: GameState): SessionConquest | null {
  const { diverted, conquered, unsealed } = state.session;
  const target = unabsorbed(state);
  if (!target && conquered.length === 0) return null;
  return { gained: target ? Math.min(1, toNumber(div(diverted, target.resistance))) : 0, conquered, unsealed };
}

/**
 * Answers the honesty report: Working credits its time (its Hour's share to
 * that planet's level, its habit's to that planet's Dignity) and applies the held production, its diversion absorbed by the
 * target (which may conquer it); Not working drops all of it. Either way
 * the session's result is then settled. Working also leaves Kronos's crystals.
 */
export function answerHonesty(state: GameState, working: boolean): GameState {
  const owed = state.honesty;
  if (!owed) return state;
  // Working credits the hidden time, so Kronos crystallises its cell before the held diversion may conquer.
  // Working adds the held time to each planet's Dignity too (spec 14).
  const answered: GameState = { ...(working ? dignify(applyHeld(crystallise(state), owed), owed.dignity) : state), honesty: null };
  const r = state.report;
  if (!r || r.kind !== 'session') return answered;
  if (!working) return settle(answered, r);
  const conquest = answeredConquest(r.conquest, state, answered);
  const stone = r.stone + stoneFilled(state, answered);
  return settle(answered, { ...r, credited: r.credited + owed.awaySeconds, honey: add(r.honey, owed.held), stone, conquest });
}

/**
 * A session's conquest once its hidden time is confirmed: the trusted part
 * plus whatever the answer absorbed into the target (its share of the
 * resistance) or conquered. Read from the change the answer made, so it holds
 * however the held diversion is applied.
 */
function answeredConquest(trusted: SessionConquest | null, before: GameState, after: GameState): SessionConquest | null {
  const newly = after.hive.conquered.slice(before.hive.conquered.length);
  const conquered = [...(trusted?.conquered ?? []), ...newly];
  const unsealed = [...(trusted?.unsealed ?? []), ...after.unsealed.slice(before.unsealed.length)];
  const target = unabsorbed(after);
  // A conquest carries nothing over, so the hive's next target has gained nothing from this answer.
  if (!target || newly.length > 0) return conquered.length || trusted ? { gained: 0, conquered, unsealed } : null;
  const rise = sub(after.absorbed[target.key] ?? ZERO, before.absorbed[target.key] ?? ZERO);
  const gained = toNumber(div(rise, target.resistance));
  return { gained: Math.min(1, (trusted?.gained ?? 0) + gained), conquered, unsealed };
}

/**
 * Settles a session's final result: banks its breather (replacing any held),
 * appends it to the history and shows it as the report.
 */
function settle(state: GameState, result: SessionReport): GameState {
  const breather = bankedFor(result.credited);
  const { at, start, habit, hour, credited, honey } = result;
  return {
    ...state,
    report: { ...result, breather },
    banked: breather ?? state.banked,
    history: [...state.history, { kind: 'session', at, ...(start === undefined ? {} : { start }), habit, hour, credited, honey }],
  };
}
