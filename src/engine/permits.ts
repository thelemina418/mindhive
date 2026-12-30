/**
 * What the player may do now: one engine answer, asked by `apply` before
 * every action and by every control before it draws itself enabled. The
 * answer covers the cadence (focus, a breather, a report owed) and the
 * action's own legality, which lives in named predicates the action calls
 * too, so each rule is written once. Pure.
 */
import { mayProfile } from './profile';
import { changedPlan, mayBegin } from './plan';
import { breatherLength } from './breather';
import { showsOpening } from './opening';
import { hallOwed, storyOwed } from './story';
import { showsCarried } from './carried';
import { showsBeganAgain } from './began-again';
import { mayRead } from './grimoire';
import { mayAim, mayLimit } from './orders';
import { mayPrioritise } from './builders';
import { mayOrderWork, workOn } from './groundworks';
import { mayLead, maySetOff } from './heroes';
import { mayGrow, mayPlan } from './hero-trees';
import { mayQueue, mayWant } from './training';
import { mayBeeline } from './beeline';
import { mayRaise } from './buildings';
import { mayRaiseComb } from './combs';
import { mayTakeAbility } from './abilities';
import { mayMark, restsOn, showsSwarm } from './swarm';
import { mayBeginSecond, mayBuySlot } from './second-hive';
import { mayBuyPower } from './queen';
import { maySetAsideVow, mayTakeVow } from './vow-taking';
import { mayArchive, mayCreate, mayIntend, mayLabel, mayMove, mayOwn, mayRename, mayRestore } from './habits';
import type { Action } from './action';
import { isNumbers } from './num';
import { isSheet, type GameState } from './state';

/**
 * What an action waits for (GLOSSARY.md, Tending): the end of focus or a
 * breather, the honesty report answered, or the return report closed with
 * `Tend`.
 */
export type Wait = 'focus' | 'breather' | 'honesty' | 'report';

/**
 * The answer: `true` when the engine would act now; else refused, when the
 * action is not legal, or, when it is, what it waits for.
 */
export type Permit = true | { readonly waits: Wait } | { readonly refused: true };

/** An action without its timestamp: what a control asks about before anything is sent. */
export type Intent = Action extends infer A ? (A extends Action ? Omit<A, 'at'> : never) : never;

type IntentOf<T extends Action['type']> = Extract<Intent, { readonly type: T }>;

/** One action's rule: the waits it observes, in the order asked, and its legality once none applies. */
interface Rule<T extends Action['type']> {
  readonly waits: readonly Wait[];
  readonly legal: (state: GameState, intent: IntentOf<T>) => boolean;
}

/** Waits for nothing: allowed in every mode. */
const ANY: readonly Wait[] = [];
/** The plan: tending, a report owed or not. */
const TENDING: readonly Wait[] = ['focus', 'breather'];
/** Beginning: tending, the honesty report answered and the return report closed. */
const SETTLED: readonly Wait[] = ['focus', 'breather', 'honesty', 'report'];

const always = (): boolean => true;

/** Every action's rule. A `Record` over every action type, so a new action does not compile until it is given a place here. */
const RULES: { readonly [T in Action['type']]: Rule<T> } = {
  // The reports must be answered and closed first: focus never settles them silently.
  beginFocus: { waits: SETTLED, legal: (s, a) => mayBegin(s, a.planet, a.habit, a.minutes) },
  setPlan: { waits: TENDING, legal: (s, a) => changedPlan(s, a) !== null },
  endFocus: { waits: ANY, legal: (s) => s.session.mode === 'focus' },
  pause: { waits: ANY, legal: (s) => s.session.mode === 'focus' && !s.session.paused },
  resume: { waits: ANY, legal: (s) => s.session.mode === 'focus' && s.session.paused },
  answerHonesty: { waits: ANY, legal: (s) => s.honesty !== null },
  dismiss: { waits: ['honesty'], legal: (s) => s.report !== null },
  takeBreather: { waits: SETTLED, legal: (s) => breatherLength(s) !== null },
  skipBreather: { waits: SETTLED, legal: (s) => s.banked !== null },
  endBreather: { waits: ANY, legal: (s) => s.session.mode === 'breather' && s.breather !== null },
  createHabit: { waits: ANY, legal: (s, a) => mayCreate(s, a.name) },
  renameHabit: { waits: ANY, legal: (s, a) => mayRename(s, a.habit, a.name) },
  setIntention: { waits: ANY, legal: (_, a) => mayIntend(a.minutes) },
  archiveHabit: { waits: ANY, legal: (s, a) => mayArchive(s, a.habit) },
  restoreHabit: { waits: ANY, legal: (s, a) => mayRestore(s, a.habit) },
  moveHabit: { waits: ANY, legal: (s, a) => mayMove(s, a.habit, a.planet) },
  setOwnLine: { waits: ANY, legal: (_, a) => mayOwn(a.line) },
  setLabel: { waits: ANY, legal: (s, a) => mayLabel(s, a.entry, a.habit) },
  hide: { waits: ANY, legal: always },
  show: { waits: ANY, legal: always },
  setOverrun: { waits: ANY, legal: always },
  setMute: { waits: ANY, legal: always },
  setKeys: { waits: ANY, legal: always },
  setSheet: { waits: ANY, legal: (_, a) => isSheet(a.sheet) },
  setNumbers: { waits: ANY, legal: (_, a) => isNumbers(a.numbers) },
  setProfile: { waits: ANY, legal: (s, a) => mayProfile(s, a.change) },
  seeOpening: { waits: ANY, legal: (s) => showsOpening(s) },
  hearStory: { waits: SETTLED, legal: (s) => storyOwed(s) !== null || hallOwed(s) !== null },
  seeCarried: { waits: ANY, legal: (s) => showsCarried(s) },
  seeBeganAgain: { waits: ANY, legal: (s) => showsBeganAgain(s) },
  readEntry: { waits: ANY, legal: (s, a) => mayRead(s, a.concept) },
  setWant: { waits: TENDING, legal: (s, a) => mayWant(s, a.caste, a.want) },
  setQueue: { waits: TENDING, legal: (s, a) => mayQueue(s, a.queue) },
  setPriority: { waits: TENDING, legal: (s, a) => mayPrioritise(s, a.priority) },
  orderWork: { waits: TENDING, legal: (s, a) => mayOrderWork(s, a.cell, a.kind) },
  takeWorkDown: { waits: TENDING, legal: (s, a) => workOn(s, a.cell) !== null },
  lead: { waits: TENDING, legal: (s, a) => mayLead(s, a.hero, a.slots) },
  growHero: { waits: TENDING, legal: (s, a) => mayGrow(s, a.hero, a.grows) },
  planHero: { waits: ANY, legal: (s, a) => mayPlan(s, a.hero, a.slots) },
  setOff: { waits: TENDING, legal: (s, a) => maySetOff(s, a.ability, a.cell) },
  setLimit: { waits: TENDING, legal: (s, a) => mayLimit(s, a.limit) },
  setAim: { waits: TENDING, legal: (s, a) => mayAim(s, a.aim) },
  setBeeline: { waits: TENDING, legal: (s, a) => mayBeeline(s, a.beeline) },
  // In tending only: no building rises during a session.
  raise: { waits: TENDING, legal: (s, a) => mayRaise(s, a.building) },
  raiseComb: { waits: TENDING, legal: (s, a) => mayRaiseComb(s, a.cell) },
  takeAbility: { waits: TENDING, legal: (s, a) => mayTakeAbility(s, a.ability) },
  // As Begin focus: tending, with the reports answered and closed.
  swarm: { waits: SETTLED, legal: (s) => showsSwarm(s) },
  // Planning the next hive waits for nothing, its Hero too: only the swarm does (#586, #589).
  mark: { waits: ANY, legal: (s, a) => mayMark(s, a.shell) },
  buySlot: { waits: TENDING, legal: mayBuySlot },
  // As the swarm: the return report reads the hive that played.
  beginSecond: { waits: SETTLED, legal: mayBeginSecond },
  swap: { waits: SETTLED, legal: (s) => restsOn(s) !== null },
  setSwapsAt: { waits: ANY, legal: (s, a) => s.second !== null && s.second.swapsAt !== a.swapsAt },
  buyPower: { waits: TENDING, legal: (s, a) => mayBuyPower(s, a.power) },
  takeVow: { waits: ANY, legal: (s) => mayTakeVow(s) },
  setAsideVow: { waits: ANY, legal: (s) => maySetAsideVow(s) },
};

/** Whether `wait` holds in `state`. */
function holds(state: GameState, wait: Wait): boolean {
  if (wait === 'honesty') return state.honesty !== null;
  if (wait === 'report') return state.report !== null;
  return state.session.mode === wait;
}

/** What an action of `type` waits for now, the cadence alone: null when it waits for nothing. */
export function waitsFor(state: GameState, type: Action['type']): Wait | null {
  return RULES[type].waits.find((wait) => holds(state, wait)) ?? null;
}

/**
 * Whether the engine would act on `intent` now: `true`, refused, or what it
 * waits for. Legality is asked first, so a control drawn disabled while it
 * waits is one that would act once the wait is over.
 */
export function permits(state: GameState, intent: Intent): Permit {
  const rule = RULES[intent.type] as Rule<Action['type']>;
  if (!rule.legal(state, intent as never)) return { refused: true };
  const waits = waitsFor(state, intent.type);
  return waits ? { waits } : true;
}
