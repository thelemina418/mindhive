/**
 * The pace runner (ADR 0005, progression-map.md): a headless scripted plain
 * player whose milestones are timed in credited hours against the
 * progression map's targets. It is consulted, never a gate on commits.
 */
import { achievementsHeld, advance, advanceTo, defeatsOf, fallen, frontWord, heldGround, honeyRate, initialState, LAST_NAMED, ladderTo, paid, shellAt, shellById, type AchievementId, type ByKind, type GameState, type QueenPower, type ShellId } from '../engine/engine';
import { sub, toNumber } from '../engine/num';
import { climb } from './bivouac';
import { buyStrength } from './buy';
import { act, affordable, LOOK_MS, sessionAndBreather, tend, TENDING_SECONDS, type Bought } from './cycle';
import { farm, type Rung } from './farming';
import { flickered, type Flicker } from './flicker';
import { findGaps, stretches, type Gap, type Point } from './gaps';
import { deepestHeld, deployments, groundEvents } from './ground-events';
import { FIRST_LEVEL_MINUTES, readEarly, type Early } from './early';
import { fellAt, grantedBetween, type Fell, type Granted } from './planets';
import { fallTarget } from './targets';

/** A milestone: a named moment in the progression, with its target from progression-map.md (`—` when it sets none). */
export interface Milestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly reached: (state: GameState) => boolean;
}

/** The milestones each attempt times from its own start (spec 02, spec 04 and spec 05, Pace runner; spec 06: per attempt). */
export const MILESTONES: readonly Milestone[] = [
  { id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', reached: (s) => s.hive.gained !== null },
  { id: 'first-stall', label: 'The front first stalls', target: 'reported', reached: (s) => frontWord(s) === 'Stalled' },
  // A building placed standing counts as the first deployment (#308, the author's decision 4): Temenos stands one at once.
  { id: 'first-deployment', label: 'First deployment', target: 'within the first session', reached: (s) => deployments(s) > 0 || Object.keys(s.buildings).length > 0 },
  {
    id: 'first-deposit',
    label: 'First deposit taken',
    target: 'within the first session',
    reached: (s) => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1),
  },
];

/** The shells the run climbs, Propylaia to Shell 11, in ladder order (spec 08, Pace runner). The ladder goes on past them without end; the run stops short. */
export const CLIMBED = ladderTo(LAST_NAMED + 1);

/** Each shell's first fall, `<shell>-falls`, against progression-map.md's cumulative time (spec 06, Pace runner). The run ends at the last's. */
export const FALLS: readonly Milestone[] = CLIMBED.map((s) => ({
  id: `${s.id}-falls`,
  label: `${s.name} falls`,
  target: fallTarget(s.id),
  reached: (state: GameState) => defeatsOf(state.ladder.defeats, s.id) > 0,
}));

/** The first numbered shell (Shell 11): the run ends at its fall. */
const LAST: ShellId = shellAt(LAST_NAMED + 1).id;

/** A milestone as reached: its credited hour from the start of the run, and the attempt it was reached in (an index into `attempts`). */
export interface ReachedMilestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly hours: number;
  readonly attempt: number;
}

/** One attempt (spec 06, Pace runner: per attempt), from the bivouac (or the run's start) to the next swarm (or the run's end). */
export interface Attempt {
  readonly shell: ShellId;
  /** The credited hours it began at: 0, or the swarm before it. */
  readonly from: number;
  /** The credited hours it ended at: the swarm after it, or the end of the run. */
  readonly to: number;
  /** The Queen powers bought in the bivouac before it, in order. */
  readonly powers: readonly QueenPower[];
  /** For each of its tendings, the purchases its honey could afford (`couldAfford`), after the plain player's fort move and before it buys. */
  readonly afford: readonly number[];
  /** Its honey and the cheapest level's price `FIRST_LEVEL_MINUTES` credited minutes into it (`readEarly`); undefined if it ended first. */
  readonly early: Early | undefined;
  /** Each cell the hive took and lost back within the window (`flickered`). */
  readonly flicker: readonly Flicker[];
  /** The royal jelly its shell's defeat paid: 0 when it didn't fall. */
  readonly bounty: number;
  /** The royal jelly its fallen shell paid as tribute until the swarm. */
  readonly tribute: number;
  /** Its longest flat stretch (`stretches`), in credited hours. */
  readonly longest: number;
  /** The buildings it deployed, by kind: the planets' kinds among them (spec 07, Pace runner: options used). */
  readonly deployed: ByKind;
}

/** An achievement as the run first held it. */
export interface Held {
  readonly id: AchievementId;
  readonly hours: number;
}

export interface PaceReport {
  /** The credited hours the run was asked for. */
  readonly hours: number;
  /** The credited hours it ended at. */
  readonly credited: number;
  readonly sessions: number;
  readonly breathers: number;
  /** Every milestone reached: each attempt's (`MILESTONES`) and each shell's first fall (`FALLS`), in the order reached. */
  readonly reached: readonly ReachedMilestone[];
  /** Every ground event (`groundEvents`), in credited-hour order. */
  readonly events: readonly Point[];
  /** Flat stretches longer than the pacing law allows, judged per attempt. */
  readonly gaps: readonly Gap[];
  /** For each tending, what the plain player bought in it, in order (`buyStrength`). */
  readonly buys: readonly (readonly Bought[])[];
  /** How many buys were the fallback: the cheapest purchase, bought because no copy took ground within the horizon. */
  readonly fallbacks: number;
  /** Whether tending ever changed the game: the plain player's 5 minutes of it, or `advance(s, 3600, 'tending')` (it must not: the hive is frozen in tending). */
  readonly tendingChanged: boolean;
  /** How many times a cell changed hands in each credited hour, by hour from 0 (a breather's count goes to the hour it follows). Counted, not judged (spec 06, Settled). */
  readonly changes: readonly number[];
  /** Whether honey per second was ever 0 when the runner read it. */
  readonly honeyZero: boolean;
  /** The cells the hive held at each whole credited hour, by hour from 0. */
  readonly ground: readonly number[];
  /** In each credited hour, by hour from 0, the tendings in which the plain player's move changed a fort's cell (spec 04, Guardrails). */
  readonly fortMoves: readonly number[];
  /** Each attempt, in order. */
  readonly attempts: readonly Attempt[];
  /** The farming check's rungs, from Gamaliel's on (`farm`). */
  readonly farming: readonly Rung[];
  /** Each option granted, in the order granted (`grantedBetween`). */
  readonly options: readonly Granted[];
  /** Each shell's first fall, with the blessings and nurses then (`fellAt`). */
  readonly fell: readonly Fell[];
  /** Each achievement held, in the order first held, with the credited hour it was first held at (a start's own at its first). Reported (spec 08, Pace runner). */
  readonly achievements: readonly Held[];
  /** The game as the run left it. */
  readonly state: GameState;
}

/**
 * The plain player's habits, made before its first session and worked in
 * turn: seven, one a planet, ☉ first and the rest in Tree order (spec 07,
 * Settled; ADR 0005 amends ADR 0013's ☉, then ☽). ☉ levels from all of it,
 * every other planet from about a seventh.
 */
export const HABITS = [
  { name: 'Writing', planet: 'Sun' },
  { name: 'Study', planet: 'Saturn' },
  { name: 'Teaching', planet: 'Jupiter' },
  { name: 'Running', planet: 'Mars' },
  { name: 'Drawing', planet: 'Venus' },
  { name: 'Languages', planet: 'Mercury' },
  { name: 'Reading', planet: 'Moon' },
] as const;

/** The credited hours a run is capped at, should Shell 11 not fall first (spec 08, Pace runner: about 330, past Shell 11's target of about 285). */
export const LADDER_HOURS = 330;

/**
 * How many purchases `state`'s honey would cover, bought one at a time,
 * cheapest first, each paid through `apply` (spec 05, Pace runner: levels a
 * tending could afford). The first in the readout's order wins a tie.
 */
export function couldAfford(state: GameState): number {
  let n = 0;
  for (;;) {
    const [cheapest] = affordable(state);
    if (!cheapest) return n;
    state = act(state, cheapest.action);
    n++;
  }
}

/** How many cells are on another side in `b` than in `a`. */
function sidesChanged(a: GameState, b: GameState): number {
  let n = 0;
  for (const [key, cell] of Object.entries(b.map.cells)) if (a.map.cells[key]?.side !== cell.side) n++;
  return n;
}

/** An attempt as the run keeps it while it lasts. */
interface Ongoing {
  readonly shell: ShellId;
  readonly from: number;
  readonly powers: readonly QueenPower[];
  readonly afford: number[];
  early: Early | undefined;
  readonly flicker: Flicker[];
  /** Its defeats and royal jelly as it began. */
  readonly defeats: number;
  readonly jelly: GameState['jelly'];
}

const begin = (state: GameState, powers: readonly QueenPower[]): Ongoing => ({
  shell: state.ladder.shell,
  from: state.credited / 3600,
  powers,
  afford: [],
  early: undefined,
  flicker: [],
  defeats: state.ladder.defeats.length,
  jelly: state.jelly,
});

/** `ongoing` ended at `state`: its bounty, if its shell fell in it, and the rest of the royal jelly it gained as tribute. */
function ended(ongoing: Ongoing, state: GameState): Omit<Attempt, 'longest'> {
  const { defeats } = state.ladder;
  const bounty = defeats.length > ongoing.defeats ? paid(defeats, defeats.length - 1) : 0;
  const { defeats: _, jelly, ...kept } = ongoing;
  return { ...kept, to: state.credited / 3600, bounty, tribute: toNumber(sub(state.jelly, jelly)) - bounty, deployed: state.hive.deployed };
}

/** How a run plays: to `hours` credited at most, until `until` holds, with the farming check or not. */
interface Rules {
  readonly hours: number;
  readonly until: (state: GameState) => boolean;
  readonly farming: boolean;
}

/**
 * Plays the plain player for `hours` credited hours (spec 03 to spec 06, Pace
 * runner): it makes its habits (`HABITS`), then plays a 50-minute session,
 * ended at its plan, on its habits in rotation, goes back to tending
 * (`backToTending`), takes the banked breather in full and goes back again
 * (`sessionAndBreather`), then tends: it moves its fort (`tend`) and buys
 * strength (`buyStrength`). When a shell falls it plays out that session and
 * its breather, and in the next tending swarms and climbs to the next shell
 * (`climb`), first playing a copy that retakes the one just beaten (`farm`,
 * from Gamaliel on). It times each milestone as it is first reached in each
 * attempt, each shell's fall, and each ground event (`groundEvents`), counts
 * each change of hands and each flicker (`flickered`), reads the ground held
 * at each whole credited hour, and counts what each tending could afford
 * (`couldAfford`), and each achievement as it is first held. The run ends
 * at the hours asked, or at `last`'s fall: Shell 11's, the first numbered
 * shell (spec 08).
 */
export const runPace = (hours: number, start: GameState = initialState(), last: ShellId = LAST): PaceReport =>
  playLadder(start, { hours, until: (s) => s.ladder.shell === last && fallen(s), farming: true });

function playLadder(start: GameState, { hours, until, farming }: Rules): PaceReport {
  let at = start.clock ?? 0;
  let state = advanceTo(start, at);
  for (const { name, planet } of HABITS) {
    if (!state.habits.some((h) => !h.archived && h.planet === planet)) state = act(state, { type: 'createHabit', name, planet, at });
  }
  const reached: ReachedMilestone[] = [];
  const options: Granted[] = [];
  const fell: Fell[] = [];
  const achievements: Held[] = [];
  const changes: number[] = [];
  let sessions = 0;
  let breathers = 0;
  let tendingChanged = false;
  let honeyZero = false;
  const ground: number[] = [];
  let nextHour = Math.ceil(state.credited / 3600);
  const events: Point[] = [];
  let deepest = deepestHeld(state);
  let taken = new Map<string, number>();
  const fortMoves: number[] = [];
  const buys: (readonly Bought[])[] = [];
  let fallbacks = 0;
  const attempts: Omit<Attempt, 'longest'>[] = [];
  let ongoing = begin(state, []);
  const rungs: { rung: Omit<Rung, 'taken'>; attempt: number }[] = [];
  const readGround = () => {
    if (state.credited < nextHour * 3600) return;
    ground[nextHour] = heldGround(state);
    nextHour++;
  };
  readGround();
  const earlyAt = () => (ongoing.early === undefined ? ongoing.from * 3600 + FIRST_LEVEL_MINUTES * 60 : Infinity);
  const note = () => {
    const attempt = attempts.length;
    // `from` is in hours, so its mark may sit a rounding error past the credited seconds.
    if (state.credited >= earlyAt() - 1e-6) ongoing.early = readEarly(state);
    for (const m of MILESTONES) {
      if (!reached.some((r) => r.id === m.id && r.attempt === attempt) && m.reached(state)) reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600, attempt });
    }
    for (const m of FALLS) {
      if (reached.some((r) => r.id === m.id) || !m.reached(state)) continue;
      reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600, attempt });
      fell.push(fellAt(state, state.ladder.shell));
    }
    for (const id of achievementsHeld(state)) if (!achievements.some((a) => a.id === id)) achievements.push({ id, hours: state.credited / 3600 });
  };
  /** Moves `state` to `to`, as one `advanceTo` would, reading it on the way; it stops short once `until` holds. */
  const walk = (from: GameState, to: number): GameState => {
    state = from;
    for (let t = state.clock!; t < to && !until(state); ) {
      // In focus credited time runs with the clock, so a step stops at the next whole credited hour to read the ground there, and on the whole ms at or past the early reading.
      const focus = state.session.mode === 'focus';
      const toHour = focus && state.credited < nextHour * 3600 ? (nextHour * 3600 - state.credited) * 1000 : Infinity;
      const toEarly = focus && earlyAt() < Infinity ? Math.max(1, Math.ceil((earlyAt() - state.credited) * 1000)) : Infinity;
      const next = Math.min(to, t + LOOK_MS, t + toHour, t + toEarly);
      const after = advanceTo(state, next);
      if (after.hive.gained === state.hive.gained && after.hive.lost === state.hive.lost && deployments(after) === deployments(state)) state = after;
      else {
        for (let s = t; s < next && !until(state); ) {
          s = Math.min(next, s + 1000);
          const step = advanceTo(state, s);
          events.push(...groundEvents(state, step, step.credited / 3600, deepest));
          deepest = Math.max(deepest, deepestHeld(step));
          const moved = sidesChanged(state, step);
          if (moved > 0) {
            const hour = Math.floor(step.credited / 3600);
            changes[hour] = (changes[hour] ?? 0) + moved;
            const seen = flickered(taken, state, step);
            taken = seen.taken;
            ongoing.flicker.push(...seen.flicker);
          }
          state = step;
          note();
        }
      }
      if (honeyRate(state).lte(0)) honeyZero = true;
      readGround();
      note();
      t = next;
    }
    return state;
  };
  // The farming check's copy: the same player from the swarm, until its retake falls or the run's cap.
  const copy = (from: GameState, retaken: (s: GameState) => boolean): GameState => playLadder(from, { hours, until: retaken, farming: false }).state;
  note();
  while (state.credited < hours * 3600) {
    // `walk` moves `state` as it goes, so the options are read against the state the cycle began from.
    const began = state;
    const cycled = sessionAndBreather(state, at, walk);
    options.push(...grantedBetween(began, cycled.state));
    state = cycled.state;
    at = cycled.at;
    if (cycled.session) sessions++;
    if (cycled.breather) breathers++;
    note();
    if (cycled.stopped || until(state)) break;
    const before = state;
    // An hour of tending passed straight through the engine leaves the hive exactly as it was (spec 03, Acceptance).
    if (JSON.stringify(advance(state, 3600, 'tending')) !== JSON.stringify(state)) tendingChanged = true;
    at += TENDING_SECONDS * 1000;
    state = advanceTo(state, at);
    // The 5 minutes of tending are judged before the plain player's own move, which is a decision, not the hive playing.
    if (JSON.stringify({ ...state, clock: null }) !== JSON.stringify({ ...before, clock: null })) tendingChanged = true;
    if (fallen(state)) {
      // The shell fell in the session just played out: the plain player swarms in this tending and climbs.
      const up = climb(state, at);
      // From Gamaliel's swarm on, as before Propylaia (#305): neither the threshold's nor Lilith's retake is checked.
      if (farming && shellById(ongoing.shell).place > 0) rungs.push({ rung: { retaken: ongoing.shell, retake: farm(state, at, copy), next: up.state.ladder.shell }, attempt: attempts.length + 1 });
      attempts.push(ended(ongoing, state));
      state = up.state;
      ongoing = begin(state, up.bought);
      deepest = deepestHeld(state);
      taken = new Map();
      note();
      continue;
    }
    const tended = tend(state, at);
    state = tended.state;
    if (tended.moved) {
      const hour = Math.floor(state.credited / 3600);
      fortMoves[hour] = (fortMoves[hour] ?? 0) + 1;
    }
    // What the honey could buy is counted as the player arrives at its purchases, before it buys.
    ongoing.afford.push(couldAfford(state));
    const buying = buyStrength(state, at);
    state = buying.state;
    buys.push(buying.bought);
    fallbacks += buying.fallbacks;
  }
  attempts.push(ended(ongoing, state));
  const credited = state.credited / 3600;
  const byHour = (counts: readonly number[]) => Array.from({ length: Math.ceil(credited) }, (_, i) => counts[i] ?? 0);
  const timeline = [...reached, ...events].sort((a, b) => a.hours - b.hours);
  const swarms = attempts.slice(1).map((a) => a.from);
  const all = stretches(timeline, credited, swarms);
  const longest = (a: Omit<Attempt, 'longest'>) => Math.max(0, ...all.filter((g) => g.from.hours >= a.from && g.to.hours <= a.to).map((g) => g.to.hours - g.from.hours));
  const fellIn = (i: number) => reached.find((m) => m.id === `${attempts[i]!.shell}-falls` && m.attempt === i);
  return {
    hours,
    credited,
    sessions,
    breathers,
    reached,
    events,
    gaps: findGaps(timeline, credited, swarms),
    buys,
    fallbacks,
    tendingChanged,
    changes: byHour(changes),
    honeyZero,
    ground,
    fortMoves: byHour(fortMoves),
    attempts: attempts.map((a) => ({ ...a, longest: longest(a) })),
    options,
    fell,
    achievements,
    farming: rungs.map(({ rung, attempt }) => {
      const fell = fellIn(attempt);
      const next = attempts[attempt]!;
      return { ...rung, taken: fell ? { jelly: next.bounty, hours: fell.hours - next.from } : null };
    }),
    state,
  };
}
