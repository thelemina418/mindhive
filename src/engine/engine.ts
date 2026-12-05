import { add, div, gt, min, mul, sub, ZERO, type Num } from './num';
import type { CellKey, Hive, Planet } from './hive';
import { move, place, placeSigil, remove, swap } from './placement';
import { hiveRates, type Producing } from './routing';
import { focusHoney } from './breakdown';
import { TUNING } from './tuning';
import { setTarget } from './target';
import { absorbing, autoTargeted, conquer, unabsorbed } from './conquest';
import { markSeen, reveal } from './grimoire';
import { archiveHabit, createHabit, reattune, renameHabit, restoreHabit, setIntention } from './habits';
import { answerHonesty, away, closeStretch, credit, elapsedSeconds, endFocus, endsAfter, holdsAway, holdsInStretch, join, pauseFocus } from './focus';
import { beginFocus, setPlan } from './plan';
import { breathe, breatherHoney, breatherSpirit, endBreather, skipBreather, takeBreather } from './breather';
import { fillStone, stoneFilled, stoneRate, stoneTotal } from './stone';
import { buySign } from './zodiac';
import { buyElement } from './elements';
import { found, swarm } from './swarm';
import { buyQueen } from './queen';
import { autoBuy, buyCheapestDecans } from './auto-buy';
import { autoSwarm, setAutoSwarm } from './auto-swarm';
import { seeFinale } from './finale';
import { seeOpening } from './opening';
import { buyDecan, revealDecans } from './decans';
import { permits } from './permits';
import { fulfil, setVow } from './vows';
import { carries, regrowing, regrown } from './vow-regrowth';
import type { Action } from './action';
import { sessionHabitPlanet } from './habit-lookups';
import { earn, type GameState, type Mode } from './state';

export * from './hive';
export { FIRST_SEED, generateHive, swarmHardening } from './generate';
export * from './catalogue';
export * from './routing';
export { focusHoney, honeyPerSecond, honeyBreakdown, type BreakdownRow, type HoneyBreakdown } from './breakdown';
export { purchased, purchaseGain, type Purchase } from './purchase-gain';
export * from './state';
export * from './action';
export * from './habit-lookups';
export type { ActivePath, AnchorContact, PathNeed } from './paths';
export { chokmahCell, pathNeed, touchingPairs, MALKUTH_RING, pathCells } from './paths';
export { isFree, placedCount, placedSigils, remaining, remainingSigils, sigilAllowance } from './placement';
export { reachesTarget, isTargetable, motesOf, type Mote } from './target';
export { canTarget, permits, waitsFor, type Intent, type Permit, type Wait } from './permits';
export { abyssDrawn, arcOf, arcReached, fillsStone, inRubedo, inTheAbyss, arcRules, isMapped, type ArcRules } from './arc';
export { abyssReached, goal, goalHint, GOAL_SANCTUMS, GOALS, pointLitMovedGoal, ringFallen, ringFallMovedGoal, rubedoHive, sanctumReached } from './goal';
export { cheapestQueenItem, isQueenItem, spendOnCheapestQueen, QUEEN_ITEMS, queenConquest, queenCost, queenEffect, queenMaxBuy, queenMultiplier, type QueenItemInfo } from './queen';
export { canSwarm, foundedHive, jellyGain, jellyProgress, nextJellyHoney, SWARM, type SwarmItem } from './swarm';
export { disclosure, type Disclosed } from './disclosure';
export { isWarded, wardsOf } from './vow-wards';
export { everyCellConquered, isVow, vowDef, vowJelly, vowSettable, vowsOn, VOWS, type VowDef, type VowHooks } from './vows';
export { regrowing } from './vow-regrowth';
export { arcReadout, fogReadout, JELLY_GATES, nextJellyGate, type ArcReadout, type JellyGate } from './readouts';
export { absorbedShare, divertedInto, nextAutoTarget, targetingIfDiverted, unabsorbed } from './conquest';
export { almanac, almanacNow, dayView, type Almanac, type AlmanacDay, type DayBlock, type DayView, type AlmanacHabit, type AlmanacRow, type AlmanacStats, type LocalDay } from './almanac';
export { CONCEPTS, ROUTES_ENTRY, grimoireEntries, grimoireSections, hasUnseen, reveal, type Concept, type Grimoire, type GrimoireEntry, type GrimoireSection } from './grimoire';
export { allowedPlanets, availableVarieties, levelProgress, levelThreshold, planetAllowance, planetLevel, varietyGrant, type LevelProgress, type VarietyGrant } from './levels';
export { attunablePlanets, breaksRules, habitsComply, isIntention, mayRestore, nameTaken, nextHabitId, practiceMayChange, reattunementOpen, unsealedPlanets } from './habits';
export { bankedFor, elapsedSeconds, isFocusLength, pastPlanSeconds, plannedBegin, plannedBreather, plannedEndReached, remainingSeconds, secondsToAnnouncedEnd, sessionBreather } from './focus';
export { changePlan, hourPlanet, hourPlanets, isNewHabit, planDraft, settlePlan, type NewHabit, type PlanChange, type PlanDraft, type PlanRefusal, type SettledPlan } from './plan';
export { breatherLength } from './breather';
export { autoSwarm, isThreshold, lastSwarmJelly } from './auto-swarm';
export { seeFinale, showsFinale } from './finale';
export { seeOpening, showsOpening } from './opening';
export { fillStone, intoTheStone, STAGES, stageSize, stoneOpen, stoneFilled, stoneMadeBy, stoneProgress, stoneRate, stoneStage, stoneTotal, type Stage, type StoneStage } from './stone';
export { multiplicatio, type Multiplicatio } from './multiplicatio';
export { dignityFactor, dignityPlanets, nextDignity, planetDignity, type DignityStep, type PlanetDignity } from './dignity';
export { planetStanding, type PlanetStanding } from './standing';
export { autoBuy, buyCheapest, buyCheapestDecans, cheapestElementLevels } from './auto-buy';
export { spiritForms } from './meeting';
export { hasSwarmed, stoneMade } from './progress';
export { planetRectification, planetRectified, rectifiedLevels, signRectified } from './rectified';
export { abyssGated, fallenShells, fallenSignShells, planetaryStanding, nextShell, SATURN_AVERSE, shellAt, shellName, SHELLS, SIGN_SHELLS, signShellAt, signShellName, type ShellPlanet } from './shells';
export { nextPoint, pointLit, pointsLit, SUPERNAL_POINTS, supernalThreshold, type SupernalPoint } from './supernals';
export { buyDecan, decanAffordable, decanCost, decanEffect, decanInfo, decanLevel, decanMaxBuy, DECANS, isDecan, type DecanInfo, type Shape } from './decans';
export { shapeCells, shapeMet } from './shapes';
export { initialState, newGame } from './initial';
export { buyElement, elementAffordable, elementCost, elementWorth, ELEMENT_LEVELS, isElementLevel, levelFor, maxElementBuy } from './elements';
export { affordableCounts, anySignAffordable, isSign, levelsOf, maxBuy, signAffordable, signCost, signInfo, signOpen, SIGNS, TRIPLICITY, zodiacAffordable, type Modality, type SignInfo } from './zodiac';

/**
 * Reveals what a changed state now shows: the vows a hive that has conquered
 * every cell it maps fulfils, all 36 decans (in an arc that reveals them),
 * then the Grimoire's concepts, which the first decan revealed may be one of.
 */
const settle = (state: GameState): GameState => reveal(revealDecans(fulfil(state)));

/** Applies one action, then reveals any decan and Grimoire concept the result shows; one that changes nothing, or that `permits` refuses now, returns the very same state. */
export const apply = (state: GameState, action: Action): GameState => settle(applyAction(state, action));

/** What `action` would change the honey/s in a focus session by (`focusHoney`): negative for a loss, zero if refused or no route changes. */
export const focusHoneyGain = (state: GameState, action: Action): Num => sub(focusHoney(apply(state, action)), focusHoney(state));

function applyAction(state: GameState, action: Action): GameState {
  if (permits(state, action) !== true) return state;
  switch (action.type) {
    case 'beginFocus':
      return begun(state, (s) => beginFocus(s, action.habit, action.minutes, action.at, action.hour));
    case 'setPlan':
      return setPlan(state, action);
    case 'endFocus':
      return honeyCredited(state, 'endFocus', action.at);
    case 'pause':
    case 'resume':
      return pauseFocus(state, action.type === 'pause');
    case 'dismiss':
      return { ...state, report: null };
    case 'answerHonesty':
      return action.working ? honeyCredited(state, 'working', action.at) : answerHonesty(state, false);
    case 'takeBreather':
      return begun(state, (s) => takeBreather(s, action.at));
    case 'skipBreather':
      return skipBreather(state);
    case 'endBreather':
      return honeyCredited(state, 'endBreather', action.at);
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
    case 'target':
      return layout(state, (h) => setTarget(h, action.cell));
    // One level, or with `max` as many as honey covers.
    case 'buyElement':
      return buyElement(state, action.element, action.max);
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
    case 'setVow':
      return setVow(state, action.vow, action.taken);
    // The standing settings: they buy, swarm and divert nothing themselves.
    case 'setAutoBuy':
      return state.autoBuy === action.on ? state : { ...state, autoBuy: action.on };
    case 'setAutoSwarm':
      return setAutoSwarm(state, action.setting);
    // Settings, allowed at any time: Overrun is read when the session would end.
    case 'setOverrun':
      return state.overrun === action.on ? state : { ...state, overrun: action.on };
    case 'setMute':
      return state.mute === action.on ? state : { ...state, mute: action.on };
    case 'setTithe':
      return state.tithe === action.tithe ? state : { ...state, tithe: action.tithe };
    // Leaving the finale: a click or any key while it shows.
    case 'seeFinale':
      return seeFinale(state);
    // Leaving the Opening: Begin or Enter while it shows. It starts no session.
    case 'seeOpening':
      return seeOpening(state);
  }
}

/**
 * Honey credited at `at`, the one transition for the three ways it happens:
 * a focus session's end (credited when it was visible), a breather's end, a
 * report answered Working. The ending first, then auto-swarm, then auto-buy
 * (on the new hive when it swarmed). Below `permits`: an end by the clock is
 * never refused, as time passing ends a session even in the bivouac.
 */
function honeyCredited(state: GameState, credit: 'endFocus' | 'endBreather' | 'working', at: number): GameState {
  const ended = credit === 'endFocus' ? endFocus(state, at) : credit === 'endBreather' ? endBreather(state, at) : answerHonesty(state, true);
  return autoBuy(autoSwarm(ended, at));
}

/**
 * Changes the layout (or the target), the hive choosing a target if it has
 * none. An illegal change returns the very same state.
 */
function layout(state: GameState, change: (hive: Hive) => Hive): GameState {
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

/**
 * `pass` for a step within which hidden time is all trusted or all held.
 * Bound by Regrowth (#195) every qliphah regrows as the hive produces, so the
 * target falls only at its net rate; hidden focus regrows when its held time
 * is applied (`applyHeld`), as its diversion is absorbed.
 */
function passWithin(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0)) return state;
  const held = mode === 'focus' && holdsAway(state);
  const rate = absorbing(state, mode);
  const at = unabsorbed(state);
  if (!at || !gt(rate, 0)) {
    const produced = produceThroughStones(state, seconds, mode);
    return held ? produced : { ...produced, absorbed: regrown(state, seconds).absorbed };
  }
  // Hidden focus is provisional: its diversion is held for the report, never
  // conquering mid-gap, so the layout holds until the report is answered.
  if (held) {
    const produced = produceThroughStones(state, seconds, mode);
    return hold(produced, heldCap(produced, at.key, at.left), mul(rate, seconds));
  }
  const net = sub(rate, regrowing(state, at.key));
  const until = gt(net, 0) ? div(at.left, net).toNumber() : Infinity;
  if (until > seconds) {
    const gained = mul(rate, seconds);
    const produced = produceThroughStones(state, seconds, mode);
    const { absorbed } = regrown(state, seconds, gained);
    // Only a focus session's own absorption counts towards its summary.
    if (mode !== 'focus') return { ...produced, absorbed };
    const s = produced.session;
    return { ...produced, absorbed, session: { ...s, diverted: add(s.diverted, gained) } };
  }
  // The resistance is met within the step: run up to that instant, conquer,
  // then run the rest with the new layout's rates.
  const reached = produceThroughStones(state, until, mode);
  const conquered = conquer({ ...reached, absorbed: regrown(state, until, mul(rate, until)).absorbed });
  const s = conquered.session;
  const unsealed = [...s.unsealed, ...conquered.unsealed.slice(state.unsealed.length)];
  const counted = mode === 'focus' ? { ...conquered, session: { ...s, diverted: ZERO, conquered: [...s.conquered, at.key], unsealed } } : conquered;
  return passWithin(counted, seconds - until, mode);
}

/**
 * The most diversion hidden focus may hold for the target `key`: what is left
 * of its resistance (`left`), plus, bound by Regrowth, what it regrows over the
 * held time, which is applied with it; none (null) once Regrowth is fulfilled,
 * as qi beyond a resistance carries into the next target (#195).
 */
function heldCap(state: GameState, key: CellKey, left: Num): Num | null {
  if (carries(state)) return null;
  const s = state.session;
  const seconds = holdsInStretch(state) ? s.stretch.awaySeconds : s.provisional.awaySeconds;
  return add(left, mul(regrowing(state, key), seconds));
}

/**
 * Adds `diverted` to the held diversion (the stretch's, in an untimed
 * session), capped at `cap` (none with null). Anything held beyond what is
 * left of the target's resistance when applied is absorbed by conquering (`absorb`).
 */
function hold(state: GameState, cap: Num | null, diverted: Num): GameState {
  const s = state.session;
  const capped = (n: Num): Num => (cap ? min(cap, n) : n);
  if (holdsInStretch(state)) {
    const held = capped(add(s.stretch.diverted, diverted));
    return { ...state, session: { ...s, stretch: { ...s.stretch, diverted: held } } };
  }
  const held = capped(add(s.provisional.diverted, diverted));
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
    return { ...honeyCredited(pass(state, left, mode), 'endBreather', end), clock: now };
  }
  if (mode !== 'focus') return { ...pass(state, seconds, mode), clock: now };
  const left = Math.max(0, endsAfter(state) - elapsedSeconds(state));
  if (seconds < left) return { ...pass(state, seconds, 'focus'), clock: now };
  const end = state.clock + left * 1000;
  return { ...honeyCredited(pass(state, left, 'focus'), 'endFocus', end), clock: now };
}
