/**
 * The shells (spec 06, Shells): one table, `SHELLS`, in ladder order from
 * Propylaia, the threshold (spec 06, Propylaia, the threshold; #305), and Lilith to
 * Thaumiel, and past her the numbered shells (`shellAt`). Each entry is a shell's name, the sphere it is
 * averse to, its formation (spec 02, Formations), its holds
 * her deposit odds and her husks (Propylaia sends none). Shells differ by these alone, never by a rule. The
 * numbers are read from `TUNING` as the engine loads (the pace runner
 * patches it first). Imports only `TUNING`, the formations and the map's
 * ground (whose shells are a type alone), so every module may import it.
 */
import { rectangle, type Formation } from './formation';
import { FORMATIONS } from './formations';
import { depthOf, distance, heartOf } from './map';
import { formationAt } from './numbered-formation';
import { TUNING, type Husks } from './tuning';

/** A named shell's id, in ladder order: Propylaia, the threshold, the Qliphoth to Gha'agsheblah, Choronzon in the Abyss, then the three supernal shells. */
export type NamedShellId = 'propylaia' | 'lilith' | 'gamaliel' | 'samael' | 'aarab-zaraq' | 'thagirion' | 'golachab' | 'ghagsheblah' | 'choronzon' | 'satariel' | 'ghagiel' | 'thaumiel';

/** A numbered shell's id past Thaumiel, `shell-<place>`: `shell-11` and up, without end. */
export type NumberedShellId = `shell-${number}`;

/** A shell's id: a named shell's, or a numbered shell's. */
export type ShellId = NamedShellId | NumberedShellId;

export interface Shell {
  readonly id: ShellId;
  /** Its place on the ladder: Lilith 0, Propylaia −1 (`PROPYLAIA_PLACE`), who takes no number. */
  readonly place: number;
  readonly name: string;
  /** The sphere it is averse to (progression-map.md, The ladder); Propylaia and a numbered shell have none. */
  readonly averse: string | null;
  /** Her ground: its cells, the Heart's and her heart's (spec 02, Formations). */
  readonly formation: Formation;
  /** A shell cell's full hold: `base × growth^depth`, and the shell's heart × `heart`. */
  readonly holds: { readonly base: number; readonly growth: number; readonly heart: number };
  /** Each cell's deposit roll: ×8 at `x8`, ×4 at `x4`, else ×1. */
  readonly deposits: { readonly x8: number; readonly x4: number };
  /** What its strength and building prices are multiplied by: `ladder.prices^place`. */
  readonly prices: number;
  /** Her husks (spec 02, The tended hive, Push back): `TUNING.husks`, or her own where `TUNING.played` gives them; null for a shell that sends none (Propylaia). */
  readonly husks: Husks | null;
}

/** Each shell's id, name and sphere, in ladder order (progression-map.md, The ladder). */
const NAMES: readonly (readonly [NamedShellId, string, string | null])[] = [
  ['propylaia', 'Propylaia', null],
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

/**
 * Propylaia's place: −1, one rung below Lilith on every curve that reads a place
 * (prices, bounty), first in the holds table (`ladder.holds`), so `Shell 11`
 * keeps her number (spec 06, Propylaia, the threshold). Nothing on screen shows a place.
 */
export const PROPYLAIA_PLACE = -1;

/** Propylaia's id: the shell a new game attempts, open from the start. */
export const PROPYLAIA_ID: ShellId = 'propylaia';

/** Choronzon, the shell of Da'ath: she holds × `abyss.holds`, and her first bounty is × `abyss.bounty` (`ladder.ts`). */
export const CHORONZON: ShellId = 'choronzon';

/** The holds table's entry for `place` (#308): a named shell's own, Propylaia first; Shell 11's Thaumiel's × `ladder.numbered.holds`, and each numbered shell after × `ladder.numbered.step` a place. */
function placeHolds(place: number): number {
  const { holds, numbered } = TUNING.ladder;
  const last = holds.length - 1 + PROPYLAIA_PLACE;
  return place <= last ? holds[place - PROPYLAIA_PLACE]! : holds.at(-1)! * numbered.holds * numbered.step ** (place - last - 1);
}

/** A shell's growth of hold a depth at `place`: a named shell's own (`ladder.growth`), a numbered shell's `ladder.numbered.growth`. */
const placeGrowth = (place: number): number => TUNING.ladder.growth[place - PROPYLAIA_PLACE] ?? TUNING.ladder.numbered.growth;

/** How far a shell's first ground lies from her heart along the ground: the alarm's zero (`startToHer` in `husks.ts` reads the same). */
const reach = (shell: Shell): number => {
  const heart = heartOf(shell);
  return Math.min(...shell.formation.cells.filter((k) => depthOf(shell, k) <= 1).map((k) => distance(shell, k, heart)));
};

/**
 * Her husks past Lilith (#352), derived from Lilith's (`TUNING.husks`) by
 * rule: her alarm's steps count for Lilith's reach over hers, so at her heart
 * her husks come as soon and her scaffolds are as much dearer as Lilith's at
 * hers (`quicken`, `harder` and `dearer`, normalised); she sends them
 * `ladder.husks.every^place` further apart, a husk takes
 * `ladder.husks.takes^place` more wax, and a scaffold costs
 * `ladder.husks.scaffold^place` more honey.
 */
function derivedHusks(shell: Shell, lilith: number): Husks {
  const h = TUNING.husks;
  const k = lilith / reach(shell);
  const { every, takes, scaffold } = TUNING.ladder.husks;
  const p = shell.place;
  return { ...h, every: h.every * every ** p, quicken: h.quicken ** k, harder: h.harder ** k, dearer: h.dearer * k, takes: h.takes * takes ** p, scaffold: h.scaffold * scaffold ** p };
}

/** The shell at `place` on `formation`: her numbers as played where `TUNING.played` has them (Propylaia's and Lilith's), else holds × her place's entry in the holds table (Choronzon's × `abyss.holds` besides), growing by her place's growth a depth, prices × `ladder.prices^place` (Propylaia's as played), and her husks derived from Lilith's (`derivedHusks`). */
const shellOn = (id: ShellId, place: number, name: string, averse: string | null, formation: Formation): Shell => {
  const played = TUNING.played[id];
  const shell: Shell = {
    id,
    place,
    name,
    averse,
    formation,
    holds: played?.holds ?? { base: TUNING.holds.shell * placeHolds(place) * (id === CHORONZON ? TUNING.abyss.holds : 1), growth: placeGrowth(place), heart: TUNING.holds.shellHeart },
    deposits: played?.deposits ?? { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 },
    prices: played?.prices ?? TUNING.ladder.prices ** place,
    husks: played?.husks === undefined ? TUNING.husks : played.husks,
  };
  return played === undefined && place > 0 ? { ...shell, husks: derivedHusks(shell, LILITH_REACH()) } : shell;
};

/** Lilith's reach, the alarm's zero the derived shells' husks are normalised to, read once. */
let lilithReach: number | undefined;
const LILITH_REACH = (): number => (lilithReach ??= reach(shellOn('lilith', 0, 'Lilith', 'Malkuth', FORMATIONS.lilith)));

/** The named shells in ladder order, Propylaia, then Lilith to Thaumiel, each holding by her own entry in `ladder.holds` and `ladder.growth`, Choronzon × `abyss.holds` besides. */
export const SHELLS: readonly Shell[] = NAMES.map(([id, name, averse], i) => shellOn(id, i + PROPYLAIA_PLACE, name, averse, FORMATIONS[id]));

/** The last named shell's place: Thaumiel's, 10. Past it the ladder goes on in numbered shells, without end. */
export const LAST_NAMED = SHELLS.at(-1)!.place;

/** The numbered shell at `place` (past Thaumiel), on her formation generated by rule from the place's own seed (`formationAt`). */
const numbered = (place: number): Shell => shellOn(`shell-${place}`, place, `Shell ${place}`, null, formationAt(place));

/** Each numbered shell, built once: the map keeps a shell's grid by the shell itself. */
const NUMBERED = new Map<number, Shell>();

/** The shell at `place` on the ladder (Propylaia −1, Lilith 0): a named shell up to Thaumiel, a numbered one past her. Every reader finds a shell by its place through this. */
export function shellAt(place: number): Shell {
  if (!Number.isSafeInteger(place) || place < PROPYLAIA_PLACE) throw new Error(`no shell at place ${place}`);
  if (place <= LAST_NAMED) return SHELLS[place - PROPYLAIA_PLACE]!;
  const known = NUMBERED.get(place);
  if (known) return known;
  const shell = numbered(place);
  NUMBERED.set(place, shell);
  return shell;
}

/** The shells from Propylaia up to `place`, in ladder order. */
export const ladderTo = (place: number): readonly Shell[] => Array.from({ length: Math.max(0, place - PROPYLAIA_PLACE + 1) }, (_, i) => shellAt(i + PROPYLAIA_PLACE));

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

/**
 * The rectangles the shells stood on before #304, fixed for the attempts
 * saved on them (no longer tuned, #308): each named shell's columns and
 * rows from Lilith; a numbered shell's Thaumiel's, `numbered.columns` and
 * `.rows` more every second shell, up to `numbered.cap`.
 */
export const RECTANGLES_BEFORE_304 = {
  columns: [15, 16, 17, 19, 21, 23, 25, 41, 33, 35, 39],
  rows: [9, 9, 11, 11, 13, 13, 15, 23, 21, 21, 21],
  numbered: { columns: 6, rows: 2, cap: { columns: 61, rows: 47 } },
} as const;

/** The rectangle `shell` stood on before #304 (`RECTANGLES_BEFORE_304`). */
function rectangleOf(shell: Shell): Formation {
  const { columns: named, rows: namedRows, numbered: grow } = RECTANGLES_BEFORE_304;
  if (shell.place <= LAST_NAMED) return rectangle(named[shell.place]!, namedRows[shell.place]!);
  const steps = Math.ceil((shell.place - LAST_NAMED) / 2);
  return rectangle(Math.min(named[LAST_NAMED]! + grow.columns * steps, grow.cap.columns), Math.min(namedRows[LAST_NAMED]! + grow.rows * steps, grow.cap.rows));
}

/** Each shell as she stood before #304, and a cell of that rectangle that is not of her formation, by which a saved map shows it was laid out on the rectangle. */
const RECTANGLES = new WeakMap<Shell, { readonly shell: Shell; readonly probe: string }>();

/**
 * `shell` on the ground `cells` were laid out on: her formation, or, for an
 * attempt saved before #304 and still being played, the rectangle she stood
 * on then, so it plays on from the map's own cells to its swarm, and the
 * next attempt lays out her formation (spec 02, Formations).
 */
export function groundOf(shell: Shell, cells: Readonly<Record<string, unknown>>): Shell {
  // Propylaia came after #304: no attempt was ever laid out on a rectangle of hers.
  if (shell.place === PROPYLAIA_PLACE) return shell;
  let known = RECTANGLES.get(shell);
  if (!known) {
    const formation = rectangleOf(shell);
    const hers = new Set(shell.formation.cells);
    // Her deposit odds then: rolled on every cell, as before her deposits were fixed as played (#344).
    known = { shell: { ...shell, formation, deposits: { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 } }, probe: formation.cells.find((key) => !hers.has(key))! };
    RECTANGLES.set(shell, known);
  }
  return cells[known.probe] === undefined ? shell : known.shell;
}

/** The shell a state attempts now (`state.ladder.shell`), on the ground its map was laid out on (`groundOf`). */
export const shellOf = (state: { readonly ladder: { readonly shell: ShellId }; readonly map: { readonly cells: Readonly<Record<string, unknown>> } }): Shell =>
  groundOf(shellById(state.ladder.shell), state.map.cells);
