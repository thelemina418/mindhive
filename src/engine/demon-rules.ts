/**
 * What the seven shells' demons do (spec 02, The shells' demons), each read
 * from the ground as it stands, so `play` and every readout read the same:
 * on her own ground, Amdusias near which taking her cells rouses her; on
 * the hive's ground near it, Focalor that chills and Vinea that thins the
 * walls; reaching, Halphas and Vepar that send husks of their own, Valefor
 * that steals a deposit's honey and Raum that throws a building down. A
 * reaching demon sleeps until the hive's front comes within
 * `demons.wakes`, and once woken stays awake for the rest of the attempt
 * (`woken`, kept by `play`; Vepar wakes in a breather instead), and picks the nearest
 * of its thing, by cells along the ground, ties by key, afresh whenever the
 * ground or the buildings change. Two of one kind never stack: what each
 * reads is a set. Every one is ended by taking its cell. Pure.
 */
import { depthOf, distance, HEART, type Cell } from './map';
import { byKey, hiveFrontOf } from './front';
import { demonAt, demonsOf, type DemonKind } from './demons';
import { TUNING } from './tuning';
import { shellOf, type Shell } from './shells';
import type { BuildingLevels, Buildings, GameState } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The reaching kinds, which sleep and wake (spec 02, The shells' demons, Three shapes). */
export const REACHING: readonly DemonKind[] = ['halphas', 'valefor', 'raum', 'vepar'];

/** Her standing demons of `kind` in `cells`, by key: on her cells, never on one the hive holds. */
export const standing = (shell: Shell, cells: Cells, kind: DemonKind): string[] =>
  Object.entries(demonsOf(shell))
    .filter(([k, d]) => d === kind && cells[k]?.side === 'shell')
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
 * Whether the demon on `key` acts now: any standing demon but a reaching
 * one, a Halphas, Valefor or Raum once the hive's front has come within
 * `demons.wakes` of it this attempt (`woken`, or now), a Vepar in a breather.
 * Null where none stands.
 */
export function isAwake(shell: Shell, cells: Cells, key: string, breather: boolean, woken: Woken): boolean | null {
  const kind = demonAt(shell, cells, key);
  if (kind === null) return null;
  if (kind === 'vepar') return breather;
  return !REACHING.includes(kind) || woken.includes(key) || wakes(shell, cells, key);
}

/** Her demons of `kind` awake now, by key. */
export const awake = (shell: Shell, cells: Cells, kind: DemonKind, breather: boolean, woken: Woken): string[] =>
  standing(shell, cells, kind).filter((k) => isAwake(shell, cells, k, breather, woken));

/** `woken` with every Halphas, Valefor and Raum the front is within `demons.wakes` of on `cells` added, by key: `woken` itself when none is new. Once woken a demon stays so for the attempt (spec 02, Demons). */
export function wokenOn(shell: Shell, cells: Cells, woken: Woken): Woken {
  const now = Object.entries(demonsOf(shell))
    .filter(([k, d]) => d !== 'vepar' && REACHING.includes(d) && !woken.includes(k) && cells[k]?.side === 'shell' && wakes(shell, cells, k))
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

/** The hive's cells a Focalor chills (`warmthOf`): within `demons.near` of one, losing warmth × `demons.focalor` as fast. */
export const chilledBy = (shell: Shell, cells: Cells): ReadonlySet<string> => nearHive(shell, cells, 'focalor');

/** The hive's cells a Vinea thins: within `demons.near` of one, holding `demons.vinea` walls fewer. */
export const thinnedBy = (shell: Shell, cells: Cells): ReadonlySet<string> => nearHive(shell, cells, 'vinea');

/** The walls `key` can hold where every cell holds `cap`: `demons.vinea` fewer on a cell Vinea thins, never fewer than one. */
export const wallsCapOn = (cap: number, thinned: ReadonlySet<string>, key: string): number => (thinned.has(key) ? Math.max(1, cap - TUNING.demons.vinea) : cap);

/** The held deposits awake Valefors rob (`harvestOrder`): each the deposit (a held cell of yield above 1) nearest to one, giving × `demons.valefor` its honey. */
export function robbedBy(shell: Shell, cells: Cells, woken: Woken): ReadonlySet<string> {
  const valefors = awake(shell, cells, 'valefor', false, woken);
  if (valefors.length === 0) return new Set();
  const deposits = Object.keys(cells).filter((k) => k !== HEART && cells[k]!.side === 'hive' && cells[k]!.yield > 1);
  return new Set(valefors.map((v) => nearestTo(shell, v, deposits)).filter((k) => k !== undefined));
}

/** The buildings awake Raums throw down: each the building on a held cell nearest to one, counting `demons.raum` levels lower. */
export function thrownBy(shell: Shell, cells: Cells, buildings: Buildings, woken: Woken): ReadonlySet<string> {
  const raums = awake(shell, cells, 'raum', false, woken);
  if (raums.length === 0) return new Set();
  const standingOn = Object.keys(buildings).filter((k) => cells[k]?.side === 'hive');
  return new Set(raums.map((r) => nearestTo(shell, r, standingOn)).filter((k) => k !== undefined));
}

/** `levels` with each building of `thrown` one level lower (`demons.raum`), at level 0 idle: what Raum leaves the levels buildings act at. */
export function thrownDown(levels: BuildingLevels, thrown: ReadonlySet<string>): BuildingLevels {
  if (thrown.size === 0) return levels;
  const out: Record<string, BuildingLevels[string]> = { ...levels };
  for (const k of thrown) out[k] = { level: Math.max(0, (levels[k]?.level ?? 1) - TUNING.demons.raum), work: levels[k]?.work ?? 0 };
  return out;
}

/** The levels buildings act at, Raum's throw counted: `levels` with the buildings awake Raums pick thrown down. */
export const raumLevels = (shell: Shell, cells: Cells, buildings: Buildings, levels: BuildingLevels, woken: Woken): BuildingLevels => thrownDown(levels, thrownBy(shell, cells, buildings, woken));

/** The levels the state's buildings act at now (`raumLevels`). */
export const levelsNow = (state: Pick<GameState, 'ladder' | 'map' | 'buildings' | 'buildingLevels' | 'woken'>): BuildingLevels =>
  raumLevels(shellOf(state), state.map.cells, state.buildings, state.buildingLevels, state.woken);

/** The steps standing Amdusiases add to her alarm in `cells`: `demons.amdusias` for each cell the hive took within `demons.near` of one (never its first ground). */
export function rousedBy(shell: Shell, cells: Cells): number {
  const near = nearHive(shell, cells, 'amdusias');
  let n = 0;
  for (const k of near) if (depthOf(shell, k) > 1) n++;
  return n * TUNING.demons.amdusias;
}

/** A demon sending husks of its own (`HerHusks.demons`): its cell and the hive's cell of the front it sends at. */
export interface Sender {
  readonly from: string;
  readonly kind: DemonKind;
  readonly target: string;
}

/**
 * Her demons sending husks of their own now: each awake Halphas, and in a
 * breather each Vepar, at the hive's cell of the front nearest to it (never
 * the Heart), ties by key. Two of a kind picking the same cell send as one,
 * the first by key.
 */
export function sendersOf(shell: Shell, cells: Cells, breather: boolean, woken: Woken): Sender[] {
  const front = hiveFrontOf(shell, cells).filter((k) => k !== HEART);
  const out: Sender[] = [];
  for (const kind of ['halphas', 'vepar'] as const)
    for (const from of awake(shell, cells, kind, breather, woken)) {
      const target = nearestTo(shell, from, front);
      if (target !== undefined && !out.some((s) => s.kind === kind && s.target === target)) out.push({ from, kind, target });
    }
  return out;
}

/** The seconds between a sending demon's husks when hers come every `every`: × `demons.halphas` for a Halphas, × `demons.vepar` for a Vepar. */
export const senderEvery = (kind: DemonKind, every: number): number => every * (kind === 'halphas' ? TUNING.demons.halphas : TUNING.demons.vepar);
