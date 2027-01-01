/**
 * The engine's one door: `apply` for actions, `advance` and `advanceTo` for
 * time. The engine is pure: it never reads a clock, and is handed every time.
 */
import { archiveHabit, createHabit, moveHabit, renameHabit, restoreHabit, setIntention, setLabel, setOwnLine } from './habits';
import { answerHonesty, away, closeStretch, creditAndPlay, elapsedSeconds, endFocus, endsAfter, holdsAway, holdsInStretch, join, levelledPlanet, pauseFocus } from './focus';
import { beginFocus, setPlan } from './plan';
import { breathe, endBreather, skipBreather, takeBreather } from './breather';
import { permits } from './permits';
import { seeOpening } from './opening';
import { hearStory } from './story';
import { seeCarried } from './carried';
import { seeBeganAgain } from './began-again';
import { noteConcepts, readEntry } from './grimoire';
import { play } from './play';
import { setAim, setLimit } from './orders';
import { setPriority } from './builders';
import { orderWork, takeWorkDown } from './groundworks';
import { lead, setOff } from './heroes';
import { growHero, planHero } from './hero-trees';
import { setQueue, setWant } from './training';
import { setBeeline } from './beeline';
import { raise } from './buildings';
import { raiseComb } from './combs';
import { setResearch } from './research';
export { stirs, thornsOf, unrest, unrestAfter, unrestTop, unrestReadout, frontWalls, showsWalls, type UnrestReadout, type UnrestStep, type FrontWalls } from './walls';
export { cardShown, type CardId } from './cards';
export { newGame } from './first-hive';
import { mark, swarm } from './swarm';
import { beginSecond, buySlot, setSwapsAt, swapped } from './second-hive';
import { buyPower } from './queen';
import { setAsideVow, takeVow } from './vow-taking';
import type { Action } from './action';
import type { GameState, Mode } from './state';

export * from './planets';
export * from './state';
export * from './action';
export * from './habit-lookups';
export { TUNING, type Ratings } from './tuning';
export { axialOf, neighbours, depthOf, distance, flight, fullShellHold, HEART, heartOf, hexDistance, keyOf, layOut, malphasHolds, mapCells, type Cell, type Place, type ShellMap, type Side, type Yield } from './map';
export { groundOf, isShellId, LAST_NAMED, ladderTo, PROPYLAIA_ID, PROPYLAIA_PLACE, SHELLS, shellAt, shellById, shellOf, type NamedShellId, type NumberedShellId, type Shell, type ShellId } from './shells';
export { toSeed } from './rng';
export { aimReadout } from './orders';
export { aimInEffect, beelineGoesOn, beelineInEffect, beelineNext, beelineReadout, beelineStart, isChain, mayBeeline, nextOf, scattered, shortestBeeline, showsBeeline } from './beeline';
export { broughtBy, flowersNow, hasPollen, pollenHere, scoutsFor, type Flower, type Gathering, type PollenCells } from './pollen';
export { CLASSES, classOf, DEMON_CLASS, hasMagic, ratingsOf } from './classes';
export type { CellClass } from './formation';
export { buildingsHere, mayRaise } from './buildings';
export { buildingOf, leverOf, levelPrice, planetOf, queenGives, trainerOf, workingNow, type Working, type Workings } from './levers';
export { leverReadout, withNext, type LeverReadout, type Per } from './lever-readout';
export { atLimit, bees, buildersNow, cellHoneyRate, gatheringNow, harvestOrderOf, hatchingNow, honeyRate, isOpen, layingNow, magics, nursedNow, posts, shellRecoveryOn, strikePerSoldier, strikePlanOf, strikes, waxNow, workersNow, type Bees, type Post } from './hive';
export { castesOf, mayQueue, mayTrain, mayWant, spareWorkers, trainable, wantedOf, wholeBees } from './training';
export { edgesOf, frontPlaces, groundPlaces, worksAs } from './places';
export { nextBee, type NextBee } from './next-bee';
export { nextTrained, type NextTrained } from './next-trained';
export { combAsksOn, combLine, combOf, combsHeld, heldDeposit, mayRaiseComb } from './combs';
export { combAsks, combHoney } from './comb-levels';
export { bestComb, depositReadout, honeyReadout, type DepositReadout, type HoneyReadout, type YieldReadout } from './honey-readout';
export { cellGives, cellWork, countedOn, levelIn, levelKept, workedOn } from './cell-levels';
export { builderPosts, mayPrioritise, priorityCells, priorityReadout, type BuilderPost } from './builders';
export { mayOrderWork, nextWorkAt, takesWork, workBuilt, workOn, workSeconds, worksHere, worksOf } from './groundworks';
export { keepingFocus } from './keep-focus';
export { aimsAt, coveredBy, maySetOff, picksHero, servesHere, showsHeroes, addsTo, slotReadouts, type SlotReadout } from './heroes';
export { abilitiesOf, asGrown, bringsRelic, growsNext, growthPrice, hasForm, heroesWon, heroOwed, leadsNext, leadsOther, newcomer, renown, renownFrom, slotsFit, slotsOf, startsWith, treeAllows } from './hero-trees';
export { actingNow, actsFor, cooldownOf, formOf, isAimed, turnsAny } from './hero-rules';
export type { Acting } from './acting';
export { strikeCounts } from './ability-rules';
export { abilityPrice, offerOf, sphereReadout, takesBoth, type OfferReadout, type SphereReadout } from './abilities';
export { mayStudy, lastQueue, queuedWith, rowOf, studiedNow } from './research';
export { idleScouts, researchReadout, type ResearchItem, type ResearchReadout, type ResearchRow, type Stands } from './research-readout';
export { crowdDoes, NO_WORKS, stoodOf, workAsks, workerPlaces, type Stood } from './work-rules';
export { unstall, type Unstall } from './stall';
export { byKey, fallen, fallsIn, front, frontWord, hiveFront, hiveFrontOf, notches, shellRecovery, type FrontWord } from './front';
export { magicIn, strikeOrder, strikePlan, struckIn, type Sights, type Edge, type FrontStrike, type StrikePlan } from './strike';
export { edgePlaces, demonAt, demonsOf, demonSites, demonsFilled, buerOf, type DemonKind, type DemonSite } from './demons';
export { SLEEPERS, halvedBy, thinnedBy, robbedBy, thrownBy, sendersOf, wallsHeld, type Sender } from './demon-rules';
export { demonReading, demonReadings, type DemonReading } from './demon-readouts';
export { permits, waitsFor, type Intent, type Permit, type Wait } from './permits';
export { almanac, almanacNow, dayView, type Almanac, type AlmanacLabel, type AlmanacPlanet, type AlmanacRow, type AlmanacStats, type DayBlock, type DayView, type LocalDay } from './almanac';
export { levelOf, levelProgress, levelThreshold, planetLevel, planetReadout, showsPlanets, type LevelProgress, type PlanetReadout } from './levels';
export { breatherRate, huskPace, realSeconds, secondsAhead } from './rates';
export { between, stepAhead, type Between } from './between';
export { begunWithRegnum, regnumReach, regnumMilestone, regnumReadout, regnumRank } from './regnum';
export { ACHIEVEMENT_NAME, achievementFactor, achievementReadout, achievementRows, achievementsHeld, type AchievementId, type AchievementReadout, type AchievementRow, type Rate } from './achievements';
export { isIntention, mayOwn, nameTaken, nextHabitId, OWN_LINE_MOST } from './habits';
export { bankedFor, elapsedSeconds, pastPlanSeconds, plannedBegin, plannedBreather, plannedEndReached, remainingSeconds, secondsToAnnouncedEnd, sessionBreather } from './focus';
export { isFocusLength, isNewHabit, lastLabel, planDraft, settlePlan, type NewHabit, type PlanChange, type PlanDraft, type PlanRefusal, type SettledPlan } from './plan';
export { breatherLength } from './breather';
export { stepShare } from './hive-state';
export { heldGround, returnReport, reportStart, toHeart, type ReportLine, type ReportLineKind } from './report';
export { fallReplay, heldAt, hiveReplay, sessionReplay, stretchAt, type HiveReplay, type Replay, type Stretch } from './replay';
export { reportRun, sessionCells, sessionFall, tookOver, sessionRun, sessionTicks, type EndedRun, type RunTick } from './session-view';
export { NO_TALLY, type Tally } from './tally';
export { goal } from './goal';
export { atTheEnd, bounty, bountyNow, completed, completionPays, defeatsOf, firstBounty, opens, paid, showsJelly, wholeLadder } from './ladder';
export { arrive, begin, mayMark, nextSeed, nextUp, marked, playsOn, restsOn, showsSwarm, swarm, swarmsNowTo, swarmsTo } from './swarm';
export { planningSecond, playing, secondTo, showsComb, slotPrice, swapped, takesOverNext } from './second-hive';
export { attemptEarned, type AttemptEarned, type Earned } from './earned';
export { nextBounty, highestNumberedOpen, ladderReadout, shellReadout, type ShellReadout } from './tree';
export { reliquariesNow, reliquariesOf, reliquaryAt, reliquaryCount, reliquaryHoney, reliquaryJelly, reliquaryLine } from './reliquaries';
export { powersHeld, queenReadout, storesReadout, type PowerReadout, type StoresReadout } from './queen-readout';
export { givenBy, GROUNDS, mayWear, NAME_ROOM, NO_PROFILE, POSES, profileFits, SKINS, WEARS, type LookPart, type Profile } from './profile';
export { jellyGiven, offered, powerPrice, queenWaits, startingHoney } from './queen';
export { returnsTo } from './returning';
export { showsVows, VOW_LEVELS, vowHas, vowKept, vowNext, VOW_RULES, type VowRule } from './vows';
export { roman, vowedShell, vowReadout, type VowReadout, type VowStep } from './vow-taking';
export { unrestOf, byWax, huskTakes, surgeEvery, surgeSize, startToHeart, struckable, takenWax, wallsIn, waxOn, waxPrice, type Laying } from './husks';
export { wholeMinutes } from './minutes';
export { seeOpening, showsOpening } from './opening';
export { hallOwed, mayReread, metIn, STORIES, storyOwed, type StoryId } from './story';
export { carriedDeedsOn, carriedLines, carriedOn, carriedReadout, seeCarried, showsCarried, type CarriedPlate } from './carried';
export { beganAgainLines, showsBeganAgain } from './began-again';
export { CONCEPTS, FLAGGED, grimoireEntries, hasPage, hasUnseen, metMagic, NO_GRIMOIRE, type Concept, type Flagged, type Grimoire, type GrimoireEntry } from './grimoire';

/**
 * Applies one action. An action that changes nothing returns the very same
 * state, as does one `permits` does not allow now.
 */
export function apply(state: GameState, action: Action): GameState {
  if (permits(state, action) !== true) return state;
  switch (action.type) {
    case 'beginFocus':
      return beginFocus(state, action.planet, action.habit, action.minutes, action.at);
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
      return setIntention(state, action.planet, action.minutes);
    case 'setOwnLine':
      return setOwnLine(state, action.planet, action.line);
    case 'setLabel':
      return setLabel(state, action.entry, action.habit);
    case 'archiveHabit':
      return archiveHabit(state, action.habit);
    case 'restoreHabit':
      return restoreHabit(state, action.habit);
    case 'moveHabit':
      return moveHabit(state, action.habit, action.planet);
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
    case 'setKeys':
      return state.keys === action.on ? state : { ...state, keys: action.on };
    case 'setSheet':
      return state.sheet === action.sheet ? state : { ...state, sheet: action.sheet };
    case 'setNumbers':
      return state.numbers === action.numbers ? state : { ...state, numbers: action.numbers };
    case 'setProfile':
      return { ...state, profile: { ...state.profile, ...action.change } };
    case 'seeOpening':
      return seeOpening(state);
    case 'hearStory':
      return hearStory(state);
    case 'seeCarried':
      return seeCarried(state);
    case 'seeBeganAgain':
      return seeBeganAgain(state);
    case 'readEntry':
      return readEntry(state, action.concept);
    case 'setWant':
      return setWant(state, action.caste, action.want);
    case 'setQueue':
      return setQueue(state, action.queue);
    case 'setPriority':
      return setPriority(state, action.priority);
    case 'orderWork':
      return orderWork(state, action.cell, action.kind);
    case 'takeWorkDown':
      return takeWorkDown(state, action.cell);
    case 'lead':
      return lead(state, action.hero, action.slots);
    case 'growHero':
      return growHero(state, action.hero, action.grows);
    case 'planHero':
      return planHero(state, action.hero, action.slots);
    case 'setOff':
      return setOff(state, action.ability, action.cell);
    case 'setLimit':
      return setLimit(state, action.limit);
    case 'setAim':
      return setAim(state, action.aim);
    case 'setBeeline':
      return setBeeline(state, action.beeline);
    case 'raise':
      return raise(state, action.building);
    case 'raiseComb':
      return raiseComb(state, action.cell);
    case 'setResearch':
      return setResearch(state, action.queue);
    case 'swarm':
      return swarm(state);
    case 'mark':
      return mark(state, action.shell);
    case 'buySlot':
      return buySlot(state);
    case 'beginSecond':
      return beginSecond(state);
    case 'swap':
      return swapped(state);
    case 'setSwapsAt':
      return setSwapsAt(state, action.swapsAt);
    case 'buyPower':
      return buyPower(state, action.power);
    case 'takeVow':
      return takeVow(state);
    case 'setAsideVow':
      return setAsideVow(state);
  }
}

/**
 * Passes `seconds` of time in `mode`. Tending changes nothing: the hive is
 * frozen. Visible focus is trusted: credited (to the session's planet too) and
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
  const planet = levelledPlanet(state);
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

export { isBanished, timesBanished, within } from './shell-words';
