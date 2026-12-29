/**
 * The shells (spec 06, Shells): one table, `SHELLS`, in ladder order from
 * Propylaia, the threshold (spec 06, Propylaia, the threshold; #305), and Lilith to
 * Thaumiel, and past it the numbered shells (`shellAt`). Each entry is a shell's name, the enemy of
 * bees it is, its formation (spec 02, Formations), its holds
 * its deposit odds and its surges (Propylaia sends none). Shells differ by these alone, never by a rule. The
 * numbers are read from `TUNING` as the engine loads (the pace runner
 * patches it first). Imports only `TUNING`, the formations and the map's
 * ground (whose shells are a type alone), so every module may import it.
 */
import { HEART } from './axial';
import { byRow, rectangle, type Formation } from './formation';
import { FORMATIONS } from './formations';
import { depthOf, distance, fullShellHold, heartOf } from './map';
import { formationAt } from './numbered-formation';
import { TUNING, type Played, type Surges } from './tuning';
import { vowDemons, vowHas } from './vows';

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
  /** The enemy of bees it is named for: `the wax moth`; Propylaia and a numbered shell have none. */
  readonly creature: string | null;
  /** The shell's ground: its cells, the Heart's and its heart's (spec 02, Formations). */
  readonly formation: Formation;
  /** A shell cell's full hold: `base × growth^depth`, and the shell's heart × `heart`. */
  readonly holds: Played['holds'];
  /** Each cell's deposit roll: ×8 at `x8`, ×4 at `x4`, else ×1. */
  readonly deposits: { readonly x8: number; readonly x4: number };
  /** What its reliquary caches are multiplied by: `ladder.prices^place`. */
  readonly prices: number;
  /** The shell's surges (spec 09, Push back): `TUNING.surges`, or the shell's own where `TUNING.played` gives them; null for a shell that sends none (Propylaia). */
  readonly surges: Surges | null;
  /** The level of the vow it is met under (`underVow`): 0 with none. */
  readonly vow: number;
}

/**
 * Each shell's id, its name in the game and the enemy of bees it is, in
 * ladder order (#598). An id is the name the shell had first, kept in saves
 * and through the code and its comments: GLOSSARY.md, Shell, has the two side
 * by side.
 */
const NAMES: readonly (readonly [NamedShellId, string, string | null])[] = [
  ['propylaia', 'The Gate', null],
  ['lilith', 'Galleria', 'the wax moth'],
  ['gamaliel', 'Braula', 'the bee louse'],
  ['samael', 'Acherontia', 'the death’s-head moth'],
  ['aarab-zaraq', 'Merops', 'the bee-eater'],
  ['thagirion', 'Aethina', 'the hive beetle'],
  ['golachab', 'Philanthus', 'the beewolf'],
  ['ghagsheblah', 'Mellivora', 'the honey badger'],
  ['choronzon', 'Nosema', 'the spore'],
  ['satariel', 'Varroa', 'the mite'],
  ['ghagiel', 'Ursus', 'the bear'],
  ['thaumiel', 'Vespa', 'the hornet'],
];

/**
 * Propylaia's place: −1, one rung below Lilith on every curve that reads a place
 * (prices, bounty), first in the holds table (`ladder.holds`), so `Shell 11`
 * keeps its number (spec 06, Propylaia, the threshold). Nothing on screen shows a place.
 */
export const PROPYLAIA_PLACE = -1;

/** Propylaia's id: the shell a new game attempts, open from the start. */
export const PROPYLAIA_ID: ShellId = 'propylaia';

/** Choronzon, the shell of Da'ath: it holds × `abyss.holds`, and the shell's first bounty is × `abyss.bounty` (`ladder.ts`). */
export const CHORONZON: ShellId = 'choronzon';

/** The holds table's entry for `place` (#308): a named shell's own, Propylaia first; Shell 11's Thaumiel's × `ladder.numbered.holds`, and each numbered shell after × `ladder.numbered.step` a place. */
function placeHolds(place: number): number {
  const { holds, numbered } = TUNING.ladder;
  const last = holds.length - 1 + PROPYLAIA_PLACE;
  return place <= last ? holds[place - PROPYLAIA_PLACE]! : holds.at(-1)! * numbered.holds * numbered.step ** (place - last - 1);
}

/** A shell's growth of hold a depth at `place`: a named shell's own (`ladder.growth`), a numbered shell's `ladder.numbered.growth`. */
const placeGrowth = (place: number): number => TUNING.ladder.growth[place - PROPYLAIA_PLACE] ?? TUNING.ladder.numbered.growth;

/** How far a shell's first ground lies from its heart along the ground: the unrest's zero (`startToHeart` in `husks.ts` reads the same). */
const reach = (shell: Shell): number => {
  const heart = heartOf(shell);
  return Math.min(...shell.formation.cells.filter((k) => depthOf(shell, k) <= 1).map((k) => distance(shell, k, heart)));
};

/**
 * The shell's surges past Lilith (#352), derived from Lilith's (`TUNING.surges`) by
 * rule: its unrest's steps count for Lilith's reach over its own, so at its heart
 * its surges come as soon and as large and a husk takes as much more as
 * Lilith's at Lilith's own (`quicken`, `more` and `harder`, normalised); the shell sends
 * them `ladder.surges.every^place` further apart, and a husk takes
 * `ladder.surges.takes^place` more wax.
 */
function derivedSurges(shell: Shell, lilith: number): Surges {
  const r = TUNING.surges;
  const k = lilith / reach(shell);
  const { every, takes } = TUNING.ladder.surges;
  const p = shell.place;
  return { ...r, every: r.every * every ** p, quicken: r.quicken ** k, more: r.more / k, harder: r.harder ** k, takes: r.takes * takes ** p };
}

/** The shell at `place` on `formation`: its numbers as played where `TUNING.played` has them (Propylaia's and Lilith's), else holds × its place's entry in the holds table (Choronzon's × `abyss.holds` besides), growing by its place's growth a depth, prices × `ladder.prices^place` (Propylaia's as played), and its surges derived from Lilith's (`derivedSurges`). */
const shellOn = (id: ShellId, place: number, name: string, creature: string | null, formation: Formation): Shell => {
  const played = TUNING.played[id];
  const shell: Shell = {
    id,
    place,
    name,
    creature,
    formation,
    holds: played?.holds ?? { base: TUNING.holds.shell * placeHolds(place) * (id === CHORONZON ? TUNING.abyss.holds : 1), growth: placeGrowth(place), heart: TUNING.holds.shellHeart },
    deposits: played?.deposits ?? { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 },
    prices: played?.prices ?? TUNING.ladder.prices ** place,
    surges: played?.surges === undefined ? TUNING.surges : played.surges,
    vow: 0,
  };
  return played === undefined && place > 0 ? { ...shell, surges: derivedSurges(shell, LILITH_REACH()) } : shell;
};

/** Lilith's reach, the unrest's zero the derived shells' surges are normalised to, read once. */
let lilithReach: number | undefined;
const LILITH_REACH = (): number => (lilithReach ??= reach(shellOn('lilith', 0, 'Galleria', null, FORMATIONS.lilith)));

/** The named shells in ladder order, Propylaia, then Lilith to Thaumiel, each holding by its own entry in `ladder.holds` and `ladder.growth`, Choronzon × `abyss.holds` besides. */
export const SHELLS: readonly Shell[] = NAMES.map(([id, name, creature], i) => shellOn(id, i + PROPYLAIA_PLACE, name, creature, FORMATIONS[id]));

/** The last named shell's place: Thaumiel's, 10. Past it the ladder goes on in numbered shells, without end. */
export const LAST_NAMED = SHELLS.at(-1)!.place;

/** The numbered shell at `place` (past Thaumiel), on its formation generated by rule from the place's own seed (`formationAt`). */
const numbered = (place: number): Shell => shellOn(`shell-${place}`, place, `Hollow ${place}`, null, formationAt(place));

/** Each numbered shell, built once: the map keeps a shell's grid by the shell itself. */
const NUMBERED = new Map<number, Shell>();

/** The shell at `place` on the ladder (Propylaia −1, Lilith 0): a named shell up to Thaumiel, a numbered one past it. Every reader finds a shell by its place through this. */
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

/** Each shell as it stood before #304, and a cell of that rectangle that is not of its formation, by which a saved map shows it was laid out on the rectangle. */
const RECTANGLES = new WeakMap<Shell, { readonly shell: Shell; readonly probe: string }>();

/** The shells whose formations #489 drew again: how many cells the one before had, and its shell's heart. */
const REDRAWN: Readonly<Record<string, { readonly cells: number; readonly heart: string }>> = { thagirion: { cells: 84, heart: '8,0' }, golachab: { cells: 120, heart: '16,0' } };
const BEFORE_489 = new WeakMap<Shell, Shell>();

/** `shell` on the formation it had before #489, read from the map itself: Plain, with no demon, so a hive under way plays on to its swarm. */
function redrawn(shell: Shell, cells: Readonly<Record<string, unknown>>, heart: string): Shell {
  let known = BEFORE_489.get(shell);
  if (!known) BEFORE_489.set(shell, (known = { ...shell, formation: { cells: Object.keys(cells).sort(byRow), hiveHeart: HEART, shellHeart: heart } }));
  return known;
}

/**
 * `shell` on the ground `cells` were laid out on: its formation, or, for an
 * attempt saved before #304 and still being played, the rectangle it stood
 * on then, so it plays on from the map's own cells to its swarm, and the
 * next attempt lays out its formation (spec 02, Formations).
 */
export function groundOf(shell: Shell, cells: Readonly<Record<string, unknown>>): Shell {
  // Propylaia came after #304: no attempt was ever laid out on a rectangle of the shell's.
  if (shell.place === PROPYLAIA_PLACE) return shell;
  const old = REDRAWN[shell.id];
  if (old !== undefined && cells[old.heart] !== undefined && Object.keys(cells).length === old.cells) return redrawn(shell, cells, old.heart);
  let known = RECTANGLES.get(shell);
  if (!known) {
    const formation = rectangleOf(shell);
    const own = new Set(shell.formation.cells);
    // The shell's deposit odds then: rolled on every cell, as before its deposits were fixed as played (#344).
    known = { shell: { ...shell, formation, deposits: { x8: TUNING.deposits.x8, x4: TUNING.deposits.x4 } }, probe: formation.cells.find((key) => !own.has(key))! };
    RECTANGLES.set(shell, known);
  }
  return cells[known.probe] === undefined ? shell : known.shell;
}

/** Each shell under each level of the vow, built once: what is read of a shell is kept by the shell itself. */
const VOWED = new WeakMap<Shell, Map<number, Shell>>();

/**
 * `shell` as a vow at `vow` leaves it (#623): it holds as the shell that many
 * places up the ladder does, from the same first ground to a heart as strong
 * over its own depth, and its husks take as much; more of its demon sites
 * are filled; and from the level that starts its unrest higher, one that sent
 * no surges sends them. Itself with none.
 */
export function underVow(shell: Shell, vow: number): Shell {
  if (!(vow > 0)) return shell;
  let byLevel = VOWED.get(shell);
  if (!byLevel) VOWED.set(shell, (byLevel = new Map()));
  const known = byLevel.get(vow);
  if (known) return known;
  const as = shellAt(shell.place + vow);
  // What grows from `from` to `to` in `steps` of a rate, as that rate.
  const over = (from: number, to: number, steps: number): number => (to / from) ** (1 / steps);
  const { heart } = shell.holds;
  const holds = { ...shell.holds, base: as.holds.base, growth: over(as.holds.base * heart, fullShellHold(as, heartOf(as)).toNumber(), depthOf(shell, heartOf(shell))) };
  const own = shell.surges ?? (vowHas(vow, 'unrest') ? as.surges : null);
  const surges = own === null || as.surges === null ? null : { ...own, takes: Math.max(own.takes, as.surges.takes), harder: as.surges.harder ** (reach(as) / reach(shell)) };
  const { demons, filled } = shell.formation;
  const formation = { ...shell.formation, filled: (filled ?? demons?.length ?? 0) + vowDemons(vow) };
  const vowed = { ...shell, holds, surges, formation, vow };
  byLevel.set(vow, vowed);
  return vowed;
}

/** The shell a state attempts now (`state.ladder.shell`) under its vow, on the ground its map was laid out on (`groundOf`). */
export const shellOf = (state: { readonly vow: number; readonly ladder: { readonly shell: ShellId }; readonly map: { readonly cells: Readonly<Record<string, unknown>> } }): Shell =>
  groundOf(underVow(shellById(state.ladder.shell), state.vow), state.map.cells);
