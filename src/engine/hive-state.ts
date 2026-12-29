/**
 * The hive's part of the game state: its castes and buildings (spec 09),
 * orders (spec 04), life (spec 02), and the return report's start.
 * Types and constants only; `state.ts` re-exports them.
 */
import type { Num } from './num';
import type { Tally } from './tally';

/** A caste (GLOSSARY.md, Caste): every bee hatches a worker, and buildings train the rest. */
export type Caste = 'workers' | 'nurses' | 'builders' | 'soldiers' | 'chandlers' | 'melissae' | 'scouts';

/** A caste a building trains workers into. */
export type TrainedCaste = Exclude<Caste, 'workers'>;

/** The trained castes, in the order the panel and the report list them. */
export const TRAINED: readonly TrainedCaste[] = ['nurses', 'builders', 'soldiers', 'chandlers', 'melissae', 'scouts'];

/** A number for each trained caste. */
export type ByCaste = Readonly<Record<TrainedCaste, number>>;

/** None of any trained caste. */
export const NO_CASTES: ByCaste = { nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 };

/** A building's kind (spec 09, The shape): one a lever, one of each in a hive. */
export type BuildingKind = 'heart' | 'nursery' | 'lodge' | 'armoury' | 'chandlery' | 'shrine' | 'dance floor';

/** The kinds, in the order the panel and the report list them. */
export const BUILDING_KINDS: readonly BuildingKind[] = ['heart', 'nursery', 'lodge', 'armoury', 'chandlery', 'shrine', 'dance floor'];

/** A building: the levels raised for honey (0 before the first; the planet's free levels are not counted here). It is the Heart's, and stands on no cell of the map (ADR 0036). */
export interface Building {
  readonly level: number;
}

/** The hive's buildings, one of each kind (spec 09, Buildings). */
export type Buildings = Readonly<Record<BuildingKind, Building>>;

/** Each held deposit's comb level (spec 04, Combs), by key: a deposit not listed is at level 0. Kept beside the map, so a cell the shell takes back keeps its comb for when the hive retakes it. */
export type Combs = Readonly<Record<string, number>>;

/** The aim (GLOSSARY.md, Aim; ADR 0025): which of the shell's cells soldiers strike, and melissae work on, first. `beeline` is the beeline's next cell (spec 04, The beeline). */
export type Aim = 'wide' | 'deposits' | 'heart' | 'beeline';

/** The aims, in the order the Front group offers them. */
export const AIMS: readonly Aim[] = ['wide', 'deposits', 'heart', 'beeline'];

/**
 * The beeline (GLOSSARY.md, Beeline; spec 04, The beeline): a chain of the shell's
 * cells, each beside the one before, the first beside the hive's ground as
 * drawn, taken in order up to and including the last; and the aim it was
 * drawn over, which the aim goes back to when it is done.
 */
export interface Beeline {
  readonly cells: readonly string[];
  readonly was: Exclude<Aim, 'beeline'>;
}

/** The builders' priority (GLOSSARY.md, Priority; spec 09, Cells): which of the hive's cells they raise first: its deposits, those of the front, or the Heart's own, which strengthens every building. */
export type Priority = 'deposits' | 'front' | 'heart';

/** The priorities, in the order the panel offers them. */
export const PRIORITIES: readonly Priority[] = ['deposits', 'front', 'heart'];

/** What is wanted of a caste: a number, or `all` there is room for. */
export type Want = number | 'all';

/** How far the two arms may raise the shell's unrest: no higher than it is (`thorns`), up to a number, or as far as it goes (null). */
export type Limit = 'thorns' | number | null;

/**
 * The orders (spec 09, Bees; spec 04, The beeline), set in tending and kept
 * by the swarm: what is wanted of each trained caste; the training queue,
 * the next bees to train, first first, each taken out as it is trained; the aim and the beeline
 * (or null; it steers only while the aim is `beeline`); how far the two
 * arms may raise unrest (`limit`, #563, #580), which a swarm clears; and the builders'
 * `priority`.
 */
export interface Orders {
  readonly wants: Readonly<Record<TrainedCaste, Want>>;
  readonly queue: readonly TrainedCaste[];
  readonly aim: Aim;
  readonly beeline: Beeline | null;
  /** Soldiers and melissae leave alone every cell of the shell's whose taking would raise its unrest past this. */
  readonly limit: Limit;
  readonly priority: Priority;
}

/** One order as a readout: its name, its setting and its effect (null when it has none). */
export interface OrderReadout {
  readonly name: string;
  readonly value: string;
  readonly effect: string | null;
}

/** A new game's orders: all of every caste, nothing in the training queue, the aim `wide`, no beeline, no limit on unrest, and the builders on the Heart first. */
export const DEFAULT_ORDERS: Orders = { wants: { nurses: 'all', builders: 'all', soldiers: 'all', chandlers: 'all', melissae: 'all', scouts: 'all' }, queue: [], aim: 'wide', beeline: null, limit: null, priority: 'heart' };

/** `orders` with no beeline: an aim of `beeline` goes back to the aim it was drawn over (spec 04, The beeline), any other aim stays. */
export const unlined = (orders: Orders): Orders => ({ ...orders, beeline: null, aim: orders.aim === 'beeline' ? (orders.beeline?.was ?? 'wide') : orders.aim });

/** The wax on each held cell (spec 09, Push back), by key: a cell not listed has none. How many walls it is depends on the shell's unrest (`husks.ts`). */
export type CellWax = Readonly<Record<string, number>>;

/** A husk in flight: the cell it flies to, the seconds before it strikes, and the demon's cell it flew from (a Halphas's or a Vepar's, spec 02, The shells' demons); absent for one from the shell's heart. */
export interface Husk {
  readonly target: string;
  readonly left: number;
  readonly from?: string;
}

/** The shell's husks (spec 09, Push back): the seconds before its heart sends its next surge, those in flight, and the seconds before each Halphas sends its next, by its cell (spec 02, The shells' demons; a Vepar sends with the surges). A shell that sends none keeps none. */
export interface ShellHusks {
  readonly next: number;
  readonly flying: readonly Husk[];
  readonly demons: Readonly<Record<string, number>>;
}

/** A held cell's level, from 0 without end, and the builder-seconds of work done toward its next (spec 09, Cells). */
export interface CellLevel {
  readonly level: number;
  readonly work: number;
}

/** Each cell's level, by key: a cell not listed is at level 0 with no work done. Kept beside the map, so a cell the shell takes back keeps what it kept (`levelKept`) for when the hive retakes it. */
export type CellLevels = Readonly<Record<string, CellLevel>>;

/** A Work's kind (GLOSSARY.md, Work; spec 09, Works). */
export type WorkKind = 'granary' | 'gatehouse' | 'onager' | 'trench' | 'spire' | 'obelisk';

/** The kinds, in the order they are offered. */
export const WORK_KINDS: readonly WorkKind[] = ['granary', 'gatehouse', 'onager', 'trench', 'spire', 'obelisk'];

/** A Work on a held cell: its kind, the builder-seconds of work done on it while it is built (0 once it stands), and whether it stands. */
export interface Groundwork {
  readonly kind: WorkKind;
  readonly work: number;
  readonly stands: boolean;
  /** Whether the Lodge doesn't count it: one a Footings brought or a Moving day left (spec 09, Heroes), or another ordered in its place. */
  readonly free?: true;
}

/** The hive's Works, by cell: one a cell at most, and none on a cell the shell holds. */
export type Groundworks = Readonly<Record<string, Groundwork>>;

/**
 * The hive's life (spec 02, The simulation): the brood, a fractional count of
 * bees, of which `trained` are whole bees of the trained castes and the rest
 * workers; `training`, the share of the next bee each building has trained
 * (spec 09, Bees); and `carry`, the milliseconds played but short of a whole one-second
 * step, kept so many small advances equal one large one. `played` counts the
 * whole steps played, and `gained` and `lost` the step at which ground last
 * changed hands each way (null if never), for the front's word. `cellsTaken`
 * and `cellsLost` count every cell that ever changed hands each way, and
 * `fellAt` is the step the shell fell at (null while it stands), for the return
 * report. `changes` keeps the latest cells that changed hands, each the step
 * it happened at and which way (`CHANGES_KEPT` of them), for the ticks on the
 * session's line: saved, so a reload keeps them.
 * `tally` counts what the hive did by itself, for the return report
 * (`tally.ts`).
 */
export interface HiveLife {
  readonly brood: number;
  readonly trained: ByCaste;
  readonly training: ByCaste;
  readonly carry: number;
  readonly played: number;
  readonly gained: number | null;
  readonly lost: number | null;
  readonly cellsTaken: number;
  readonly cellsLost: number;
  readonly fellAt: number | null;
  /** The seconds before each demon the hive has taken comes back, by its cell: under the vow's last level alone (`returning.ts`). */
  readonly returning: Readonly<Record<string, number>>;
  readonly changes: readonly HandChange[];
  readonly tally: Tally;
  /** The reliquaries this attempt has taken, by their place in the shell's list (`reliquariesOf`): each pays once an attempt. */
  readonly reliquaries: readonly number[];
}

/** A cell that changed hands: the step it happened at, whether the hive won it or lost it, and the cell's key (none from a save before version 25). */
export interface HandChange {
  readonly step: number;
  readonly won: boolean;
  readonly cell?: string;
}

/** The most changes the hive keeps: more than a hive's whole life has, for it to be played back (#594; one on Gamaliel had 407). */
export const CHANGES_KEPT = 1500;

/**
 * The hive as it stood when a focus session began or a breather was taken:
 * what the return report compares the hive's end with (`returnReport`).
 * Ground held, the cells ever taken and lost, the deposits held by yield,
 * honey, whole bees, cells to the shell's heart, the step played, royal
 * jelly, and the hive's tally.
 */
export interface ReportStart {
  readonly ground: number;
  readonly cellsTaken: number;
  readonly cellsLost: number;
  readonly deposits: Readonly<Record<'4' | '8', number>>;
  readonly honey: Num;
  readonly bees: number;
  readonly toHeart: number;
  readonly played: number;
  readonly jelly: Num;
  readonly tally: Tally;
}

/** One step of the simulation, in milliseconds. */
export const STEP_MS = 1000;

/** How far the hive is into its next step, 0 to just under 1: the play carried toward it. It follows the breather's rate and holds while nothing plays. */
export const stepShare = (state: { readonly hive: { readonly carry: number } }): number => Math.max(0, Math.min(1, state.hive.carry / STEP_MS));
