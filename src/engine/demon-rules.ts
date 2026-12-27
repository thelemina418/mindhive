/**
 * What the seven shells' demons do (spec 02, The shells' demons), each read
 * from the ground as it stands, so `play` and every readout read the same:
 * on the shell's own ground, Amdusias near which its unrest stands higher; on
 * the hive's ground near it, Focalor that halves its cells' levels and Vinea that leaves
 * them a wall fewer; reaching, Vepar that joins every surge, Halphas that sends husks of its own, Valefor
 * that steals a deposit's honey and Raum that throws the hive's highest building down. A
 * reaching demon but Vepar sleeps until the hive's front comes within
 * `demons.wakes`, and once woken stays awake for the rest of the attempt
 * (`woken`, kept by `play`), and picks the nearest
 * of its thing, by cells along the ground, ties by key, afresh whenever the
 * ground or the buildings change. Two of one kind never stack: what each
 * reads is a set. Every one is ended by taking its cell. Pure.
 */
import { depthOf, distance, HEART, type Cell } from './map';
import { byKey, hiveFrontOf } from './front';
import { demonAt, demonsOf, type DemonKind } from './demons';
import { TUNING } from './tuning';
import type { Shell } from './shells';
import { BUILDING_KINDS, type BuildingKind, type Buildings } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The kinds that sleep and wake (spec 02, The shells' demons, Three shapes): the reaching ones but Vepar, which is awake wherever it stands (spec 09, Demons). */
export const SLEEPERS: readonly DemonKind[] = ['halphas', 'valefor', 'raum'];

/** The shell's standing demons of `kind` in `cells`, by key: on the shell's cells, never on one the hive holds, nor one a Lullaby has asleep. */
export const standing = (shell: Shell, cells: Cells, kind: DemonKind): string[] =>
  Object.entries(demonsOf(shell))
    .filter(([k, d]) => d === kind && cells[k]?.side === 'shell' && cells[k].asleep !== true)
    .map(([k]) => k)
    .sort(byKey);

/** How far `key` lies from the hive's nearest cell, along the ground: Infinity with none. */
export function nearestHive(shell: Shell, cells: Cells, key: string): number {
  let near = Infinity;
  for (const [k, c] of Object.entries(cells)) if (c.side === 'hive') near = Math.min(near, distance(shell, k, key));
  return near;
}

/** The cells of the demons the attempt has woken: a Halphas, Valefor or Raum, once the hive's front came within `demons.wakes` of it. */
export type Woken = readonly string[];

/** Whether a Halphas, Valefor or Raum on `key` wakes now: the hive's front within `demons.wakes` of it. */
const wakes = (shell: Shell, cells: Cells, key: string): boolean => nearestHive(shell, cells, key) <= TUNING.demons.wakes;

/**
 * Whether the demon on `key` acts now: any standing demon but one that
 * sleeps (`SLEEPERS`), and those once the hive's front has come within
 * `demons.wakes` of it this attempt (`woken`, or now); none under a Lullaby.
 * Null where none stands.
 */
export function isAwake(shell: Shell, cells: Cells, key: string, woken: Woken): boolean | null {
  const kind = demonAt(shell, cells, key);
  if (kind === null) return null;
  if (cells[key]!.asleep === true) return false;
  return !SLEEPERS.includes(kind) || woken.includes(key) || wakes(shell, cells, key);
}

/** The shell's demons of `kind` awake now, by key. */
export const awake = (shell: Shell, cells: Cells, kind: DemonKind, woken: Woken): string[] =>
  standing(shell, cells, kind).filter((k) => isAwake(shell, cells, k, woken));

/** `woken` with every Halphas, Valefor and Raum the front is within `demons.wakes` of on `cells` added, by key: `woken` itself when none is new. Once woken a demon stays so for the attempt (spec 02, Demons). */
export function wokenOn(shell: Shell, cells: Cells, woken: Woken): Woken {
  const now = Object.entries(demonsOf(shell))
    .filter(([k, d]) => SLEEPERS.includes(d) && !woken.includes(k) && cells[k]?.side === 'shell' && wakes(shell, cells, k))
    .map(([k]) => k);
  return now.length === 0 ? woken : [...woken, ...now].sort(byKey);
}

/** The nearest of `keys` to `from`, along the ground, ties by key; undefined with none. */
export const nearestTo = (shell: Shell, from: string, keys: readonly string[]): string | undefined =>
  [...keys].sort((a, b) => distance(shell, a, from) - distance(shell, b, from) || byKey(a, b))[0];

/** The hive's cells within `demons.near` of a standing demon of `kind`, along the ground: Focalor's and Vinea's. */
export function nearHive(shell: Shell, cells: Cells, kind: DemonKind): ReadonlySet<string> {
  const out = new Set<string>();
  const demons = standing(shell, cells, kind);
  if (demons.length === 0) return out;
  for (const [k, c] of Object.entries(cells)) if (c.side === 'hive' && demons.some((d) => distance(shell, k, d) <= TUNING.demons.near)) out.add(k);
  return out;
}

/** The hive's cells whose levels a Focalor halves (`countedOn`): within `demons.near` of one, each counting × `demons.focalor` of its levels. */
export const halvedBy = (shell: Shell, cells: Cells): ReadonlySet<string> => nearHive(shell, cells, 'focalor');

/** The hive's cells a Vinea thins: within `demons.near` of one, holding `demons.vinea` walls fewer. */
export const thinnedBy = (shell: Shell, cells: Cells): ReadonlySet<string> => nearHive(shell, cells, 'vinea');

/** The walls `key` holds: `wax.walls`, `demons.vinea` fewer on a cell Vinea thins, never fewer than one, `works.rampart` more on one of `ramparts` (spec 09, Works), and `more` on every one (a Buttress's). */
export const wallsHeld = (thinned: ReadonlySet<string>, key: string, ramparts?: ReadonlyMap<string, number>, more = 0): number =>
  (thinned.has(key) ? Math.max(1, TUNING.wax.walls - TUNING.demons.vinea) : TUNING.wax.walls) + TUNING.works.rampart * (ramparts?.get(key) ?? 0) + more;

/** The held deposits awake Valefors rob (`harvestOrder`): each the deposit (a held cell of yield above 1) nearest to one, giving × `demons.valefor` its honey. */
export function robbedBy(shell: Shell, cells: Cells, woken: Woken): ReadonlySet<string> {
  const valefors = awake(shell, cells, 'valefor', woken);
  if (valefors.length === 0) return new Set();
  const deposits = Object.keys(cells).filter((k) => k !== HEART && cells[k]!.side === 'hive' && cells[k]!.yield > 1);
  return new Set(valefors.map((v) => nearestTo(shell, v, deposits)).filter((k) => k !== undefined));
}

/** The building an awake Raum throws down: the hive's highest, the first in the panel's order on a tie, working `demons.raum` levels lower (`workings`); null with none awake or none raised. Two don't stack. */
export function thrownBy(shell: Shell, cells: Cells, buildings: Buildings, woken: Woken): BuildingKind | null {
  if (awake(shell, cells, 'raum', woken).length === 0) return null;
  return BUILDING_KINDS.reduce<BuildingKind | null>((top, k) => (buildings[k].level > (top === null ? 0 : buildings[top].level) ? k : top), null);
}

/** The steps a standing Amdusias adds to the shell's unrest in `cells` (spec 09, Demons): `demons.amdusias` while one stands within `demons.rouses` of the hive's ground, once however many do. */
export const rousedBy = (shell: Shell, cells: Cells): number =>
  standing(shell, cells, 'amdusias').some((key) => nearestHive(shell, cells, key) <= TUNING.demons.rouses) ? TUNING.demons.amdusias : 0;

/** Whether the shell's husks may ever strike the hive's cell `key` (spec 09, Push back): never the Heart, nor a cell beside it. */
export const struckAt = (shell: Shell, key: string): boolean => depthOf(shell, key) > 1;

/** A demon sending husks of its own (`ShellHusks.demons`): its cell and the hive's cell of the front it sends at. */
export interface Sender {
  readonly from: string;
  readonly kind: DemonKind;
  readonly target: string;
}

/**
 * The shell's demons sending husks of their own now: each awake Halphas, on its own
 * clock, and each Vepar, with every surge (`surgeOn`), at the hive's cell of
 * the front nearest to it that a husk may strike (`struckAt`), ties by key.
 * Two of a kind picking the same cell send as one, the first by key.
 */
export function sendersOf(shell: Shell, cells: Cells, woken: Woken): Sender[] {
  const front = hiveFrontOf(shell, cells).filter((k) => struckAt(shell, k));
  const out: Sender[] = [];
  for (const kind of ['halphas', 'vepar'] as const)
    for (const from of awake(shell, cells, kind, woken)) {
      const target = nearestTo(shell, from, front);
      if (target !== undefined && !out.some((s) => s.kind === kind && s.target === target)) out.push({ from, kind, target });
    }
  return out;
}

/** The cells a surge strikes (spec 09, Push back, Surges; Demons), each once: the first `size` of `order`, the front's cells as a surge ranks them (`byWaxIn`), by the heart's husks, and by each Vepar's its own target, unless the surge strikes it already. */
export function surgeOn(order: readonly string[], size: number, senders: readonly Sender[]): Pick<Sender, 'target'>[] {
  const ranked = order.slice(0, size);
  return [...ranked.map((target) => ({ target })), ...senders.filter((s) => s.kind === 'vepar' && !ranked.includes(s.target))];
}
