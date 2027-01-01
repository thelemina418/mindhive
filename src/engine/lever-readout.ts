/**
 * Each building's row in the panel (spec 09, The panel): its level, its
 * caste, what the caste makes in all, what the next level gains and costs,
 * what is wanted of the caste. What a
 * row says the caste makes is what a second makes, read through the rules
 * `play` steps: now, with the bees there are; and with the next level, once
 * the bees wanted that it has room for are trained from the workers to spare
 * (`staff`), so a first level reads what it is raised for and not nothing.
 * Pure.
 */
import { buildingsHere, mayRaise, withLevel } from './buildings';
import { buildersNow, gatheringNow, hatchingNow, honeyRate, strikePlanOf, waxNow } from './hive';
import { actingNow } from './hero-rules';
import { leverOf, levelPrice, planetOf, workingNow, type Workings } from './levers';
import { levelOf } from './levels';
import { toNumber, type Num } from './num';
import type { Planet } from './planets';
import { magicIn, struckIn } from './strike';
import { front } from './front';
import { frontWork, struckable } from './husks';
import { broughtBy, flowersNow } from './pollen';
import { scoutsWanted, studiedNow } from './research';
import { shellOf } from './shells';
import { bees, spareWorkers, wantedOf } from './training';
import { DEFAULT_ORDERS, type BuildingKind, type ByCaste, type Caste, type GameState, type Orders, type TrainedCaste, type Want } from './state';
import { frontWalls } from './walls';

/** The time a readout's rate is counted over: a second, or (for a rate too slow to read a second at a time) an hour. */
export type Per = 's' | 'h';

/** What a caste makes, as its building's row reads it: the word for it, the time it is counted over, and the amount now. */
interface Makes {
  readonly word: string;
  readonly unit: Per;
  readonly measure: (state: GameState) => number;
}

/** What each building's caste makes, and how a row reads it. */
export const MAKES: Readonly<Record<BuildingKind, Makes>> = {
  // The honey the workers make a second: what the ledger reads.
  heart: { word: 'honey', unit: 's', measure: (s) => toNumber(honeyRate(s)) },
  // The bees the nurses add to the hatching in an hour; a second's is thousandths of a bee.
  nursery: { word: 'hatching', unit: 'h', measure: (s) => 3600 * (hatchingNow(s) - hatchingNow(s, 0)) },
  // The work the builders with a cell to raise do a second.
  lodge: { word: 'raising cells', unit: 's', measure: (s) => buildersNow(s).reduce((n, b) => n + b.rate, 0) },
  // The wax the chandlers lay a second, on the walls short of full, as far as the honey covers it.
  chandlery: { word: 'wax', unit: 's', measure: (s) => waxNow(s).laid },
  // The soldiers' strike getting through on the front a second.
  armoury: { word: 'strike', unit: 's', measure: (s) => Object.values(struckIn(strikePlanOf(s))).reduce((n, x) => n + x, 0) },
  // The melissae's magic on the shell's cells a second.
  shrine: { word: 'magic', unit: 's', measure: (s) => Object.values(magicIn(strikePlanOf(s))).reduce((n, x) => n + x, 0) },
  // The pollen the scouts bring in an hour; a second's is thousandths.
  'dance floor': { word: 'pollen', unit: 'h', measure: (s) => 3600 * broughtBy(gatheringNow(s)) },
};

/** One building's row. `room` and `nextRoom` are null for the Heart, whose workers' room is the ground's; `want` and `place` too, since it trains none. */
export interface LeverReadout {
  readonly kind: BuildingKind;
  readonly planet: Planet;
  readonly caste: Caste;
  readonly level: number;
  /** The planet's free levels, whether or not the first level is raised yet, and whether the session running counts them half again. */
  readonly free: number;
  readonly own: boolean;
  readonly bees: number;
  readonly room: number | null;
  readonly nextRoom: number | null;
  readonly makes: string;
  readonly unit: Per;
  /** What the caste makes now, and what it makes with the next level and `staff` bees of it at work. */
  readonly now: number;
  readonly next: number;
  /** The bees of its caste `next` is read with: those there are, and those the next level has room for that the workers to spare can become; the workers there are for the Heart. */
  readonly staff: number;
  /** The honey a second its caste's work takes now: the chandlers' wax, 0 for any other. */
  readonly takes: number;
  /** Why the chandlers have nothing to lay: no cell a husk may strike yet, or every wall standing. Null while they have, and for any other caste. */
  readonly idle: 'no front' | 'full' | null;
  readonly price: Num;
  readonly affordable: boolean;
  readonly want: Want | null;
  /** How many of its caste are wanted now (`wantedOf`), and how many `all` of them would be: for the chandlers, the melissae and the scouts, no more than there is work for. Null for the Heart. */
  readonly wanted: number | null;
  readonly all: number | null;
}

/** `state` with `kind` a level higher, nothing paid: what the row's gain is read from. */
export const withNext = (state: GameState, kind: BuildingKind): GameState => ({ ...state, buildings: withLevel(state.buildings, kind) });

/** How many scouts the pollen in reach and the research have work for now. */
const scoutWork = (state: GameState): number => scoutsWanted({ flowers: flowersNow(state), held: toNumber(state.pollen), busy: studiedNow(state) !== null });

/** How many chandlers and melissae the front has work for now, and scouts the pollen and the research. */
export const workNow = (state: GameState): Partial<ByCaste> => ({ ...frontWork(struckable(shellOf(state), state.map.cells), front(state), bees(state).total), scouts: scoutWork(state) });

/** The bees of `caste` a hive with its building raised (`up`) comes to have as it stands: as many as are wanted of it and there is room for, as far as the workers to spare reach. Never fewer than it has. */
function staffOf(up: GameState, caste: TrainedCaste, works: Workings): number {
  const all = bees(up);
  return Math.max(all[caste], Math.min(wantedOf(up.orders, { works, work: workNow(up) }, caste), all[caste] + spareWorkers(all.total, all.workers, actingNow(up).stay)));
}

/** Every caste wanted in full. */
const ALL: Orders['wants'] = DEFAULT_ORDERS.wants;

/** `state` with `n` of `caste` trained. */
const staffed = (state: GameState, caste: TrainedCaste, n: number): GameState => ({ ...state, hive: { ...state.hive, trained: { ...state.hive.trained, [caste]: n } } });

/** Whether there is nothing for a chandler to lay now, and why. */
function idleOf(state: GameState): LeverReadout['idle'] {
  const walls = frontWalls(state);
  if (walls.length === 0) return 'no front';
  return walls.every((w) => w.full >= w.holds) ? 'full' : null;
}

/** The row of every building the hive may raise here (`buildingsHere`), in the panel's order. */
export function leverReadout(state: GameState): readonly LeverReadout[] {
  const works = workingNow(state);
  const all = bees(state);
  const reads = { works, work: workNow(state) };
  return buildingsHere(state).map((kind): LeverReadout => {
    const { caste } = leverOf(kind);
    const { word, unit, measure } = MAKES[kind];
    const { level, own, room } = works[kind];
    const raised = withNext(state, kind);
    const after = workingNow(raised);
    const trained = caste === 'workers' ? null : caste;
    const staff = trained === null ? all.workers : staffOf(raised, trained, after);
    return {
      kind,
      planet: planetOf(kind),
      caste,
      level,
      free: levelOf(state, planetOf(kind)),
      own,
      bees: all[caste],
      room: trained === null ? null : room,
      nextRoom: trained === null ? null : after[kind].room,
      makes: word,
      unit,
      now: measure(state),
      next: measure(trained === null ? raised : staffed(raised, trained, staff)),
      staff,
      takes: kind === 'chandlery' ? waxNow(state).cost : 0,
      idle: kind === 'chandlery' ? idleOf(state) : null,
      price: levelPrice(level),
      affordable: mayRaise(state, kind),
      want: trained === null ? null : state.orders.wants[trained],
      wanted: trained === null ? null : wantedOf(state.orders, reads, trained),
      all: trained === null ? null : wantedOf({ wants: ALL }, reads, trained),
    };
  });
}
