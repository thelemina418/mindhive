/**
 * The engine's one door: `apply` for actions, `advance` and `advanceTo` for
 * time. The engine is pure: it never reads a clock, and is handed every time.
 */
import { archiveHabit, createHabit, reattuneHabit, renameHabit, restoreHabit, setIntention } from './habits';
import { answerHonesty, away, closeStretch, creditAndPlay, elapsedSeconds, endFocus, endsAfter, holdsAway, holdsInStretch, join, levelledPlanet, pauseFocus } from './focus';
import { beginFocus, setPlan } from './plan';
import { breathe, endBreather, skipBreather, takeBreather } from './breather';
import { permits } from './permits';
import { seeOpening } from './opening';
import { seeCarried } from './carried';
import { seeBeganAgain } from './began-again';
import { noteConcepts, readEntry } from './grimoire';
import { play } from './play';
import { setAim } from './orders';
import { moveBees, setOnlyUsable, setCastes, setFirst, setWant } from './caste-mix';
import { setBeeline } from './beeline';
import { moveBuilding, place, takeDown, unpaidStandsDown } from './placement';
import { buyLevel, buyPropolis } from './buying';
import { orderLevel, unorderLevel } from './build-up';
import { setTraining, train } from './champions';
import { setKeep } from './walls';
import { raiseComb } from './combs';
import { liftTalisman, moveTalisman, placeTalisman } from './talismans';
import { pickBlessing } from './virtues';
export { alarm, alarmTop, alarmReadout, huskTakesOn, frontWalls, keepReadout, mayKeep, scaffoldNow, showsWalls, wallsCapNow, type AlarmReadout, type FrontWalls } from './walls';
export { DISCLOSED, disclosedNow, HEKATE_LINES, HEKATE_TOPICS, hekateLines, type Disclosed, type HekateLine, type HekateTable, type HekateTopic } from './disclosure';
import { scout, swarm } from './swarm';
import { setKit } from './kit';
import { buyPower } from './queen';
import { setAsideVow, takeVow } from './vows';
import type { Action } from './action';
import type { GameState, Mode } from './state';

export * from './planets';
export * from './state';
export * from './action';
export * from './habit-lookups';
export { TUNING } from './tuning';
export { axialOf, neighbours, depthOf, distance, fullShellHold, HEART, heartOf, hexDistance, keyOf, layOut, mapCells, type Cell, type Place, type ShellMap, type Side, type Yield } from './map';
export { groundOf, isShellId, LAST_NAMED, ladderTo, PROPYLAIA_ID, PROPYLAIA_PLACE, SHELLS, shellAt, shellById, shellOf, type NamedShellId, type NumberedShellId, type Shell, type ShellId } from './shells';
export { toSeed } from './rng';
export { isShare, ordersReadout, SHARE_STEP } from './orders';
export { aimInEffect, beelineGoesOn, beelineInEffect, beelineNext, beelineReadout, beelineStart, byBeeline, isChain, mayBeeline, nextOf, scattered, shortestBeeline, showsBeeline } from './beeline';
export { propolis, buildingLevel, buildingsReadout, copyPrice, heldBy, kindsHeld, levelsOf, propolisOf, propolisOn, propolisUsed, propolisWord, showsBuildings, siteLine, siteWaits, topLevel, type KindItem } from './buildings';
export { championPrice, championsReadout, mayTrain, showsChampions } from './champions';
export { championEdges, championPost, championPostNow, championsAtWork, type Closed } from './champion-post';
export { levelNeed, levelRows, mayOrderLevel, nextLevelCost, mayUnorderLevel, type LevelRow } from './build-up';
export { mayMove, mayPlace, placedAs } from './placement';
export { bees, buildersNow, cellHoneyRate, harvestOrderOf, hatchingNow, honeyRate, layingNow, nursedNow, nursesHatching, posts, shellRecoveryOn, strikePlanOf, strikes, warmth, type Bees, type Post } from './hive';
export { casteReadout, cellRoom, edgesOf, mayMoveBees, mayWant, room, showsNurses, wantOf, wholeBees, type CasteReadout, type Room } from './caste-mix';
export { nextBee, type NextBee } from './next-bee';
export { combAsksOn, combLine, combOf, combsHeld, heldDeposit, mayRaiseComb } from './combs';
export { areaOf, liftTalisman, mayArmTalisman, talismanEffect, talismanRule, mayLiftTalisman, mayMoveTalisman, mayPlaceTalisman, talismanPoints, talismanReadout, talismansInHand, talismansAt, talismansOn, talismanOnTop, type TalismanReadout } from './talismans';
export { combAsks, combHoney, combRoom } from './comb-levels';
export { dreaming, picked, regnumMilestone, sunHabitSeconds, VIRTUES, virtueLine, virtueOfShell, virtueRank, virtueReadout, virtuesOf, type VirtueId, type VirtueReadout, type Virtues } from './virtues';
export { NO_PATHS, PATHS, pathLine, pathOpen, pathReadout, pathsOf, type PathId, type PathReadout, type Paths } from './paths';
export { levelIn, TOP_LEVEL, warmthAt, warmthOf, type Warmth } from './warmth';
export { byKey, fallen, fallsIn, front, frontWord, hiveFront, hiveFrontOf, notches, shellRecovery, type FrontWord } from './front';
export { strikeOrder, strikePlan, struckIn, type Sights, type Edge, type FrontStrike, type StrikePlan } from './strike';
export { edgeCap, demonAt, demonsOf, demonSites, demonsFilled, buerOf, type DemonKind, type DemonSite } from './demons';
export { REACHING, chilledBy, thinnedBy, robbedBy, thrownBy, sendersOf, wallsCapOn, type Sender } from './demon-rules';
export { demonReading, demonReadings, type DemonReading } from './demon-readouts';
export { levelsNow } from './talisman-rules';
export { affects, attackers, related } from './affects';
export { permits, waitsFor, type Intent, type Permit, type Wait } from './permits';
export { almanac, almanacNow, dayView, type Almanac, type AlmanacDay, type AlmanacHabit, type AlmanacRow, type AlmanacStats, type DayBlock, type DayView, type LocalDay } from './almanac';
export { levelOf, levelProgress, levelThreshold, planetLevel, type LevelProgress } from './levels';
export { gather, grantableKinds, grantName, isPropolis, optionsHeld, planetReadout, showsPlanets, type Grant, type OptionsHeld, type Option, type PlanetReadout } from './options';
export { blessing, somniumBlessing, BLESSING_EFFECT, breatherRate, huskPace, ownPlanet } from './blessings';
export { ACHIEVEMENT_NAME, achievementFactor, achievementReadout, achievementsHeld, type AchievementId, type AchievementReadout, type AchievementRow, type Rate } from './achievements';
export { attunablePlanets, attuningTo, isIntention, mayReattune, mayRestore, nameTaken, nextHabitId } from './habits';
export { bankedFor, elapsedSeconds, pastPlanSeconds, plannedBegin, plannedBreather, plannedEndReached, remainingSeconds, secondsToAnnouncedEnd, sessionBreather } from './focus';
export { isFocusLength, isNewHabit, planDraft, settlePlan, type NewHabit, type PlanChange, type PlanDraft, type PlanRefusal, type SettledPlan } from './plan';
export { breatherLength } from './breather';
export { stepShare } from './play';
export { heldGround, returnReport, reportStart, toHeart, type ReportLine, type ReportLineKind } from './report';
export { sessionCells, sessionFall, sessionRun, sessionTicks } from './session-view';
export { NO_TALLY, type Tally } from './tally';
export { goal } from './goal';
export { bounty, bountyNow, completed, completionPays, defeatsOf, opens, paid, showsJelly } from './ladder';
export { arrive, begin, maySwarm, mayScout, nextSeed, nextUp, scouted, showsSwarm, swarm, swarmAsks, swarmLine, swarmsTo } from './swarm';
export { highestNumberedOpen, ladderReadout, shellReadout, type ShellReadout } from './tree';
export { KIT_MOST, kitCost, kitKinds, kitLanding, kitReadout, maySetKit, startingPropolis } from './kit';
export { reliquariesNow, reliquariesOf, reliquaryAt, reliquaryCount, reliquaryHoney, reliquaryJelly, reliquaryLine } from './reliquaries';
export { queenReadout, type PowerReadout } from './queen-readout';
export { fromNext, MOST_LEVELS, OFFERED, POWER_NAMES } from './queen';
export { isVowId, roman, showsVows, vowAlarm, vowBrood, vowFulfilled, vowLevel, vowLevels, vowOpen, vowReadout, vowsTaken, type VowReadout } from './vows';
export { builderWork, factorAt, honeyPerWorker, levelPrice, levelsCovered, levelsPrice, strengthFactor, strikePerSoldier, waxPerWorker } from './strength';
export { alarmOf, byWax, chandleryLevels, huskEvery, huskTakes, layRate, scaffoldPrice, startToHer, struckWalls, takenWalls, wallsCap, wallsFull, wallsKept, wallsOn, type Laying } from './husks';
export { perBee } from './per-bee';
export { kindsOffered, mayBuyLevel, SEVERAL, showsStrength, strengthReadout, type LevelReadout, type Levels, type Per, type StrengthReadout } from './buying';
export { wholeMinutes } from './minutes';
export { seeOpening, showsOpening } from './opening';
export { carriedDeedsOn, carriedLines, carriedOn, carriedReadout, seeCarried, showsCarried, type CarriedPlate } from './carried';
export { beganAgainLines, showsBeganAgain } from './began-again';
export { byLaterShell, CONCEPTS, FLAGGED, grimoireEntries, hasUnseen, NO_GRIMOIRE, type Concept, type Flagged, type Grimoire, type GrimoireEntry, type LaterShell } from './grimoire';

/**
 * Applies one action. An action that changes nothing returns the very same
 * state, as does one `permits` does not allow now.
 */
export function apply(state: GameState, action: Action): GameState {
  if (permits(state, action) !== true) return state;
  switch (action.type) {
    case 'beginFocus':
      return beginFocus(state, action.habit, action.minutes, action.at);
    case 'setPlan':
      return setPlan(state, action);
    case 'endFocus':
      return endFocus(state, action.at);
    case 'pause':
    case 'resume':
      return pauseFocus(state, action.type === 'pause');
    case 'dismiss':
      return { ...state, report: null };
    case 'answerHonesty':
      return answerHonesty(state, action.working);
    case 'takeBreather':
      return takeBreather(state, action.at);
    case 'skipBreather':
      return skipBreather(state);
    case 'endBreather':
      return endBreather(state, action.at);
    case 'createHabit':
      return createHabit(state, action.name, action.planet);
    case 'renameHabit':
      return renameHabit(state, action.habit, action.name);
    case 'setIntention':
      return setIntention(state, action.habit, action.minutes);
    case 'archiveHabit':
      return archiveHabit(state, action.habit);
    case 'restoreHabit':
      return restoreHabit(state, action.habit);
    case 'reattuneHabit':
      return reattuneHabit(state, action.habit, action.planet);
    case 'hide':
      return { ...state, visible: false };
    // Showing the tab closes an untimed session's hidden stretch, judged by its length.
    case 'show':
      return closeStretch({ ...state, visible: true });
    // Settings, allowed at any time: Overrun is read when the session would end.
    case 'setOverrun':
      return state.overrun === action.on ? state : { ...state, overrun: action.on };
    case 'setMute':
      return state.mute === action.on ? state : { ...state, mute: action.on };
    case 'setSheet':
      return state.sheet === action.sheet ? state : { ...state, sheet: action.sheet };
    case 'seeOpening':
      return seeOpening(state);
    case 'seeCarried':
      return seeCarried(state);
    case 'seeBeganAgain':
      return seeBeganAgain(state);
    case 'readEntry':
      return readEntry(state, action.concept);
    case 'setCastes':
      return setCastes(state, action.soldiers);
    case 'setOnlyUsable':
      return setOnlyUsable(state, action.onlyUsable);
    case 'setWant':
      return setWant(state, action.caste, action.want);
    case 'setFirst':
      return setFirst(state, action.caste);
    case 'moveBees':
      return moveBees(state, action.caste, action.bees);
    case 'setAim':
      return setAim(state, action.aim);
    case 'setBeeline':
      return setBeeline(state, action.beeline);
    case 'place':
      return place(state, action.kind, action.cell);
    case 'moveBuilding':
      return moveBuilding(state, action.from, action.to);
    case 'takeDown':
      return takeDown(state, action.cell);
    case 'orderLevel':
      return orderLevel(state, action.cell);
    case 'unorderLevel':
      return unorderLevel(state, action.cell);
    case 'raiseComb':
      return raiseComb(state, action.cell);
    case 'placeTalisman':
      return placeTalisman(state, action.planet, action.cell, action.points);
    case 'moveTalisman':
      return unpaidStandsDown(moveTalisman(state, action.planet, action.from, action.to, action.points), action.from);
    case 'liftTalisman':
      return unpaidStandsDown(liftTalisman(state, action.planet, action.cell, action.points), action.cell);
    case 'pickBlessing':
      return pickBlessing(state, action.planet, action.picked);
    case 'setTraining':
      return setTraining(state, action.on);
    case 'setKeep':
      return setKeep(state, action.keep);
    case 'train':
      return train(state);
    case 'buyLevel':
      return buyLevel(state, action.kind, action.levels);
    case 'buyPropolis':
      return buyPropolis(state);
    case 'swarm':
      return swarm(state);
    case 'scout':
      return scout(state, action.shell);
    case 'setKit':
      return setKit(state, action.kinds);
    case 'buyPower':
      return buyPower(state, action.power);
    case 'takeVow':
      return takeVow(state, action.vow, action.level);
    case 'setAsideVow':
      return setAsideVow(state, action.vow);
  }
}

/**
 * Passes `seconds` of time in `mode`. Tending changes nothing: the hive is
 * frozen. Visible focus is trusted: credited (to the habit's planet too) and
 * played at once. Hidden focus past the plan is held for the honesty report,
 * neither credited nor played. A breather plays the hive faster and credits
 * no time. Zero, negative or non-finite `seconds` change nothing, so credited
 * time can never fall. The Grimoire's flags are recorded as in `advanceTo`.
 */
export const advance = (state: GameState, seconds: number, mode: Mode): GameState => noteConcepts(pass(state, seconds, mode));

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
  if (mode === 'breather') return state.session.mode === 'breather' ? breathe(state, seconds) : play(state, seconds);
  const s = state.session;
  const planet = levelledPlanet(state, s.habit);
  if (mode === 'focus' && holdsAway(state)) {
    const held = away(seconds, planet);
    if (holdsInStretch(state)) return { ...state, session: { ...s, stretch: join(s.stretch, held) } };
    return { ...state, session: { ...s, provisional: join(s.provisional, held) } };
  }
  const played = creditAndPlay(state, seconds, planet ? { [planet]: seconds } : {});
  return s.mode === 'focus' ? { ...played, session: { ...played.session, trusted: s.trusted + seconds } } : played;
}

/**
 * Brings the state up to wall-clock `now` (ms): the gap since `clock` passes
 * through `advance` in the session's mode, classified by the presence at the
 * start of the gap (visible is trusted, hidden focus may be held). A focus
 * gap that reaches the session's end is split there: focus up to that
 * instant, the session ended at it, then tending for the rest, so one big gap
 * gives the same result as many small ones. A breather's gap is split the
 * same way at its end, so it ends by itself while the app is closed. A paused
 * session passes no time at all. With no clock yet it only starts one; it
 * never runs the clock backwards. The Grimoire's flagged concepts that
 * appear by then are recorded (`noteConcepts`): play is untouched.
 */
export const advanceTo = (state: GameState, now: number): GameState => noteConcepts(bringTo(state, now));

/** `advanceTo` without the Grimoire's flags. */
function bringTo(state: GameState, now: number): GameState {
  if (state.clock === null) return { ...state, clock: now };
  if (!(now > state.clock)) return state;
  const seconds = (now - state.clock) / 1000;
  // A paused focus session passes time as tending does.
  const mode = state.session.paused ? 'tending' : state.session.mode;
  if (mode === 'breather' && state.breather) {
    const left = state.breather.length - state.breather.elapsed;
    // Compared in ms, as `now` is given.
    if (now < state.clock + left * 1000) return { ...pass(state, seconds, mode), clock: now };
    const end = state.clock + left * 1000;
    return { ...endBreather(pass(state, left, mode), end), clock: now };
  }
  if (mode !== 'focus') return { ...pass(state, seconds, mode), clock: now };
  const left = Math.max(0, endsAfter(state) - elapsedSeconds(state));
  if (seconds < left) return { ...pass(state, seconds, 'focus'), clock: now };
  const end = state.clock + left * 1000;
  return { ...endFocus(pass(state, left, 'focus'), end), clock: now };
}

