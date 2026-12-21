/**
 * The hive's part of the game state: its strength (spec 05), buildings and
 * sites, orders (spec 04), life (spec 02), and the return report's start.
 * Types and constants only; `state.ts` re-exports them.
 */
import type { Num } from './num';
import { TUNING } from './tuning';
import type { Tally } from './tally';
import type { Planet } from './planets';

/** A kind of strength (GLOSSARY.md, Strength). */
export type StrengthKind = 'foragers' | 'craft' | 'stingers' | 'brood' | 'waxProcessing';

/** The kinds, in the order the strength panel lists them: wax processing last, shown only on a shell that sends husks. */
export const STRENGTH_KINDS: readonly StrengthKind[] = ['foragers', 'craft', 'stingers', 'brood', 'waxProcessing'];

/** The strength held: a whole level of each kind, and the propolis bought, all from 0. */
export interface Strength {
  readonly levels: Readonly<Record<StrengthKind, number>>;
  readonly propolis: number;
}

/** A new attempt's strength: no levels, no points. */
export const NO_STRENGTH: Strength = { levels: { foragers: 0, craft: 0, stingers: 0, brood: 0, waxProcessing: 0 }, propolis: 0 };

/** A building's kind (spec 04, The tended hive, Building kinds). */
export type BuildingKind = 'nursery' | 'lodge' | 'armoury' | 'chandlery' | 'nectary';

/** The kinds, in the order the buildings panel and the report list them. */
export const BUILDING_KINDS: readonly BuildingKind[] = ['nursery', 'lodge', 'armoury', 'chandlery', 'nectary'];

/** The buildings standing, or the sites marked: each cell key with its kind. */
export type Buildings = Readonly<Record<string, BuildingKind>>;

/**
 * The attempt's Temenos mark (spec 04, Placement and sites): `unspent` for an
 * attempt begun with Temenos held, `none` for one begun without it. Since a
 * building costs no honey (spec 04, The tended hive) it pays for nothing and
 * is never `spent`; a save that holds it keeps it.
 */
export type TemenosMark = 'unspent' | 'spent' | 'none';

/** Each held deposit's comb level (spec 04, Combs and propolis), by key: a deposit not listed is at level 0. Kept beside the map, so a cell she takes back keeps its comb for when the hive retakes it. */
export type Combs = Readonly<Record<string, number>>;

/** What a talisman costs (spec 07): 1 point a step on its area, 2 a rule on its area (#428), 3 a landmark the rest of the game answers to (#433). */
export type TalismanPoints = 1 | 2 | 3;

/** A talisman placed (spec 07, Talismans; ADR 0029): its planet, the held cell it stands on and the points it cost. */
export interface Talisman {
  readonly planet: Planet;
  readonly cell: string;
  readonly points: TalismanPoints;
}

/** A count for each kind: deployments, or buildings lost. */
export type ByKind = Readonly<Record<BuildingKind, number>>;

/** None of any kind. */
export const NO_KINDS: ByKind = { nursery: 0, lodge: 0, armoury: 0, chandlery: 0, nectary: 0 };

/** The aim (GLOSSARY.md, Aim; ADR 0025): which front cells the soldiers strike first. `beeline` is the beeline's next cell (spec 04, The beeline). */
export type Aim = 'wide' | 'deposits' | 'heart' | 'beeline';

/** The aims, in the order the Front group offers them. */
export const AIMS: readonly Aim[] = ['wide', 'deposits', 'heart', 'beeline'];

/**
 * The beeline (GLOSSARY.md, Beeline; spec 04, The beeline): a chain of her
 * cells, each beside the one before, the first beside the hive's ground as
 * drawn, taken in order up to and including the last; and the aim it was
 * drawn over, which the aim goes back to when it is done.
 */
export interface Beeline {
  readonly cells: readonly string[];
  readonly was: Exclude<Aim, 'beeline'>;
}

/** The two castes the player sets a number for (spec 04, The tended hive, Orders): every other bee is a worker or a soldier. */
export type Kept = 'nurses' | 'builders';

/** The kept castes, in the order a new attempt offers them a new bee. */
export const KEPT: readonly Kept[] = ['nurses', 'builders'];

/** What a kept caste wants of the new bees: a number hatched up to, or `all` its room. */
export type Want = number | 'all';

/**
 * The orders (spec 04, The tended hive, Orders): the caste mix, the aim and
 * the beeline (or null; it steers only while the aim is `beeline`). The caste mix is the soldiers'
 * share of the workers and soldiers together in whole percent (0 to 100 in
 * steps of 5), kept to every second; `onlyUsable`, never more soldiers than the
 * front can use; what the nurses and the builders want of the new bees; and
 * which of the two is offered a new bee `first`. `buildUp` is the build-up
 * order, the cells of the buildings to build up, one level an entry, first
 * first; `train`, the champions' training tick box; `keep`, the walls the
 * hive keeps on each of its cells of the front, a number or `all` a cell
 * can hold (the tick box).
 */
export interface Orders {
  readonly soldiers: number;
  readonly onlyUsable: boolean;
  readonly nurses: Want;
  readonly builders: Want;
  readonly first: Kept;
  readonly aim: Aim;
  readonly beeline: Beeline | null;
  readonly buildUp: readonly string[];
  readonly train: boolean;
  readonly keep: Want;
}

/** One order as a readout: its name, its setting and its effect (null when it has none). */
export interface OrderReadout {
  readonly name: string;
  readonly value: string;
  readonly effect: string | null;
}

/** A new attempt's orders, as played: the soldiers' share `TUNING.castes.soldiers` kept to what the front can use, nurses first, both kept castes at all their room, the aim `wide`, no beeline, nothing in the build-up order, the champions' training on, and every wall a cell can hold kept. */
export const DEFAULT_ORDERS: Orders = { soldiers: Math.round(TUNING.castes.soldiers * 100), onlyUsable: true, nurses: 'all', builders: 'all', first: 'nurses', aim: 'wide', beeline: null, buildUp: [], train: true, keep: 'all' };

/** `orders` with no beeline: an aim of `beeline` goes back to the aim it was drawn over (spec 04, The beeline), any other aim stays. */
export const unlined = (orders: Orders): Orders => ({ ...orders, beeline: null, aim: orders.aim === 'beeline' ? (orders.beeline?.was ?? 'wide') : orders.aim });

/** A held cell's wax (spec 02, The tended hive, Push back): the wax in its walls, filled from the innermost out, and how many of its walls have a scaffold. */
export interface Walls {
  readonly wax: number;
  readonly scaffolds: number;
}

/** Each held cell's walls, by key: a cell not listed has none. */
export type CellWalls = Readonly<Record<string, Walls>>;

/** A husk in flight: the cell it flies to, the seconds before it strikes, and the demon's cell it flew from (a Halphas's or a Vepar's, spec 02, The shells' demons); absent for one from her heart. */
export interface Husk {
  readonly target: string;
  readonly left: number;
  readonly from?: string;
}

/** Her husks (spec 02, The tended hive, Push back): the seconds before her heart sends the next, those in flight, and the seconds before each demon sending husks of its own sends its next, by its cell (spec 02, The shells' demons). A shell that sends none keeps none. */
export interface HerHusks {
  readonly next: number;
  readonly flying: readonly Husk[];
  readonly demons: Readonly<Record<string, number>>;
}

/** A held cell's level, 0 to 3, and the builder-seconds of work done toward its next (spec 02, The tended hive, Levels and warmth). */
export interface CellLevel {
  readonly level: number;
  readonly work: number;
}

/** Each cell's level, by key: a cell not listed is at level 0 with no work done. Kept beside the map, so a cell she takes back keeps its level for when the hive retakes it. */
export type CellLevels = Readonly<Record<string, CellLevel>>;

/** Each building's or site's level and the builder-seconds done toward its next, by its cell (spec 04, The tended hive, Levels): one not listed stands at level 1 with no work done. */
export type BuildingLevels = Readonly<Record<string, CellLevel>>;

/** The propolis a building or site holds, by cell, where it was placed for its price as a further copy (spec 04, Late buildings). */
export type PropolisHeld = Readonly<Record<string, number>>;

/**
 * The hive's life (spec 02, The simulation): the brood, a fractional count of
 * bees, of which `builders` and `nurses` are whole bees of their castes and
 * the rest the pool of workers and soldiers, split by the soldiers' share
 * (spec 04, The tended hive, Orders); and `carry`, the milliseconds played but short of a whole one-second
 * step, kept so many small advances equal one large one. `played` counts the
 * whole steps played, and `gained` and `lost` the step at which ground last
 * changed hands each way (null if never), for the front's word. `cellsTaken`
 * and `cellsLost` count every cell that ever changed hands each way, and
 * `fellAt` is the step the shell fell at (null while it stands), for the return
 * report. `changes` keeps the latest cells that changed hands, each the step
 * it happened at and which way (`CHANGES_KEPT` of them), for the ticks on the
 * session's line: saved, so a reload keeps them. `deployed` counts every building ever deployed, and `buildingsLost` every
 * one lost with its ground, by kind, for the return report. `champions` are
 * whole bees trained from soldiers, out of the pool (spec 04, The tended
 * hive, Building kinds); `raising`, whether the builders were at the build-up
 * order's first building the last second, in a stretch. `tally` counts what
 * the hive did by itself, for the return report (`tally.ts`).
 */
export interface HiveLife {
  readonly brood: number;
  readonly builders: number;
  readonly nurses: number;
  readonly champions: number;
  readonly raising: boolean;
  readonly carry: number;
  readonly played: number;
  readonly gained: number | null;
  readonly lost: number | null;
  readonly cellsTaken: number;
  readonly cellsLost: number;
  readonly fellAt: number | null;
  readonly changes: readonly HandChange[];
  readonly deployed: ByKind;
  readonly buildingsLost: ByKind;
  readonly tally: Tally;
  /** The reliquaries this attempt has taken, by their place in her list (`reliquariesOf`): each pays once an attempt. */
  readonly reliquaries: readonly number[];
  /** Teth's soldiers (spec 06, The paths' virtues): bees Largitas hatched under Teth, soldiers of the hive from then on whatever the caste mix, among the brood's pool. */
  readonly sworn: number;
}

/** A cell that changed hands: the step it happened at, whether the hive won it or lost it, and the cell's key (none from a save before version 25). */
export interface HandChange {
  readonly step: number;
  readonly won: boolean;
  readonly cell?: string;
}

/** The most changes the hive keeps: more than a session's line has room for. */
export const CHANGES_KEPT = 240;

/**
 * The hive as it stood when a focus session began or a breather was taken:
 * what the return report compares the hive's end with (`returnReport`).
 * Ground held, the cells ever taken and lost, the deposits held by yield,
 * honey, whole bees, cells to the shell's heart, the step played, the
 * buildings deployed and lost so far by kind, royal jelly, and the hive's
 * tally.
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
  readonly deployed: ByKind;
  readonly buildingsLost: ByKind;
  readonly jelly: Num;
  readonly tally: Tally;
}
