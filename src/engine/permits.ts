/**
 * What the player may do now: one engine answer, asked by `apply` before
 * every action and by every control before it draws itself enabled. The
 * answer covers the cadence (focus, a breather, the bivouac, a report owed)
 * and the action's own legality, which lives in named predicates the action
 * calls too, so each rule is written once. The engine's own automation
 * (auto-buy, auto-swarm) runs inside a transition and does not ask. Pure.
 */
import type { Hex } from './hive';
import { movable, placeable, removable, sigilPlaceable, swappable } from './placement';
import { isTargetable, retargets } from './target';
import { changedPlan, mayBegin } from './plan';
import { breatherLength } from './breather';
import { unseen } from './grimoire';
import { mayArchive, mayCreate, mayIntend, mayReattune, mayRename, mayRestore } from './habits';
import { signAffordable } from './zodiac';
import { elementAffordable } from './elements';
import { decanAffordable } from './decans';
import { queenBuyable } from './queen';
import { vowSettable } from './vows';
import { swarmUnsealed } from './swarm';
import { validAutoSwarm } from './auto-swarm';
import { showsFinale } from './finale';
import { showsOpening } from './opening';
import type { Action } from './action';
import type { GameState } from './state';

/** What an action waits for (GLOSSARY.md, Waits): the end of focus or a breather, the founding, or the report answered. */
export type Wait = 'focus' | 'breather' | 'bivouac' | 'report';

/**
 * The answer: `true` when the engine would act now; else refused, when the
 * action is not legal (nothing to act on, a cell not free, honey short), or,
 * when it is, what it waits for.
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

/** Waits for nothing: allowed in every mode and the bivouac. */
const ANY: readonly Wait[] = [];
/** The layout and the plan: tending outside the bivouac, a report owed or not. */
const LAYOUT: readonly Wait[] = ['bivouac', 'focus', 'breather'];
/** Spending, targeting and beginning: tending outside the bivouac, with no report owed. */
const SETTLED: readonly Wait[] = ['bivouac', 'focus', 'breather', 'report'];
/** The standing settings (tithe, auto-buy, auto-swarm): tending with no report owed, and open in the bivouac (ADR 0010). */
const STANDING: readonly Wait[] = ['focus', 'breather', 'report'];
/** What only a running session or the report acts on: refused outside it, and waiting in the bivouac should it ever be legal there (ADR 0010). */
const NOT_IN_BIVOUAC: readonly Wait[] = ['bivouac'];

const always = (): boolean => true;

/**
 * Every action's rule. A `Record` over every action type, so a new action
 * does not compile until it is given a place here.
 */
const RULES: { readonly [T in Action['type']]: Rule<T> } = {
  // The report must be answered first: focus never settles it silently.
  beginFocus: { waits: SETTLED, legal: (s, a) => mayBegin(s, a.habit, a.minutes, a.hour) },
  // The Plan is what Begin focus starts, so it stays as left in tending through the bivouac.
  setPlan: { waits: LAYOUT, legal: (s, a) => changedPlan(s, a) !== null },
  endFocus: { waits: NOT_IN_BIVOUAC, legal: (s) => s.session.mode === 'focus' },
  pause: { waits: NOT_IN_BIVOUAC, legal: (s) => s.session.mode === 'focus' && !s.session.paused },
  resume: { waits: NOT_IN_BIVOUAC, legal: (s) => s.session.mode === 'focus' && s.session.paused },
  answerHonesty: { waits: NOT_IN_BIVOUAC, legal: (s) => s.honesty !== null },
  dismiss: { waits: ['report'], legal: (s) => s.report !== null },
  takeBreather: { waits: SETTLED, legal: (s) => breatherLength(s) !== null },
  skipBreather: { waits: SETTLED, legal: (s) => s.banked !== null },
  endBreather: { waits: NOT_IN_BIVOUAC, legal: (s) => s.session.mode === 'breather' && s.breather !== null },
  markSeen: { waits: ANY, legal: (s, a) => unseen(s, a.concept) },
  createHabit: { waits: ANY, legal: (s, a) => mayCreate(s, a.name, a.planet) },
  renameHabit: { waits: ANY, legal: (s, a) => mayRename(s, a.habit, a.name) },
  reattune: { waits: ANY, legal: (s, a) => mayReattune(s, a.habit, a.planet) },
  setIntention: { waits: ANY, legal: (s, a) => mayIntend(s, a.habit, a.minutes) },
  archiveHabit: { waits: ANY, legal: (s, a) => mayArchive(s, a.habit) },
  restoreHabit: { waits: ANY, legal: (s, a) => mayRestore(s, a.habit) },
  hide: { waits: ANY, legal: always },
  show: { waits: ANY, legal: always },
  place: { waits: LAYOUT, legal: (s, a) => placeable(s, a.variety, a.cell) },
  placeSigil: { waits: LAYOUT, legal: (s, a) => sigilPlaceable(s.hive, a.sigil, a.cell) },
  move: { waits: LAYOUT, legal: (s, a) => movable(s.hive, a.from, a.to) },
  swap: { waits: LAYOUT, legal: (s, a) => swappable(s.hive, a.a, a.b) },
  remove: { waits: LAYOUT, legal: (s, a) => removable(s.hive, a.cell) },
  // The target lives on the hive, and its held diversion is for it while a report is owed.
  target: { waits: SETTLED, legal: (s, a) => retargets(s.hive, a.cell) },
  buyElement: { waits: SETTLED, legal: (s, a) => elementAffordable(s, a.element) },
  buySign: { waits: SETTLED, legal: (s, a) => signAffordable(s, a.sign) },
  buyDecan: { waits: SETTLED, legal: (s, a) => decanAffordable(s, a.decan) },
  // The Queen row is spent in the bivouac and nowhere else.
  buyQueen: { waits: ANY, legal: (s, a) => queenBuyable(s, a.item) },
  buyCheapestDecans: { waits: SETTLED, legal: always },
  swarm: { waits: SETTLED, legal: (s) => swarmUnsealed(s.unsealed) },
  found: { waits: ANY, legal: (s) => s.bivouac },
  // Vows are taken and set aside in the bivouac and nowhere else (spec 17).
  setVow: { waits: ANY, legal: (s, a) => vowSettable(s, a.vow, a.taken) },
  setAutoBuy: { waits: STANDING, legal: always },
  setAutoSwarm: { waits: STANDING, legal: (_, a) => validAutoSwarm(a.setting) },
  setTithe: { waits: STANDING, legal: always },
  setOverrun: { waits: ANY, legal: always },
  setMute: { waits: ANY, legal: always },
  seeFinale: { waits: ANY, legal: (s) => showsFinale(s) },
  seeOpening: { waits: ANY, legal: (s) => showsOpening(s) },
};

/** Whether `wait` holds in `state`. */
function holds(state: GameState, wait: Wait): boolean {
  switch (wait) {
    case 'bivouac':
      return state.bivouac;
    case 'focus':
    case 'breather':
      return state.session.mode === wait;
    case 'report':
      return state.honesty !== null;
  }
}

/**
 * What an action of `type` waits for now, the cadence alone: null when it
 * waits for nothing. For a control that is drawn before it knows its whole
 * action, such as the planet row before a cell is chosen.
 */
export function waitsFor(state: GameState, type: Action['type']): Wait | null {
  return RULES[type].waits.find((wait) => holds(state, wait)) ?? null;
}

/**
 * Whether the engine would act on `intent` now: `true`, refused, or what it
 * waits for. Legality is asked first, so a control drawn disabled while it
 * waits is one that would act once the wait is over. An action it accepts
 * may still change nothing, as a setting set to the value it has.
 */
export function permits(state: GameState, intent: Intent): Permit {
  const rule = RULES[intent.type] as Rule<Action['type']>;
  if (!rule.legal(state, intent as never)) return { refused: true };
  const waits = waitsFor(state, intent.type);
  return waits ? { waits } : true;
}

/** Whether the player may target `cell` now, as the target it is or another: nothing waits, and `cell` is targetable. */
export const canTarget = (state: GameState, cell: Hex): boolean => waitsFor(state, 'target') === null && isTargetable(state.hive, cell);
