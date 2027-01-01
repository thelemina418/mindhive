/**
 * What a hive's Hero and its abilities change about a second, read as one
 * set (`Acting`), which `play` and every readout take, so both read the
 * same. A Hero's part is `hero-rules.ts`'s, the abilities' `ability-rules.ts`'s.
 * Pure.
 */
import type { Research } from './research-state';
import { TUNING } from './tuning';

/** Every change to a second: 1, none or false where nothing acts. */
export interface Acting {
  /** The soldiers' strike, × this: War cry's. */
  readonly strike: number;
  /** The shell's cell that takes × `takes` of what is worn off it, or none: Quarry's. */
  readonly quarry: { readonly cell: string; readonly takes: number } | null;
  /** Whether soldiers, and melissae, crowding work in full: Charge's. */
  readonly charge: { readonly soldiers: boolean; readonly melissae: boolean };
  /** The cells no husk can take: Sanctuary's. */
  readonly sanctuary: ReadonlySet<string>;
  /** Whether Works move up onto the cells taken beside them, and each leaves one like it behind: Moving day's. */
  readonly moving: { readonly leaves: boolean } | null;
  /** The cells whose Work adds × `by` of what it adds: Keystone's. */
  readonly keystone: { readonly cells: readonly string[]; readonly by: number } | null;
  /** The hatching and the training, × these: High summer's. */
  readonly hatch: number;
  readonly train: number;
  /** What a share of the workers crowding the honey do instead (`calledFrom`): Call to arms's. */
  readonly crowd: 'strike' | 'wax' | null;
  /** Whether the shell sends no husk: Stillness's. */
  readonly still: boolean;
  /** The shell's cells that turn less away, each with the share less, 1 for one that turns nothing: Breach's. */
  readonly breached: ReadonlyMap<string, number>;
  /** What each husk that dies on wax does: the minutes of strike it costs the front, and those it cuts off every cooldown. Riposte's. */
  readonly riposte: { readonly strike: number; readonly cools: number } | null;
  /** What a cell taken starts with besides the level of the best beside it: its walls, and whether a Work. Footings'. */
  readonly footings: { readonly walls: number; readonly work: boolean } | null;
  /** How much faster wax is laid, whether it costs no honey, and the walls more a cell holds: Buttress's. */
  readonly wax: { readonly faster: number; readonly free: boolean; readonly walls: number };
  /** Whether workers crowding the honey work in full, and what a deposit gives, × this: Honeyflow's. */
  readonly flow: { readonly full: boolean; readonly deposits: number };
  /** The shell's cells that recover nothing: all of them, or the one named. */
  readonly unhealed: 'all' | string | null;
  /** What every cell that is no deposit gives, × this: Open meadow's. */
  readonly meadow: number;
  /** Each building's room, × this, and the share of the hive that stays workers: Quick studies'. */
  readonly room: number;
  readonly stay: number;
  /** Added to what each level of the Heart's cell multiplies every caste's work by: Foundations'. */
  readonly core: number;
  /** The soldiers' strike at the first cell of their aim, × this: Spearhead's. */
  readonly spear: number;
  /** The share of every strike rating that counts: Rams'. */
  readonly rams: number;
  /** Whether strike ratings count for nothing where melissae work: Unveiling's. */
  readonly unveils: boolean;
  /** What a melissa past the places does, of one in them: Choir's. */
  readonly choir: number;
  /** The walls a cell holds, × `holds`, and the wax a husk takes, × `takes`: Thick wax's. */
  readonly thick: { readonly holds: number; readonly takes: number };
  /** The share of its full hold a husk that dies on wax burns off each of the shell's cells beside it: Burning wax's. */
  readonly burns: number;
  /** The pollen a scout brings, and what a pollen cell taken pays, × this: Full baskets'. */
  readonly baskets: number;
  /** The strike and the magic on a cell where scouts are, × this: Waggle dance's. */
  readonly waggle: number;
  /** How many times each building's boost is done: its caste's work, × `TUNING.research.gives` for each (`workings`). */
  readonly endless: Research['endless'];
}

/** What a hive with no Hero ability under way and no ability taken has. */
export const NOT_ACTING: Acting = {
  strike: 1,
  quarry: null,
  charge: { soldiers: false, melissae: false },
  sanctuary: new Set(),
  moving: null,
  keystone: null,
  hatch: 1,
  train: 1,
  crowd: null,
  still: false,
  breached: new Map(),
  riposte: null,
  footings: null,
  wax: { faster: 1, free: false, walls: 0 },
  flow: { full: false, deposits: 1 },
  unhealed: null,
  meadow: 1,
  room: 1,
  stay: TUNING.levers.workers,
  core: 0,
  spear: 1,
  rams: 1,
  unveils: false,
  choir: TUNING.crowd.does,
  thick: { holds: 1, takes: 1 },
  burns: 0,
  baskets: 1,
  waggle: 1,
  endless: {},
};
