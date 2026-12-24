/**
 * Her push back (spec 02, The tended hive, Push back; ADR 0023): her alarm,
 * her husks against the hive's cells of the front, and the wax walls that
 * stand against them, which workers lay and the hive scaffolds for honey.
 * A shell that sends no husks (Propylaia) has no alarm and no walls. `play`
 * steps them; the readouts read them. Pure.
 */
import { gte, sub, type Num } from './num';
import { depthOf, distance, heartOf, HEART, type Cell } from './map';
import { byKey, hiveFrontOf } from './front';
import { levelsOf } from './buildings';
import { TUNING, type Husks } from './tuning';
import { warmthAt, type Warmth } from './warmth';
import type { Shell } from './shells';
import { vowAlarm } from './vows';
import { rousedBy, senderEvery, type Sender } from './demon-rules';
import type { BuildingLevels, Buildings, CellWalls, HerHusks, Husk, Vows, Walls, Want } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** Float error a wall forgives: wax a hair short of a wall's worth, by sums of laying, counts as full. */
const SLACK = 1e-9;

/** A cell with no walls. */
export const NO_WALLS: Walls = { wax: 0, scaffolds: 0 };

/** The walls on `key`: none where none are kept. */
export const wallsOn = (walls: CellWalls, key: string): Walls => walls[key] ?? NO_WALLS;

/** Whether a cell's scaffolded walls are full. */
export const full = (w: Walls): boolean => w.wax >= w.scaffolds * TUNING.wax.wall - SLACK;

/** The walls standing whole on a cell: those its wax fills. */
export const wallsFull = (w: Walls): number => Math.floor(w.wax / TUNING.wax.wall + SLACK);

/** Each shell's distance from her heart at the start, along the ground: the nearest of the hive's first cells, the Heart's and those beside it. */
const STARTS = new WeakMap<Shell, number>();

/** How far the hive's first ground lies from her heart along the ground: the alarm's zero. */
export function startToHer(shell: Shell): number {
  const known = STARTS.get(shell);
  if (known !== undefined) return known;
  const heart = heartOf(shell);
  const start = Math.min(...shell.formation.cells.filter((k) => depthOf(shell, k) <= 1).map((k) => distance(shell, k, heart)));
  STARTS.set(shell, start);
  return start;
}

/** Her alarm's zero: how near her heart the hive began, its first ground or Regnum's cells, whichever is nearer. */
export const alarmZero = (shell: Shell, began: number | null = null): number => Math.min(startToHer(shell), began ?? Infinity);

/**
 * Her alarm (spec 02, Push back): a step for each cell the hive has come
 * nearer her heart, along the ground, than it began (Regnum's cells, the
 * nearest `began` from her heart, are ground it began on), and one more for
 * each cell taken near a standing Amdusias (`rousedBy`), starting `vowAlarm`
 * steps higher under Vigil (spec 06, Vows in levels); it falls only when she
 * takes that ground back, since it is read from the ground held. A shell
 * that sends no husks has none.
 */
export function alarmOf(shell: Shell, cells: Cells, vows: Vows, began: number | null = null): number {
  if (shell.husks === null) return 0;
  const heart = heartOf(shell);
  let nearest = Infinity;
  for (const [key, cell] of Object.entries(cells)) if (cell.side === 'hive' && key !== heart) nearest = Math.min(nearest, distance(shell, key, heart));
  return Math.max(0, alarmZero(shell, began) - nearest + rousedBy(shell, cells)) + vowAlarm(vows);
}

/** The seconds between her husks at `alarm`: `every × quicken^alarm`. */
export const huskEvery = (husks: Husks, alarm: number): number => husks.every * husks.quicken ** alarm;

/** The wax a husk takes at `alarm`: `takes × harder^alarm`, rounded. */
export const huskTakes = (husks: Husks, alarm: number): number => Math.round(husks.takes * husks.harder ** alarm);

/** The honey a cell's `n`th wall's scaffold costs at `alarm` against `husks`: `scaffold × wax.growth^(n−1) × (1 + alarm × dearer)^wax.alarmPower`, rounded. */
export const scaffoldPrice = (husks: Husks, n: number, alarm: number): number => {
  const w = TUNING.wax;
  return Math.round(husks.scaffold * w.growth ** (n - 1) * (1 + alarm * husks.dearer) ** w.alarmPower);
};

/** The chandleries' levels standing among `buildings`, added up, wherever they stand. */
export const chandleryLevels = (buildings: Buildings, levels: BuildingLevels): number => levelsOf(buildings, levels, 'chandlery');

/** The walls every cell of the hive can hold: `wax.walls`, and `chandlery.walls` more a chandlery level. */
export const wallsCap = (buildings: Buildings, levels: BuildingLevels): number => TUNING.wax.walls + TUNING.chandlery.walls * chandleryLevels(buildings, levels);

/** The walls the hive keeps on each cell of the front: every wall a cell can hold, or the player's number, never past it. */
export const wallsKept = (keep: Want, cap: number): number => (keep === 'all' ? cap : Math.max(0, Math.min(keep, cap)));

/** The walls a cell just taken starts with, full and scaffolded: enough for one husk at `alarm`, and `chandlery.walls` more a chandlery level, never past what a cell can hold. */
export function takenWalls(husks: Husks, alarm: number, cap: number, chandleries: number): Walls {
  const n = Math.min(cap, Math.ceil(huskTakes(husks, alarm) / TUNING.wax.wall) + TUNING.chandlery.walls * chandleries);
  return { wax: n * TUNING.wax.wall, scaffolds: n };
}

/** The hive's cells of the front a husk may strike, the one it strikes first first: never the Heart; the least wax, then the nearest her heart along the ground, then by key. */
export const byWax = (shell: Shell, cells: Cells, walls: CellWalls): string[] => byWaxIn(shell, struckable(shell, cells), walls);

/** The hive's cells of the front a husk may strike, in no order: every held cell beside hers but the Heart. */
export const struckable = (shell: Shell, cells: Cells): string[] => hiveFrontOf(shell, cells).filter((k) => k !== HEART);

/** `keys` in the order a husk strikes them (`byWax`). */
export function byWaxIn(shell: Shell, keys: readonly string[], walls: CellWalls): string[] {
  const heart = heartOf(shell);
  return [...keys].sort((a, b) => wallsOn(walls, a).wax - wallsOn(walls, b).wax || distance(shell, a, heart) - distance(shell, b, heart) || byKey(a, b));
}

/** Workers laying wax on one cell. */
export interface Laying {
  readonly key: string;
  readonly layers: number;
}

/** Where `workers` lay wax (spec 02, Push back, Laying): on the cells of `front` (by wax) with a scaffolded wall short of full, the least wax first, at most `wax.layers` to a cell. */
export function layersOn(front: readonly string[], walls: CellWalls, workers: number): Laying[] {
  const out: Laying[] = [];
  let left = workers;
  for (const key of front) {
    if (left <= 0) break;
    if (full(wallsOn(walls, key))) continue;
    const n = Math.min(left, TUNING.wax.layers);
    out.push({ key, layers: n });
    left -= n;
  }
  return out;
}

/** The workers laying in `laying`. */
export const layersIn = (laying: readonly Laying[]): number => laying.reduce((n, l) => n + l.layers, 0);

/** The wax one cell's layers lay a second: each `perWorker` (`waxPerWorker`) × its cell's warmth. */
export const layRate = (l: Laying, warmth: Warmth, perWorker: number): number => l.layers * perWorker * warmthAt(warmth, l.key);

/** `walls` with a second's wax laid by `laying` on the cells still held, each up to its scaffolded walls. */
export function laid(walls: CellWalls, laying: readonly Laying[], cells: Cells, warmth: Warmth, perWorker: number): CellWalls {
  if (laying.length === 0) return walls;
  const out: Record<string, Walls> = { ...walls };
  for (const l of laying) {
    if (cells[l.key]?.side !== 'hive') continue;
    const w = wallsOn(out, l.key);
    out[l.key] = { ...w, wax: Math.min(w.scaffolds * TUNING.wax.wall, w.wax + layRate(l, warmth, perWorker)) };
  }
  return out;
}

/** The wax `laying` laid between `before` and `after` (`laid`), on its cells. */
export const waxGained = (before: CellWalls, after: CellWalls, laying: readonly Laying[]): number =>
  laying.reduce((n, l) => n + wallsOn(after, l.key).wax - wallsOn(before, l.key).wax, 0);

/**
 * `walls` and `honey` once the hive raises its scaffolds (spec 02, Push
 * back, Scaffolds): each cell of `front` (by wax) whose walls are full and
 * fewer than it keeps (`kept`, a cell's own where Vinea thins it) gets its next scaffold, at most one a second, if the
 * honey in hand covers it at `alarm`; one it doesn't cover waits, and a
 * cheaper one after it may still be raised. With the honey `spent` and the
 * scaffolds `raised`.
 */
export function scaffolded(husks: Husks, front: readonly string[], walls: CellWalls, kept: number | ((key: string) => number), honey: Num, alarm: number): { walls: CellWalls; honey: Num; spent: number; raised: number } {
  let out = walls;
  let spent = 0;
  let raised = 0;
  for (const key of front) {
    const w = wallsOn(out, key);
    if (w.scaffolds >= (typeof kept === 'number' ? kept : kept(key)) || !full(w)) continue;
    const price = scaffoldPrice(husks, w.scaffolds + 1, alarm);
    if (!gte(honey, price)) continue;
    honey = sub(honey, price);
    spent += price;
    raised++;
    out = { ...out, [key]: { ...w, scaffolds: w.scaffolds + 1 } };
  }
  return { walls: out, honey, spent, raised };
}

/**
 * Her husks after one second (spec 02, Push back, Husks): the next counted
 * down by `pace` (her clock, slower in a breather with Corona or Examen, `huskPace`), one sent at
 * `alarm` toward `target` (the front's first by wax, if any) when due; each
 * demon of `senders` (spec 02, The shells' demons) counting down its own,
 * from its full spell when it wakes, and sending at its target from its
 * cell when due; and the husks that arrive this second.
 */
export function flown(shell: Shell, husks: HerHusks, table: Husks, alarm: number, target: string | undefined, pace = 1, senders: readonly Sender[] = []): { husks: HerHusks; arriving: Husk[] } {
  let next = husks.next - pace;
  const flying = [...husks.flying];
  const sent = (from: string, to: string): number => Math.max(1, Math.round(table.fly * distance(shell, from, to)));
  if (next <= 0) {
    next += huskEvery(table, alarm);
    if (target !== undefined) flying.push({ target, left: sent(heartOf(shell), target) });
  }
  const demons: Record<string, number> = {};
  for (const s of senders) {
    const every = senderEvery(s.kind, huskEvery(table, alarm));
    let due = (husks.demons[s.from] ?? every) - pace;
    if (due <= 0) {
      due += every;
      flying.push({ target: s.target, left: sent(s.from, s.target), from: s.from });
    }
    demons[s.from] = due;
  }
  const moved = flying.map((h) => ({ ...h, left: h.left - pace }));
  return { husks: { next, flying: moved.filter((h) => h.left > 0), demons }, arriving: moved.filter((h) => h.left <= 0) };
}

/** A cell's walls once a husk taking `hit` strikes it: the wax lost from its outermost wall inward, each wall left empty losing its scaffold; null when it had less than `hit`, and is hers again. */
export function struckWalls(w: Walls, hit: number): Walls | null {
  if (w.wax < hit) return null;
  const wax = w.wax - hit;
  const left = Math.ceil(wax / TUNING.wax.wall - SLACK);
  return { wax, scaffolds: Math.min(w.scaffolds, left) };
}
