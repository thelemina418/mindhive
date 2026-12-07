/**
 * The shells (spec 06, Shells): one table, `SHELLS`, in ladder order from
 * Lilith to Thaumiel. Each entry is a shell's name, the sphere it is
 * averse to, its columns and rows, its holds, its push back and its deposit
 * odds. Shells differ by these alone, never by a rule. The numbers are read
 * from `TUNING` as the engine loads (the pace runner patches it first).
 * Imports only `TUNING`, so every module may import it.
 */
import { TUNING } from './tuning';

/** A shell's id, in ladder order: the Qliphoth to Gha'agsheblah, Choronzon in the Abyss, then the three supernal shells. */
export type ShellId = 'lilith' | 'gamaliel' | 'samael' | 'aarab-zaraq' | 'thagirion' | 'golachab' | 'ghagsheblah' | 'choronzon' | 'satariel' | 'ghagiel' | 'thaumiel';

export interface Shell {
  readonly id: ShellId;
  /** Its place on the ladder: Lilith 0. */
  readonly place: number;
  readonly name: string;
  /** The sphere it is averse to (progression-map.md, The ladder). */
  readonly averse: string;
  readonly columns: number;
  readonly rows: number;
  /** A shell cell's full hold: `base × growth^depth`, and the shell's heart × `heart`. */
  readonly holds: { readonly base: number; readonly growth: number; readonly heart: number };
  /** Each shell cell presses `base × growth^depth` hold/s on each hive cell beside it. */
  readonly pushBack: { readonly base: number; readonly growth: number };
  /** Each cell's deposit roll: ×8 at `x8`, ×4 at `x4`, else ×1. */
  readonly deposits: { readonly x8: number; readonly x4: number };
  /** What its strength and building prices are multiplied by: `ladder.prices^place`. */
  readonly prices: number;
}

/** Each shell's id, name and sphere, in ladder order (progression-map.md, The ladder). */
const NAMES: readonly (readonly [ShellId, string, string])[] = [
  ['lilith', 'Lilith', 'Malkuth'],
  ['gamaliel', 'Gamaliel', 'Yesod'],
  ['samael', 'Samael', 'Hod'],
  ['aarab-zaraq', "A'arab Zaraq", 'Netzach'],
  ['thagirion', 'Thagirion', 'Tiphareth'],
  ['golachab', 'Golachab', 'Geburah'],
  ['ghagsheblah', "Gha'agsheblah", 'Chesed'],
  ['choronzon', 'Choronzon', "Da'ath"],
  ['satariel', 'Satariel', 'Binah'],
  ['ghagiel', 'Ghagiel', 'Chokmah'],
  ['thaumiel', 'Thaumiel', 'Kether'],
];

/** Choronzon, the shell of Da'ath: she holds × `abyss.holds`, and her first bounty is × `abyss.bounty` (`ladder.ts`). */
export const CHORONZON: ShellId = 'choronzon';

/** The ladder's shells in order. Lilith's entry is chunk 05's tables; each later one holds harder by `ladder.holds` a place, Choronzon × `abyss.holds` besides. */
export const SHELLS: readonly Shell[] = NAMES.map(([id, name, averse], place) => ({
  id,
  place,
  name,
  averse,
  columns: TUNING.ladder.columns[place]!,
  rows: TUNING.ladder.rows[place]!,
  holds: { base: TUNING.holds.shell * TUNING.ladder.holds ** place * (id === CHORONZON ? TUNING.abyss.holds : 1), growth: TUNING.holds.growth, heart: TUNING.holds.shellHeart },
  pushBack: { base: TUNING.pushBack.base, growth: TUNING.pushBack.growth },
  deposits: { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 },
  prices: TUNING.ladder.prices ** place,
}));

/** The highest place on the ladder with a shell: Thaumiel's. A reader that walks the ladder stops here. */
export const TOP_PLACE = SHELLS.length - 1;

/** The shell at `place` on the ladder (Lilith 0). Every reader finds a shell by its place through this. */
export function shellAt(place: number): Shell {
  const shell = SHELLS[place];
  if (!shell) throw new Error(`no shell at place ${place}`);
  return shell;
}

/** The shells from Lilith up to `place`, or to the top of the ladder if that is lower, in ladder order. */
export const ladderTo = (place: number): readonly Shell[] => Array.from({ length: Math.max(0, Math.min(place, TOP_PLACE) + 1) }, (_, p) => shellAt(p));

/** Whether `x` names a shell of the ladder. */
export const isShellId = (x: unknown): x is ShellId => SHELLS.some((s) => s.id === x);

/** The shell with id `id`. */
export function shellById(id: ShellId): Shell {
  const shell = SHELLS.find((s) => s.id === id);
  if (!shell) throw new Error(`no shell ${String(id)}`);
  return shell;
}

/** The shell a state attempts now (`state.ladder.shell`). */
export const shellOf = (state: { readonly ladder: { readonly shell: ShellId } }): Shell => shellById(state.ladder.shell);
