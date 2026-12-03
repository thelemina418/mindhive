import { add, div, gt, min, mul, sub, ZERO, type Num } from './num';
import type { Hive, Planet } from './hive';
import { FIRST_SEED, generateHive } from './generate';
import { move, place, placeSigil, remove, swap } from './placement';
import { hiveRates, type Producing } from './routing';
import { TUNING } from './tuning';
import { setTarget, targetUnlocked } from './target';
import { absorbing, autoTargeted, conquer, unabsorbed } from './conquest';
import { markSeen, openingGrimoire, reveal } from './grimoire';
import { archiveHabit, createHabit, reattune, renameHabit, restoreHabit, setIntention } from './habits';
import { answerHonesty, away, beginFocus, closeStretch, credit, elapsedSeconds, endFocus, endsAfter, holdsAway, holdsInStretch, join, pauseFocus, setPlan } from './focus';
import { breathe, breatherHoney, breatherSpirit, endBreather, skipBreather, takeBreather } from './breather';
import { fillStone, stoneFilled, stoneRate, stoneTotal } from './stone';
import { buySign } from './zodiac';
import { found, swarm } from './swarm';
import { buyQueen } from './queen';
import { autoBuy, buyCheapestDecans } from './auto-buy';
import { autoSwarm, setAutoSwarm } from './auto-swarm';
import { seeFinale } from './finale';
import { seeOpening } from './opening';
import { buyDecan, revealDecans } from './decans';
import { earn, session, sessionHabitPlanet, type Action, type GameState, type Mode } from './state';

export * from './hive';
export { FIRST_SEED, generateHive, swarmHardening } from './generate';
export * from './catalogue';
export * from './routing';
export { honeyBreakdown, type BreakdownRow, type HoneyBreakdown } from './breakdown';
export * from './state';
export type { ActivePath } from './paths';
export { chokmahCell, endPlaced, touchingPairs, MALKUTH_RING, pathCells } from './paths';
export { isFree, placedCount, placedSigils, remaining, remainingSigils, sigilAllowance } from './placement';
export { reachesTarget, canTarget, isTargetable, motesOf, targetUnlocked, type Mote } from './target';
export { abyssDrawn, arcOf, arcReached, fillsStone, inRubedo, inTheAbyss, arcRules, isMapped, type ArcRules } from './arc';
export { abyssReached, goal, goalHint, GOAL_SANCTUMS, GOALS, pointLitMovedGoal, ringFallen, ringFallMovedGoal, rubedoHive, sanctumReached } from './goal';
export { cheapestQueenItem, isQueenItem, spendOnCheapestQueen, QUEEN_ITEMS, queenConquest, queenCost, queenEffect, queenMaxBuy, queenMultiplier, type QueenItemInfo } from './queen';
export { canSwarm, foundedHive, jellyGain, jellyProgress, nextJellyHoney, SWARM, type SwarmItem } from './swarm';
export { disclosure, type Disclosed } from './disclosure';
export { arcReadout, fogReadout, JELLY_GATES, nextJellyGate, type ArcReadout, type JellyGate } from './readouts';
export { absorbedShare, divertedInto, nextAutoTarget, unabsorbed } from './conquest';
export { almanac, almanacNow, dayView, type Almanac, type AlmanacDay, type DayBlock, type DayView, type AlmanacHabit, type AlmanacRow, type AlmanacStats, type LocalDay } from './almanac';
export { CONCEPTS, ROUTES_ENTRY, grimoireEntries, grimoireSections, hasUnseen, reveal, type Concept, type Grimoire, type GrimoireEntry, type GrimoireSection } from './grimoire';
export { allowedPlanets, availableVarieties, levelProgress, levelThreshold, planetAllowance, planetLevel, type LevelProgress } from './levels';
export { attunablePlanets, breaksRules, habitsComply, isIntention, mayRestore, nameTaken, nextHabitId, practiceMayChange, reattunementOpen, unsealedPlanets } from './habits';
export { bankedFor, elapsedSeconds, hourPlanet, hourPlanets, isFocusLength, isHourPlanet, planHour, pastPlanSeconds, plannedBegin, plannedBreather, plannedEndReached, remainingSeconds, secondsToAnnouncedEnd, sessionBreather, settledHour } from './focus';
export { breatherLength } from './breather';
export { autoSwarm, isThreshold, lastSwarmJelly } from './auto-swarm';
export { seeFinale, showsFinale } from './finale';
export { seeOpening, showsOpening } from './opening';
export { fillStone, intoTheStone, STAGES, stageSize, stoneOpen, stoneFilled, stoneMadeBy, stoneProgress, stoneRate, stoneStage, stoneTotal, type Stage, type StoneStage } from './stone';
export { multiplicatio, type Multiplicatio } from './multiplicatio';
export { dignityFactor, dignityPlanets, planetDignity, type PlanetDignity } from './dignity';
export { autoBuy, buyCheapest, buyCheapestDecans, cheapestOpenSigns } from './auto-buy';
export { spiritForms } from './meeting';
export { planetRectification, planetRectified, rectifiedLevels, signRectified } from './rectified';
export { abyssGated, fallenShells, fallenSignShells, planetaryStanding, nextShell, SATURN_AVERSE, shellAt, shellName, SHELLS, SIGN_SHELLS, signShellAt, signShellName, type ShellPlanet } from './shells';
export { nextPoint, pointLit, pointsLit, SUPERNAL_POINTS, supernalThreshold, type SupernalPoint } from './supernals';
export { buyDecan, decanAffordable, decanCost, decanEffect, decanInfo, decanLevel, decanMaxBuy, DECANS, isDecan, type DecanInfo, type Shape } from './decans';
export { shapeCells, shapeMet } from './shapes';
export { affordableCounts, anySignAffordable, elementBonus, isSign, levelsOf, maxBuy, rulerMultiplier, signAffordable, signCost, signInfo, signOpen, SIGNS, type SignInfo } from './zodiac';

/**
 * A new game as the host starts it (#85): the first hive laid out from `seed`,
 * with the Opening still to show before the first screen. The host picks a
 * fresh seed; tests use fixed ones.
 */
export const newGame = (seed: number = FIRST_SEED): GameState => ({ ...initialState(seed), openingSeen: false });

/**
 * The first screen of a new game, its first hive laid out from `seed` and the
 * Opening already left (see `newGame`). Tests and the pace runner start here.
 */
export function initialState(seed: number = FIRST_SEED): GameState {
  // Revealed at once: the first screen may already show concepts (a locked qliphah).
  return reveal({
    seed,
    swarms: 0,
    honey: ZERO,
    hiveHoney: ZERO,
    royalJelly: ZERO,
    tide: ZERO,
    hive: generateHive(seed, 0),
    absorbed: {},
    unsealed: [],
    session: session('tending', null),
    credited: 0,
    planetTime: {},
    dignity: {},
    visible: true,
    honesty: null,
    clock: null,
    habits: [],
    habitCount: 0,
    plan: { habit: null, hour: null, length: null },
    report: null,
    history: [],
    banked: null,
    breather: null,
    intentions: {},
    grimoire: openingGrimoire(),
    zodiac: {},
    queen: {},
    autoBuy: true,
    decans: {},
    revealedDecans: [],
    abyssCrossed: false,
    autoSwarm: { on: false, threshold: null },
    overrun: true,
    mute: false,
    stone: ZERO,
    stonesMade: 0,
    finaleSeen: false,
    openingSeen: true,
    tithe: 'Light',
    bivouac: false,
    heldSinceBivouac: [],
    reattunement: false,
  });
}

/**
 * Reveals what a changed state now shows: all 36 decans
 * (in an arc that reveals them), then the Grimoire's concepts, which the
 * first decan revealed may be one of.
 */
const settle = (state: GameState): GameState => reveal(revealDecans(state));

/**
 * Applies one action, then reveals any decan and Grimoire concept the result shows.
 * An action that changes nothing returns the very same state; each is a
 * no-op when illegal.
 */
export const apply = (state: GameState, action: Action): GameState => settle(applyAction(state, action));

/**
 * Whether each action is allowed in the bivouac (spec 13, ADR 0010). The rule:
 * the bivouac allows the Queen row, founding the hive, and what touches neither
 * the hive waiting to be founded nor a session (habits, settings, the tab, the
 * Grimoire and the plates). Everything else is refused, so no session or
 * breather begins and that hive is neither laid out nor bought for.
 *
 * `setPlan` is refused too: the Plan is what Begin focus starts, written only
 * from the Begin focus sheet, and no session begins until the hive is founded,
 * so the Plan stays as the player left it in tending.
 *
 * A `Record` over every action type, so a new action does not compile until it
 * is given a place here.
 */
const IN_THE_BIVOUAC: Readonly<Record<Action['type'], boolean>> = {
  found: true,
  buyQueen: true,
  markSeen: true,
  createHabit: true,
  renameHabit: true,
  reattune: true,
  setIntention: true,
  archiveHabit: true,
  restoreHabit: true,
  hide: true,
  show: true,
  dismiss: true,
  setAutoBuy: true,
  setAutoSwarm: true,
  setOverrun: true,
  setMute: true,
  setTithe: true,
  seeFinale: true,
  seeOpening: true,
  setPlan: false,
  beginFocus: false,
  endFocus: false,
  pause: false,
  resume: false,
  answerHonesty: false,
  takeBreather: false,
  skipBreather: false,
  endBreather: false,
  place: false,
  placeSigil: false,
  move: false,
  swap: false,
  remove: false,
  target: false,
  buySign: false,
  buyDecan: false,
  buyCheapestDecans: false,
  swarm: false,
};

function applyAction(state: GameState, action: Action): GameState {
  if (state.bivouac && !IN_THE_BIVOUAC[action.type]) return state;
  switch (action.type) {
    case 'beginFocus':
      return begun(state, (s) => beginFocus(s, action.habit, action.minutes, action.at, action.hour));
    case 'setPlan':
      return setPlan(state, action.habit, action.length, action.hour);
    // Honey credited (a visible session's end, Working, a breather's end) may
    // auto-swarm, then is auto-bought.
    case 'endFocus':
      return autoSwarmThenBuy(endFocus(state, action.at), action.at);
    case 'pause':
    case 'resume':
      return pauseFocus(state, action.type === 'pause');
    case 'dismiss':
      return state.report && !state.honesty ? { ...state, report: null } : state;
    case 'answerHonesty':
      return action.working ? autoSwarmThenBuy(answerHonesty(state, true), action.at) : answerHonesty(state, false);
    case 'takeBreather':
      return begun(state, (s) => takeBreather(s, action.at));
    case 'skipBreather':
      return skipBreather(state);
    case 'endBreather':
      return autoSwarmThenBuy(endBreather(state, action.at), action.at);
    case 'markSeen':
      return markSeen(state, action.concept);
    case 'createHabit':
      return createHabit(state, action.name, action.planet);
    case 'renameHabit':
      return renameHabit(state, action.habit, action.name);
    case 'reattune':
      return reattune(state, action.habit, action.planet);
    case 'setIntention':
      return setIntention(state, action.habit, action.minutes);
    case 'archiveHabit':
      return archiveHabit(state, action.habit);
    case 'restoreHabit':
      return restoreHabit(state, action.habit);
    case 'hide':
      return { ...state, visible: false };
    // Showing the tab closes an untimed session's hidden stretch, judged by its length.
    case 'show':
      return closeStretch({ ...state, visible: true });
    case 'place':
      return layout(state, () => place(state, action.variety, action.cell));
    case 'placeSigil':
      return layout(state, (h) => placeSigil(h, action.sigil, action.cell));
    case 'move':
      return layout(state, (h) => move(h, action.from, action.to));
    case 'swap':
      return layout(state, (h) => swap(h, action.a, action.b));
    case 'remove':
      return layout(state, (h) => remove(h, action.cell));
    // The target lives on the hive, so it is locked outside tending like the
    // layout, and while a report is owed, so held diversion reaches its target.
    case 'target':
      return targetUnlocked(state) ? layout(state, (h) => setTarget(h, action.cell)) : state;
    // One level, or with `max` as many as honey covers.
    case 'buySign':
      return buySign(state, action.sign, action.max);
    case 'buyDecan':
      return buyDecan(state, action.decan, action.max);
    case 'buyQueen':
      return buyQueen(state, action.item, action.max);
    // The pace players' decan buying: cheapest first until none is affordable.
    case 'buyCheapestDecans':
      return buyCheapestDecans(state);
    case 'swarm':
      return swarm(state, action.at);
    case 'found':
      return found(state);
    // A setting, so allowed at any time; it buys nothing itself.
    case 'setAutoBuy':
      return state.autoBuy === action.on ? state : { ...state, autoBuy: action.on };
    // A setting, but tending only; it swarms nothing itself.
    case 'setAutoSwarm':
      return setAutoSwarm(state, action.setting);
    // Settings, allowed at any time: Overrun is read when the session would end.
    case 'setOverrun':
      return state.overrun === action.on ? state : { ...state, overrun: action.on };
    case 'setMute':
      return state.mute === action.on ? state : { ...state, mute: action.on };
    // A setting, but locked like the target: tending only, never with a report owed.
    case 'setTithe':
      return !targetUnlocked(state) || state.tithe === action.tithe ? state : { ...state, tithe: action.tithe };
    // Leaving the finale: a click or any key while it shows.
    case 'seeFinale':
      return seeFinale(state);
    // Leaving the Opening: Begin or Enter while it shows. It starts no session.
    case 'seeOpening':
      return seeOpening(state);
  }
}

/**
 * What follows honey credited at `at` (a visible session's end, a breather's
 * end, a report answered Working): auto-swarm, then auto-buy, on the new hive
 * when it swarmed.
 */
const autoSwarmThenBuy = (state: GameState, at: number): GameState => autoBuy(autoSwarm(state, at));

/**
 * Changes the layout, only while tending (placement is locked in focus and
 * breathers). An illegal change returns the very same state.
 */
function layout(state: GameState, change: (hive: Hive) => Hive): GameState {
  if (state.session.mode !== 'tending') return state;
  const hive = change(state.hive);
  return hive === state.hive ? state : withTarget({ ...state, hive });
}

/**
 * Begins focus or a breather with `begin`, the hive first choosing a target
 * if it has none (`withTarget`). Refused, the very same state.
 */
function begun(state: GameState, begin: (state: GameState) => GameState): GameState {
  const targeted = withTarget(state);
  const started = begin(targeted);
  return started === targeted ? state : started;
}

/**
 * The hive always has a target (spec 16): with none, it chooses the
 * qliphah `nextAutoTarget` names, if any. A target already set stays.
 */
function withTarget(state: GameState): GameState {
  if (state.hive.target) return state;
  const hive = autoTargeted(state);
  return hive ? { ...state, hive } : state;
}

/**
 * Passes `seconds` of wall-clock time in `mode`, making the hive's honey/s and
 * Tide/s (`hiveRates` for the mode, cached per layout). A breather runs the
 * hive ×`TUNING.breather` and fixes no Tide; tending produces nothing. Visible
 * focus is trusted: produced and credited (to the session habit's planet too)
 * at once. Hidden focus is provisional: its time, honey, Tide and diversion are
 * held for the honesty report. A breather is trusted production but credits no time; a
 * running one also releases its Tide (see `breathe`). Zero, negative or
 * non-finite `seconds` change nothing, so credited time can never fall.
 */
export const advance = (state: GameState, seconds: number, mode: Mode): GameState => settle(pass(state, seconds, mode));

function pass(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0) || !Number.isFinite(seconds)) return state;
  // Hidden time before a planned session's plan is trusted and after it held, so a step across the plan is split there.
  const toPlan = state.session.minutes === null ? 0 : state.session.minutes * 60 - elapsedSeconds(state);
  if (mode === 'focus' && state.session.mode === 'focus' && !state.visible && toPlan > 0 && seconds > toPlan) {
    return pass(passWithin(state, toPlan, mode), seconds - toPlan, mode);
  }
  return passWithin(state, seconds, mode);
}

/** `pass` for a step within which hidden time is all trusted or all held. */
function passWithin(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0)) return state;
  const rate = absorbing(state, mode);
  const at = unabsorbed(state);
  if (!at || !gt(rate, 0)) return produceThroughStones(state, seconds, mode);
  // Hidden focus is provisional: its diversion is held for the report, never
  // conquering mid-gap, so the layout holds until the report is answered.
  if (mode === 'focus' && holdsAway(state)) return hold(produceThroughStones(state, seconds, mode), at.left, mul(rate, seconds));
  const until = div(at.left, rate).toNumber();
  if (until > seconds) {
    const gained = mul(rate, seconds);
    const produced = produceThroughStones(state, seconds, mode);
    const absorbed = { ...state.absorbed, [at.key]: add(state.absorbed[at.key] ?? ZERO, gained) };
    // Only a focus session's own absorption counts towards its summary.
    if (mode !== 'focus') return { ...produced, absorbed };
    const s = produced.session;
    return { ...produced, absorbed, session: { ...s, diverted: add(s.diverted, gained) } };
  }
  // The resistance is met within the step: run up to that instant, conquer,
  // then run the rest with the new layout's rates.
  const conquered = conquer(produceThroughStones(state, until, mode));
  const s = conquered.session;
  const unsealed = [...s.unsealed, ...conquered.unsealed.slice(state.unsealed.length)];
  const counted = mode === 'focus' ? { ...conquered, session: { ...s, diverted: ZERO, conquered: [...s.conquered, at.key], unsealed } } : conquered;
  return passWithin(counted, seconds - until, mode);
}

/**
 * Adds `diverted` to the held diversion (the stretch's, in an untimed
 * session), capped at the target's remaining resistance `left`. Anything
 * held beyond it when applied is absorbed by conquering (`absorb`).
 */
function hold(state: GameState, left: Num, diverted: Num): GameState {
  const s = state.session;
  if (holdsInStretch(state)) {
    const held = min(left, add(s.stretch.diverted, diverted));
    return { ...state, session: { ...s, stretch: { ...s.stretch, diverted: held } } };
  }
  const held = min(left, add(s.provisional.diverted, diverted));
  return { ...state, session: { ...s, provisional: { ...s.provisional, diverted: held } } };
}

/**
 * Runs the hive's production for `seconds` (> 0, or nothing) in a producing
 * `mode`; absorption is `pass`'s. A Stone made within the step raises every
 * rate (Multiplicatio, #54), so trusted time runs up to that instant, then
 * the rest at the new rates. Each Stone takes longer than the last, so a long
 * advance splits only a few times.
 */
function produceThroughStones(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0)) return state;
  if (mode === 'breather' || !holdsAway(state)) {
    const rate = mode === 'breather' ? mul(stoneRate(state, 'breather'), TUNING.breather) : stoneRate(state, mode);
    const until = gt(rate, 0) ? div(sub(stoneTotal(state.stonesMade), state.stone), rate).toNumber() : Infinity;
    if (until < seconds) {
      const made = produceAtCurrentRates(state, until, mode);
      // Rounding may leave the Stone a hair short: then the whole step runs at the old rates, as before.
      if (made.stonesMade > state.stonesMade) return produceThroughStones(made, seconds - until, mode);
    }
  }
  return produceAtCurrentRates(state, seconds, mode);
}

/** `produceThroughStones` without the split: the hive's production for `seconds` at the rates of `state` throughout. */
function produceAtCurrentRates(state: GameState, seconds: number, mode: Producing): GameState {
  if (!(seconds > 0)) return state;
  if (mode === 'breather') {
    if (state.session.mode === 'breather' && state.breather) return breathe(state, state.breather, seconds);
    // Outside a running breather (pace runs, previews): the hive at ×2, nothing released.
    return fillStone(earn(state, breatherHoney(state, seconds)), breatherSpirit(state, seconds));
  }
  const rates = hiveRates(state, mode);
  const made = mul(rates.honey, seconds);
  const fixed = mul(rates.tide, seconds);
  // In Rubedo the Spirit at the Heart fills the Stone, held like honey in hidden focus (#52).
  const spirit = mul(stoneRate(state, mode), seconds);
  const s = state.session;
  // The Hour levels (ADR 0012); the habit's planet builds Dignity, joined as the time settles.
  const hour: Planet | null = s.hour;
  if (holdsAway(state)) {
    const held = away(seconds, made, fixed, hour, spirit, sessionHabitPlanet(state));
    if (holdsInStretch(state)) return { ...state, session: { ...s, stretch: join(s.stretch, held) } };
    return { ...state, session: { ...s, provisional: join(s.provisional, held) } };
  }
  const produced = fillStone({ ...earn(state, made), tide: add(state.tide, fixed) }, spirit);
  const stone = s.stone + stoneFilled(state, produced);
  return credit({ ...produced, session: { ...s, trusted: s.trusted + seconds, made: add(s.made, made), stone } }, seconds, hour ? { [hour]: seconds } : {});
}

/**
 * Brings the state up to wall-clock `now` (ms): the gap since `clock` passes
 * through `advance` in the session's mode, classified by the presence at the
 * start of the gap (visible is trusted, hidden focus is provisional). A focus
 * gap that reaches the planned end is split there: focus up to that instant,
 * the session ended at it (as `endFocus` does), then tending for the rest, so
 * one big gap gives the same result as many small ones. A breather's gap is
 * split the same way at its end, so it ends by itself while the app is closed.
 * A paused session passes no time at all. With no clock yet it only starts
 * one; it never runs the clock backwards.
 */
export const advanceTo = (state: GameState, now: number): GameState => settle(passTo(state, now));

function passTo(state: GameState, now: number): GameState {
  if (state.clock === null) return { ...state, clock: now };
  if (!(now > state.clock)) return state;
  const seconds = (now - state.clock) / 1000;
  // A paused focus session passes time as tending does: it makes nothing.
  const mode = state.session.paused ? 'tending' : state.session.mode;
  if (mode === 'breather' && state.breather) {
    const left = state.breather.length - state.breather.elapsed;
    // Compared in ms, as `now` is given: a fractional length (a Resh bonus)
    // need not survive the round trip through seconds, and would never end.
    if (now < state.clock + left * 1000) return { ...pass(state, seconds, mode), clock: now };
    const end = state.clock + left * 1000;
    return { ...autoSwarmThenBuy(endBreather(pass(state, left, mode), end), end), clock: now };
  }
  if (mode !== 'focus') return { ...pass(state, seconds, mode), clock: now };
  const left = Math.max(0, endsAfter(state) - elapsedSeconds(state));
  if (seconds < left) return { ...pass(state, seconds, 'focus'), clock: now };
  const end = state.clock + left * 1000;
  const ended = autoSwarmThenBuy(endFocus(pass(state, left, 'focus'), end), end);
  return { ...ended, clock: now };
}
