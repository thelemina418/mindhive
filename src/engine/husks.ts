/**
 * The shell's push back (spec 09, Push back; ADRs 0023 and 0034): the shell's unrest, its
 * surges against the hive's cells of the front, and the wax that stands
 * against them, which chandlers lay for honey. A wall is the wax one husk
 * takes at the shell's unrest now, so the same wax is fewer walls as it is roused.
 * A shell that sends no surges (Propylaia) has no unrest and no wax. `play`
 * steps them; the readouts read them. Pure.
 */
import { gt, toNumber, type Num } from './num';
import { depthOf, distance, flight, heartOf, type Cell } from './map';
import { byKey, fallen, hiveFrontOf } from './front';
import { TUNING, type Surges } from './tuning';
import { cellGives, type Counted } from './cell-levels';
import { crowdOn, worksAs } from './places';
import { shellOf, type Shell } from './shells';
import { vowHas, vowUnrest } from './vows';
import { surgeOn, rousedBy, struckAt, type Sender } from './demon-rules';
import type { ByCaste, CellWax, GameState, Limit, ShellHusks, Husk } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** Float error a wall forgives, as a share of it: wax a hair short of a husk's worth, by sums of laying, stops it. */
const SLACK = 1e-9;

/** The wax on `key`: none where none is kept. */
export const waxOn = (wax: CellWax, key: string): number => wax[key] ?? 0;

/** Each shell's distance from its heart at the start, along the ground: the nearest of the hive's first cells, the Heart's and those beside it. */
const STARTS = new WeakMap<Shell, number>();

/** How far the hive's first ground lies from the shell's heart along the ground: the unrest's zero. */
export function startToHeart(shell: Shell): number {
  const known = STARTS.get(shell);
  if (known !== undefined) return known;
  const heart = heartOf(shell);
  const start = Math.min(...shell.formation.cells.filter((k) => depthOf(shell, k) <= 1).map((k) => distance(shell, k, heart)));
  STARTS.set(shell, start);
  return start;
}

/** The shell's unrest's zero: how near its heart the hive began, its first ground or Regnum's cells, whichever is nearer. */
export const unrestZero = (shell: Shell, began: number | null = null): number => Math.min(startToHeart(shell), began ?? Infinity);

/**
 * The shell's unrest (spec 09, Push back): a step for each cell the hive has come
 * nearer its heart, along the ground, than it began (Regnum's cells, the
 * nearest `began` from its heart, are ground it began on), and more
 * while a standing Amdusias is near the hive's ground (`rousedBy`), starting `vowUnrest`
 * steps higher under a vow; it falls only when the shell
 * takes that ground back, since it is read from the ground held. A shell
 * that sends no surges has none.
 */
export function unrestOf(shell: Shell, cells: Cells, began: number | null = null): number {
  if (shell.surges === null) return 0;
  const heart = heartOf(shell);
  let nearest = Infinity;
  for (const [key, cell] of Object.entries(cells)) if (cell.side === 'hive' && key !== heart) nearest = Math.min(nearest, distance(shell, key, heart));
  return Math.max(0, unrestZero(shell, began) - nearest + rousedBy(shell, cells)) + vowUnrest(shell.vow);
}

/**
 * Which of `keys`, cells of the shell's, the hive would raise its unrest past
 * `limit` by taking (#550, #563, #580): with the limit at the thorns, those
 * past them, and one that brings a rousing Amdusias in reach. Unrest already
 * over a limit in numbers is raised no further. None with no limit, none on a shell that sends no surges, and never its heart.
 */
export function pastThorns(shell: Shell, cells: Cells, began: number | null, limit: Limit, keys: readonly string[]): ReadonlySet<string> {
  if (shell.surges === null || limit === null) return new Set();
  const now = unrestOf(shell, cells, began);
  const most = limit === 'thorns' ? now : Math.max(now, limit);
  return new Set(keys.filter((key) => unrestOf(shell, { ...cells, [key]: { ...cells[key]!, side: 'hive' } }, began) > most));
}

/** The shell's surges as they come now: none on a shell that sends none, and none once its heart has fallen. */
export const surgesOf = (state: GameState): Surges | null => (fallen(state) ? null : shellOf(state).surges);

/** The seconds between the shell's surges at `unrest`: `every × quicken^unrest`. */
export const surgeEvery = (surges: Surges, unrest: number): number => surges.every * surges.quicken ** unrest;

/** The husks of a surge at `unrest`: one, and one more each `more` steps. */
export const surgeSize = (surges: Surges, unrest: number): number => 1 + Math.floor(unrest / surges.more + SLACK);

/** The wax a husk takes at `unrest`, which is what a wall is: `takes × harder^unrest`, × `less` under Thick wax, rounded. */
export const huskTakes = (surges: Surges, unrest: number, less = 1): number => Math.round(surges.takes * surges.harder ** unrest * less);

/** The honey a wax costs at `unrest`: `wax.honey × wax.dearer^unrest`. */
export const waxPrice = (unrest: number): number => TUNING.wax.honey * TUNING.wax.dearer ** unrest;

/** The walls standing whole in `wax` where a husk takes `takes`, of the `holds` a cell holds. */
export const wallsIn = (wax: number, takes: number, holds: number): number => Math.min(holds, Math.floor(wax / takes + SLACK));

/** Whether a cell with `wax` on it stands a husk that takes `takes`. */
export const stands = (wax: number, takes: number): boolean => wax >= takes * (1 - SLACK);

/** The wax a cell just taken on `shell` starts with: `walls`, `wax.taken` unless a Footings gives more and none of its own under a vow that leaves it bare, never past the `holds` it holds, each what a husk `takes`. */
export const takenWax = (shell: Shell, takes: number, holds: number, walls: number = vowHas(shell.vow, 'bare') ? 0 : TUNING.wax.taken): number => Math.min(walls, holds) * takes;

/** The hive's cells the shell's husks may strike, in no order: every held cell beside the shell's but the Heart and the cells beside it, so an attempt can always begin again from them. */
export const struckable = (shell: Shell, cells: Cells): string[] => hiveFrontOf(shell, cells).filter((k) => struckAt(shell, k));

/** How many chandlers the cells of `edge`, those the shell's husks may strike, have work for, and how many melissae its cells of the `front` have, in a hive of `total` bees: what `all` of each are wanted up to (`wantedOf`). The melissae are never fewer than their share of the hive: a front that narrows to a cell or two is where the shell's hardest ground is, and magic is what opens it (#514). */
export const frontWork = (edge: readonly string[], front: readonly string[], total: number): Pick<ByCaste, 'chandlers' | 'melissae'> => ({ chandlers: edge.length * TUNING.wax.all, melissae: Math.max(front.length * TUNING.magic.all, Math.floor(total * TUNING.magic.share)) });

/** `keys` in the order a surge strikes them: the least wax first, then the nearest the shell's heart as husks fly, then by key. */
export function byWaxIn(shell: Shell, keys: readonly string[], wax: CellWax): string[] {
  const heart = heartOf(shell);
  return [...keys].sort((a, b) => waxOn(wax, a) - waxOn(wax, b) || flight(shell, a, heart) - flight(shell, b, heart) || byKey(a, b));
}

/**
 * `keys` in the order chandlers lay (#503): the fewest whole walls first, and
 * of those as many the one with most of its next wall laid, so a wall begun
 * is finished before the next is; then as a surge strikes them. Read by the
 * least wax alone, two cells short by the same took turns every second, and
 * the chandlers flew between them.
 */
function byWallsIn(shell: Shell, keys: readonly string[], wax: CellWax, takes: number): string[] {
  const whole = (key: string): number => Math.floor(waxOn(wax, key) / takes + SLACK);
  return byWaxIn(shell, keys, wax)
    .map((key, i) => ({ key, i, whole: whole(key), wax: waxOn(wax, key) }))
    .sort((a, b) => a.whole - b.whole || b.wax - a.wax || a.i - b.i)
    .map(({ key }) => key);
}

/** The hive's cells the shell's husks may strike, the one struck first first (`byWaxIn`). */
export const byWax = (shell: Shell, cells: Cells, wax: CellWax): string[] => byWaxIn(shell, struckable(shell, cells), wax);

/** What laying reads besides the cells and the wax: the wax a wall is now (`huskTakes`), the most wax a cell holds now, what each cell counts as, how much faster wax is laid on it (a Trench's, a Buttress's), and the wax a chandler lays a second on a cell at level 0. */
export interface Layers {
  readonly takes: number;
  readonly most: (key: string) => number;
  readonly counted: Counted;
  readonly faster: (key: string) => number;
  readonly each: number;
}

/** Chandlers at work on one cell: how many, those crowding among them, and the wax they could lay there a second, which stops at what the cell holds. */
export interface Laying {
  readonly key: string;
  readonly chandlers: number;
  readonly rate: number;
}

/**
 * Where `chandlers` lay (spec 09, Push back, Wax): on the cells of `edge`
 * short of the walls they hold, the fewest walls first and a wall begun
 * finished before the next (`byWallsIn`), their places on each in that
 * order, and the rest crowding all of them evenly.
 */
export function layingOn(shell: Shell, edge: readonly string[], wax: CellWax, chandlers: number, { takes, most, counted, faster, each }: Layers): Laying[] {
  if (chandlers <= 0) return [];
  const short = byWallsIn(shell, edge.filter((k) => waxOn(wax, k) < most(k) * (1 - SLACK)), wax, takes);
  const places = TUNING.places.chandlers;
  const over = Math.max(0, chandlers - places * short.length);
  return short
    .map((key, i): Laying => {
      const n = Math.max(0, Math.min(places, chandlers - i * places)) + crowdOn(over, short.length, i);
      return { key, chandlers: n, rate: Math.min(most(key) - waxOn(wax, key), worksAs(n, places) * each * cellGives(counted(key)) * faster(key)) };
    })
    .filter((l) => l.chandlers > 0);
}

/** A second's laying: the wax on each cell after it, how much was laid and the honey it cost. */
export interface Laid {
  readonly wax: CellWax;
  readonly laid: number;
  readonly cost: number;
}

/** `wax` with a second's wax laid by `laying`, each wax paid for at `price` as far as `honey` covers it: with less, every cell gets the same share of its own, and with none, nothing is laid. At a `price` of nothing (a Buttress's) all of it is. */
export function laid(wax: CellWax, laying: readonly Laying[], price: number, honey: Num): Laid {
  const all = laying.reduce((n, l) => n + l.rate, 0);
  const cost = all * price;
  if (all <= 0) return { wax, laid: 0, cost: 0 };
  const share = cost <= 0 || gt(honey, cost) ? 1 : Math.max(0, toNumber(honey)) / cost;
  if (share <= 0) return { wax, laid: 0, cost: 0 };
  const out: Record<string, number> = { ...wax };
  for (const l of laying) out[l.key] = waxOn(wax, l.key) + l.rate * share;
  return { wax: out, laid: all * share, cost: cost * share };
}

/** What `flown` reads besides the husks: the shell's surges' numbers and unrest, the front's cells in the order a surge strikes them, its clock's pace (slower in a breather with Corona or Examen, `huskPace`), and its demons sending husks of their own. */
export interface Sending {
  readonly surges: Surges;
  readonly unrest: number;
  readonly front: () => readonly string[];
  readonly pace: number;
  readonly senders: readonly Sender[];
  /** Whether a Stillness holds every clock that sends one (spec 09, Heroes): those in flight fly on. */
  readonly still?: boolean;
}

/**
 * The shell's husks after one second (spec 09, Push back, Surges): the next surge
 * counted down, and sent when due, a husk at each of the front's first cells
 * by wax, as many as its unrest makes it (`surgeSize`), and each Vepar's own
 * with them, no two at one cell (`surgeOn`);
 * each Halphas of `senders` (spec 02, The shells' demons) counting down its
 * own, from its full spell when it wakes, and sending at its target from its
 * cell when due; and the husks that arrive this second. With no cell to
 * strike when one is due, none is sent and `surged` is false.
 */
export function flown(shell: Shell, husks: ShellHusks, { surges, unrest, front, pace, senders, still = false }: Sending): { husks: ShellHusks; arriving: Husk[]; surged: boolean } {
  const held = still ? 0 : pace;
  let next = husks.next - held;
  let surged = false;
  const flying = [...husks.flying];
  const sent = (from: string, to: string): number => Math.max(1, Math.round(surges.fly * flight(shell, from, to)));
  if (!still && next <= 0) {
    next += surgeEvery(surges, unrest);
    for (const { target, from } of surgeOn(front(), surgeSize(surges, unrest), senders) as Pick<Husk, 'target' | 'from'>[]) {
      surged = true;
      flying.push({ target, left: sent(from ?? heartOf(shell), target), ...(from === undefined ? {} : { from }) });
    }
  }
  const demons: Record<string, number> = {};
  for (const s of senders) {
    if (s.kind !== 'halphas') continue;
    const every = surgeEvery(surges, unrest) * TUNING.demons.halphas;
    let due = (husks.demons[s.from] ?? every) - held;
    if (!still && due <= 0) {
      due += every;
      flying.push({ target: s.target, left: sent(s.from, s.target), from: s.from });
    }
    demons[s.from] = due;
  }
  const moved = flying.map((h) => ({ ...h, left: h.left - pace }));
  return { husks: { next, flying: moved.filter((h) => h.left > 0), demons }, arriving: moved.filter((h) => h.left <= 0), surged };
}
