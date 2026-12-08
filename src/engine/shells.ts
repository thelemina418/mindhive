/**
 * The shells (spec 06, Shells): one table, `SHELLS`, in ladder order from
 * Lilith to Thaumiel, and past her the numbered shells (`shellAt`). Each entry is a shell's name, the sphere it is
 * averse to, its columns and rows, its holds, its push back and its deposit
 * odds. Shells differ by these alone, never by a rule. The numbers are read
 * from `TUNING` as the engine loads (the pace runner patches it first).
 * Imports only `TUNING`, so every module may import it.
 */
import { TUNING } from './tuning';

/** A named shell's id, in ladder order: the Qliphoth to Gha'agsheblah, Choronzon in the Abyss, then the three supernal shells. */
export type NamedShellId = 'lilith' | 'gamaliel' | 'samael' | 'aarab-zaraq' | 'thagirion' | 'golachab' | 'ghagsheblah' | 'choronzon' | 'satariel' | 'ghagiel' | 'thaumiel';

/** A numbered shell's id past Thaumiel, `shell-<place>`: `shell-11` and up, without end. */
export type NumberedShellId = `shell-${number}`;

/** A shell's id: a named shell's, or a numbered shell's. */
export type ShellId = NamedShellId | NumberedShellId;

export interface Shell {
  readonly id: ShellId;
  /** Its place on the ladder: Lilith 0. */
  readonly place: number;
  readonly name: string;
  /** The sphere it is averse to (progression-map.md, The ladder); a numbered shell has none. */
  readonly averse: string | null;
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
const NAMES: readonly (readonly [NamedShellId, string, string])[] = [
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

/** The shell at `place` with its grid: holds × `ladder.holds^place` (Choronzon's × `abyss.holds` besides) and prices × `ladder.prices^place`. */
const shellOn = (id: ShellId, place: number, name: string, averse: string | null, columns: number, rows: number): Shell => ({
  id,
  place,
  name,
  averse,
  columns,
  rows,
  holds: { base: TUNING.holds.shell * TUNING.ladder.holds ** place * (id === CHORONZON ? TUNING.abyss.holds : 1), growth: TUNING.holds.growth, heart: TUNING.holds.shellHeart },
  pushBack: { base: TUNING.pushBack.base, growth: TUNING.pushBack.growth },
  deposits: { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 },
  prices: TUNING.ladder.prices ** place,
});

/** The named shells in ladder order, Lilith to Thaumiel. Lilith's entry is chunk 05's tables; each later one holds harder by `ladder.holds` a place, Choronzon × `abyss.holds` besides. */
export const SHELLS: readonly Shell[] = NAMES.map(([id, name, averse], place) => shellOn(id, place, name, averse, TUNING.ladder.columns[place]!, TUNING.ladder.rows[place]!));

/** The last named shell's place: Thaumiel's. Past it the ladder goes on in numbered shells, without end. */
export const LAST_NAMED = SHELLS.length - 1;

/**
 * The numbered shell at `place` (past Thaumiel): Thaumiel's grid with
 * `ladder.numbered.columns` and `.rows` more every second shell, Shell 11
 * first (#291), up to `ladder.numbered.cap`; past it larger only in holds and prices.
 */
function numbered(place: number): Shell {
  const top = SHELLS[LAST_NAMED]!;
  const { columns, rows, cap } = TUNING.ladder.numbered;
  const steps = Math.ceil((place - LAST_NAMED) / 2);
  return shellOn(`shell-${place}`, place, `Shell ${place}`, null, Math.min(top.columns + columns * steps, cap.columns), Math.min(top.rows + rows * steps, cap.rows));
}

/** Each numbered shell, built once: the map keeps a shell's grid by the shell itself. */
const NUMBERED = new Map<number, Shell>();

/** The shell at `place` on the ladder (Lilith 0): a named shell up to Thaumiel, a numbered one past her. Every reader finds a shell by its place through this. */
export function shellAt(place: number): Shell {
  if (!Number.isSafeInteger(place) || place < 0) throw new Error(`no shell at place ${place}`);
  if (place <= LAST_NAMED) return SHELLS[place]!;
  const known = NUMBERED.get(place);
  if (known) return known;
  const shell = numbered(place);
  NUMBERED.set(place, shell);
  return shell;
}

/** The shells from Lilith up to `place`, in ladder order. */
export const ladderTo = (place: number): readonly Shell[] => Array.from({ length: Math.max(0, place + 1) }, (_, p) => shellAt(p));

/** The place a numbered id names (`shell-11` and up, written plainly), or null. */
function numberedPlace(x: string): number | null {
  const digits = /^shell-([1-9]\d*)$/.exec(x)?.[1];
  if (digits === undefined) return null;
  const place = Number(digits);
  return Number.isSafeInteger(place) && place > LAST_NAMED ? place : null;
}

/** Whether `x` names a shell of the ladder: a named shell's id, or a numbered one's. */
export const isShellId = (x: unknown): x is ShellId => typeof x === 'string' && (SHELLS.some((s) => s.id === x) || numberedPlace(x) !== null);

/** The shell with id `id`. */
export function shellById(id: ShellId): Shell {
  const shell = SHELLS.find((s) => s.id === id);
  if (shell) return shell;
  const place = numberedPlace(id);
  if (place === null) throw new Error(`no shell ${String(id)}`);
  return shellAt(place);
}

/** The shell a state attempts now (`state.ladder.shell`). */
export const shellOf = (state: { readonly ladder: { readonly shell: ShellId } }): Shell => shellById(state.ladder.shell);
