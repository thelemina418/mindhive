/**
 * The paths' virtues (spec 06, The paths' virtues; #432): each of the Tree's
 * twenty-two paths carries one rule joining its two spheres' virtues, opened
 * by its two shells' first defeats alone, with no ranks of its own and no
 * choice, so always on. Whether a path is open is read from the defeats
 * every time, never stored. Built from Tav to Kaph, the fourteen open by
 * Gha'agsheblah's fall (#449); Cheth to Gimel wait for the supernal shells
 * and stay unopened. What each does is read where its rule acts (`sway.ts`,
 * `husks.ts`, `regnum.ts`, `play.ts`, `combs.ts`). Pure.
 */
import { shellById, type NamedShellId } from './shells';
import type { GameState } from './state';

/** A path, by its Hebrew letter. */
export type PathId =
  | 'tav' | 'shin' | 'resh' | 'qoph' | 'tzaddi' | 'peh' | 'ayin' | 'samekh' | 'nun' | 'lamed' | 'mem' | 'teth' | 'yod' | 'kaph'
  | 'cheth' | 'zain' | 'daleth' | 'heh' | 'vav' | 'aleph' | 'beth' | 'gimel';

/** One path: its letter, its two spheres (the upper first) with the shells averse to them, its rule as the Tree reads it, and whether it is built. */
export interface PathRow {
  readonly id: PathId;
  readonly name: string;
  readonly between: readonly [string, string];
  readonly shells: readonly [NamedShellId, NamedShellId];
  readonly rule: string;
  readonly built: boolean;
}

/** Each sphere's shell: the one averse to it, whose first defeat redeems it. */
const SHELL_OF: Readonly<Record<string, NamedShellId>> = {
  Kether: 'thaumiel', Chokmah: 'ghagiel', Binah: 'satariel', Chesed: 'ghagsheblah', Geburah: 'golachab', Tiphareth: 'thagirion',
  Netzach: 'aarab-zaraq', Hod: 'samael', Yesod: 'gamaliel', Malkuth: 'lilith',
};

const row = (id: PathId, name: string, upper: string, lower: string, rule: string, built = true): PathRow => ({ id, name, between: [upper, lower], shells: [SHELL_OF[upper]!, SHELL_OF[lower]!], rule, built });

/** The twenty-two, in the order they open (spec 06, The paths' virtues: When they open). */
export const PATHS: readonly PathRow[] = [
  row('tav', 'Tav', 'Yesod', 'Malkuth', "Somnium's picked blessings are also stronger through an attempt's first session"),
  row('shin', 'Shin', 'Hod', 'Malkuth', "her alarm stands one step lower for each of Regnum's cells"),
  row('resh', 'Resh', 'Hod', 'Yesod', 'her alarm rises no step during a breather; the steps come when it ends'),
  row('qoph', 'Qoph', 'Netzach', 'Malkuth', "Regnum's cells reach first for the deposit nearest the Heart"),
  row('tzaddi', 'Tzaddi', 'Netzach', 'Yesod', 'during a breather every comb gives honey as if one level higher'),
  row('peh', 'Peh', 'Netzach', 'Hod', 'taking a deposit never raises her alarm'),
  row('ayin', 'Ayin', 'Tiphareth', 'Hod', 'Claritas reaches one cell further for each rank of Silentium'),
  row('samekh', 'Samekh', 'Tiphareth', 'Yesod', 'during a breather warmth loses nothing across any held cell'),
  row('nun', 'Nun', 'Tiphareth', 'Netzach', "a deposit inside Claritas's reach starts one comb level higher"),
  row('lamed', 'Lamed', 'Geburah', 'Tiphareth', 'a cell just taken is as warm as the Heart for the rest of that session'),
  row('mem', 'Mem', 'Geburah', 'Hod', "each demon's fall takes one step off her alarm"),
  row('teth', 'Teth', 'Chesed', 'Geburah', "Largitas's bees are soldiers, and strike from the cell taken at once"),
  row('yod', 'Yod', 'Chesed', 'Tiphareth', "a nursery inside Claritas's reach hatches as if one level higher"),
  row('kaph', 'Kaph', 'Chesed', 'Netzach', "raising a comb level hatches Largitas's bees too"),
  row('cheth', 'Cheth', 'Binah', 'Geburah', 'one more soldier may strike across the edges of a front cell whose walls are all full', false),
  row('zain', 'Zain', 'Binah', 'Tiphareth', 'warmth loses nothing across a cell whose walls are all full', false),
  row('daleth', 'Daleth', 'Chokmah', 'Binah', "a talisman's own cell holds one wall more for each rank of Constantia", false),
  row('heh', 'Heh', 'Chokmah', 'Tiphareth', "a talisman bought with Sapientia's points is always as strong as in its own habit's session", false),
  row('vav', 'Vav', 'Chokmah', 'Chesed', "a cell taken inside a talisman's area hatches Largitas's bees twice over", false),
  row('aleph', 'Aleph', 'Kether', 'Chokmah', 'Sapientia counts one rank higher for each Aeon completed', false),
  row('beth', 'Beth', 'Kether', 'Binah', 'Constantia counts one rank higher for each Aeon completed', false),
  row('gimel', 'Gimel', 'Kether', 'Tiphareth', 'Claritas counts one rank higher for each Aeon completed', false),
];

const rowOf = (id: PathId): PathRow => PATHS.find((p) => p.id === id)!;

/** What a path is read from: the defeats. */
export type Pathed = { readonly ladder: Pick<GameState['ladder'], 'defeats'> };

const fell = (state: Pathed, shell: NamedShellId): boolean => state.ladder.defeats.some((d) => d.shell === shell);

/** Whether `id` is open: built, and both its shells fallen once. */
export const pathOpen = (state: Pathed, id: PathId): boolean => {
  const p = rowOf(id);
  return p.built && p.shells.every((s) => fell(state, s));
};

/** The paths open, by letter: read once for `play` and the readouts alike (`Sway.paths`). */
export type Paths = ReadonlySet<PathId>;

/** No path open. */
export const NO_PATHS: Paths = new Set();

/** Every path open now. */
export const pathsOf = (state: Pathed): Paths => new Set(PATHS.filter((p) => pathOpen(state, p.id)).map((p) => p.id));

/** One path as the Tree reads it: its letter, its spheres, whether it is open, its rule, and what opens it (the shells yet to fall, in ladder order; none once both have, or for a path not built: its supernal shells' tables wait). */
export interface PathReadout {
  readonly path: PathId;
  readonly name: string;
  readonly between: readonly [string, string];
  readonly open: boolean;
  readonly rule: string;
  readonly opensWith: readonly string[];
}

/** `id` as the Tree reads it. */
export function pathReadout(state: Pathed, id: PathId): PathReadout {
  const p = rowOf(id);
  const waiting = [...p.shells].sort((a, b) => shellById(a).place - shellById(b).place).filter((s) => !fell(state, s)).map((s) => shellById(s).name);
  return { path: id, name: p.name, between: p.between, open: pathOpen(state, id), rule: p.rule, opensWith: p.built ? waiting : [] };
}

/** A path's line on the Tree: `Teth · Chesed to Geburah · Largitas's bees are soldiers…`; unopened, `… · opens when Gha'agsheblah falls`, or `… · not yet built` past what is built. */
export function pathLine(r: PathReadout): string {
  const head = `${r.name} · ${r.between[0]} to ${r.between[1]}`;
  if (r.open) return `${head} · ${r.rule}`;
  if (r.opensWith.length === 0) return `${head} · ${r.rule} · waits for the supernal shells`;
  return `${head} · opens when ${r.opensWith.join(' and ')} fall${r.opensWith.length === 1 ? 's' : ''}`;
}
