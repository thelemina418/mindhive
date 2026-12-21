/**
 * What the player may do now: one engine answer, asked by `apply` before
 * every action and by every control before it draws itself enabled. The
 * answer covers the cadence (focus, a breather, a report owed) and the
 * action's own legality, which lives in named predicates the action calls
 * too, so each rule is written once. Pure.
 */
import { changedPlan, mayBegin } from './plan';
import { breatherLength } from './breather';
import { showsOpening } from './opening';
import { showsCarried } from './carried';
import { showsBeganAgain } from './began-again';
import { mayRead } from './grimoire';
import { mayAim } from './orders';
import { mayOnlyUsable, mayCastes, mayFirst, mayMoveBees, mayWant } from './caste-mix';
import { mayBeeline } from './beeline';
import { mayMove, mayPlace, mayTakeDown } from './placement';
import { mayBuyLevel, mayBuyPropolis } from './buying';
import { mayOrderLevel, mayUnorderLevel } from './build-up';
import { mayTrain, mayTraining } from './champions';
import { mayKeep } from './walls';
import { mayRaiseComb } from './combs';
import { mayLiftTalisman, mayMoveTalisman, mayPlaceTalisman } from './talismans';
import { mayPickBlessing } from './virtues';
import { mayScout, maySwarm } from './swarm';
import { maySetKit } from './kit';
import { mayBuyPower } from './queen';
import { maySetAsideVow, mayTakeVow } from './vows';
import { mayArchive, mayCreate, mayIntend, mayReattune, mayRename, mayRestore } from './habits';
import type { Action } from './action';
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
  beginFocus: { waits: SETTLED, legal: (s, a) => mayBegin(s, a.habit, a.minutes) },
  setPlan: { waits: TENDING, legal: (s, a) => changedPlan(s, a) !== null },
  endFocus: { waits: ANY, legal: (s) => s.session.mode === 'focus' },
  pause: { waits: ANY, legal: (s) => s.session.mode === 'focus' && !s.session.paused },
  resume: { waits: ANY, legal: (s) => s.session.mode === 'focus' && s.session.paused },
  answerHonesty: { waits: ANY, legal: (s) => s.honesty !== null },
  dismiss: { waits: ['honesty'], legal: (s) => s.report !== null },
  takeBreather: { waits: SETTLED, legal: (s) => breatherLength(s) !== null },
  skipBreather: { waits: SETTLED, legal: (s) => s.banked !== null },
  endBreather: { waits: ANY, legal: (s) => s.session.mode === 'breather' && s.breather !== null },
  createHabit: { waits: ANY, legal: (s, a) => mayCreate(s, a.name, a.planet) },
  renameHabit: { waits: ANY, legal: (s, a) => mayRename(s, a.habit, a.name) },
  setIntention: { waits: ANY, legal: (s, a) => mayIntend(s, a.habit, a.minutes) },
  archiveHabit: { waits: ANY, legal: (s, a) => mayArchive(s, a.habit) },
  restoreHabit: { waits: ANY, legal: (s, a) => mayRestore(s, a.habit) },
  // On the Tree, in tending; it moves at the swarm.
  reattuneHabit: { waits: TENDING, legal: (s, a) => mayReattune(s, a.habit, a.planet) },
  hide: { waits: ANY, legal: always },
  show: { waits: ANY, legal: always },
  setOverrun: { waits: ANY, legal: always },
  setMute: { waits: ANY, legal: always },
  setSheet: { waits: ANY, legal: (_, a) => isSheet(a.sheet) },
  seeOpening: { waits: ANY, legal: (s) => showsOpening(s) },
  seeCarried: { waits: ANY, legal: (s) => showsCarried(s) },
  seeBeganAgain: { waits: ANY, legal: (s) => showsBeganAgain(s) },
  readEntry: { waits: ANY, legal: (s, a) => mayRead(s, a.concept) },
  setCastes: { waits: TENDING, legal: (s, a) => mayCastes(s, a.soldiers) },
  setOnlyUsable: { waits: TENDING, legal: (s, a) => mayOnlyUsable(s, a.onlyUsable) },
  setWant: { waits: TENDING, legal: (s, a) => mayWant(s, a.caste, a.want) },
  setFirst: { waits: TENDING, legal: (s, a) => mayFirst(s, a.caste) },
  moveBees: { waits: TENDING, legal: (s, a) => mayMoveBees(s, a.caste, a.bees) },
  setAim: { waits: TENDING, legal: (s, a) => mayAim(s, a.aim) },
  setBeeline: { waits: TENDING, legal: (s, a) => mayBeeline(s, a.beeline) },
  place: { waits: TENDING, legal: (s, a) => mayPlace(s, a.kind, a.cell) },
  moveBuilding: { waits: TENDING, legal: (s, a) => mayMove(s, a.from, a.to) },
  takeDown: { waits: TENDING, legal: (s, a) => mayTakeDown(s, a.cell) },
  orderLevel: { waits: TENDING, legal: (s, a) => mayOrderLevel(s, a.cell) },
  unorderLevel: { waits: TENDING, legal: (s, a) => mayUnorderLevel(s, a.cell) },
  raiseComb: { waits: TENDING, legal: (s, a) => mayRaiseComb(s, a.cell) },
  placeTalisman: { waits: TENDING, legal: (s, a) => mayPlaceTalisman(s, a.planet, a.cell, a.points) },
  moveTalisman: { waits: TENDING, legal: (s, a) => mayMoveTalisman(s, a.planet, a.from, a.to, a.points) },
  liftTalisman: { waits: TENDING, legal: (s, a) => mayLiftTalisman(s, a.planet, a.cell, a.points) },
  pickBlessing: { waits: TENDING, legal: (s, a) => mayPickBlessing(s, a.planet, a.picked) },
  setTraining: { waits: TENDING, legal: (s, a) => mayTraining(s, a.on) },
  setKeep: { waits: TENDING, legal: (s, a) => mayKeep(s, a.keep) },
  // By hand in tending only: in a session the tick box trains.
  train: { waits: TENDING, legal: (s) => mayTrain(s) },
  buyLevel: { waits: TENDING, legal: (s, a) => mayBuyLevel(s, a.kind, a.levels) },
  buyPropolis: { waits: TENDING, legal: (s) => mayBuyPropolis(s) },
  // As Begin focus: tending, with the reports answered and closed.
  swarm: { waits: SETTLED, legal: (s) => maySwarm(s) },
  scout: { waits: TENDING, legal: (s, a) => mayScout(s, a.shell) },
  setKit: { waits: TENDING, legal: (s, a) => maySetKit(s, a.kinds) },
  buyPower: { waits: TENDING, legal: (s, a) => mayBuyPower(s, a.power) },
  takeVow: { waits: TENDING, legal: (s, a) => mayTakeVow(s, a.vow, a.level) },
  setAsideVow: { waits: TENDING, legal: (s, a) => maySetAsideVow(s, a.vow) },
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
