/**
 * The held glyph's preview (spec 12, The held glyph): what placing it on a
 * cell would change, read by comparing the hive's rates with and without the
 * placement. Pure, and memoised per hovered cell, so a sweep across Rubedo's
 * 91 cells routes each layout once.
 */
import { apply, focusHoney, focusHoneyGain, hiveRates, isFree, keyOf, pathCells, type Action, type CellKey, type Intent, type ActivePath, type GameState, type Hex, type HiveRates, type Producing, type SigilKind, type Variety } from '../engine/engine';
import { div, eq, fmtRate, gt, lt, type Num } from '../engine/num';
import type { Picked } from './hold';

export interface PlacementPreview {
  /** Paths the placement would make active, as they would stand. */
  readonly lit: readonly ActivePath[];
  /** Active paths the placement would make stronger, as they would stand. */
  readonly strengthened: readonly ActivePath[];
  /** Paths already lit that the placed glyph would be on (spec 13), neither lit nor strengthened by it, as they would stand. */
  readonly through: readonly ActivePath[];
  /** Active paths the placement would break, as they stand now. */
  readonly broken: readonly ActivePath[];
  /** Honey per second in a focus session now, and with the placement (`focusHoney`, whatever the mode): their difference is `focusHoneyGain`. */
  readonly honey: { readonly before: Num; readonly after: Num };
}

/** The part of a placement's preview the map and the strip mark: its paths. */
export type PathsPreview = Pick<PlacementPreview, 'lit' | 'strengthened' | 'through' | 'broken'>;

/**
 * The intent that puts `held` on `cell`, as the map asks and sends it:
 * `place` or `placeSigil` from an allowance, `move` to a free cell or `swap`
 * with an occupied one from the hive.
 */
export function placingIntent(state: GameState, held: Picked, cell: Hex): Intent {
  if (held.from === 'allowance') return { type: 'place', variety: held.variety, cell };
  if (held.from === 'sigils') return { type: 'placeSigil', sigil: held.sigil, cell };
  return isFree(state.hive, cell) ? { type: 'move', from: held.cell, to: cell } : { type: 'swap', a: held.cell, b: cell };
}

/** `placingIntent` sent at `at`. */
export const placing = (state: GameState, held: Picked, cell: Hex, at: number): Action => ({ ...placingIntent(state, held, cell), at });

/** What a hold from off the hive holds, its variety or its sigil; null for whatever is on a cell. */
export const offHive = (held: Picked): Variety | SigilKind | null =>
  held.from === 'allowance' ? held.variety : held.from === 'sigils' ? held.sigil : null;

/** A hold's key: what it holds from off the hive, or the cell it is from. */
const heldKey = (held: Picked): string => (held.from === 'cell' ? keyOf(held.cell) : `${held.from}:${offHive(held)}`);

/** Previews per rates now (one per hive, levels and mode), then per hold and cell. */
const memo = new WeakMap<HiveRates, Map<string, PlacementPreview>>();

/**
 * What putting `held` on `cell` would change: the paths it would light,
 * strengthen or break in `mode`'s terms (focus by default, as tending shows),
 * and the honey per second a focus session would make before and after, the
 * measure the ledger's rate and the per-cell preview read.
 */
export function placementPreview(state: GameState, held: Picked, cell: Hex, mode: Producing = 'focus'): PlacementPreview {
  const before = hiveRates(state, mode);
  let byHold = memo.get(before);
  if (!byHold) memo.set(before, (byHold = new Map()));
  const key = `${heldKey(held)}>${keyOf(cell)}`;
  const known = byHold.get(key);
  if (known) return known;
  const placed = apply(state, placing(state, held, cell, 0));
  const after = hiveRates(placed, mode);
  const was = new Map(before.paths.map((p) => [p.path, p]));
  const now = new Set(after.paths.map((p) => p.path));
  const lit = after.paths.filter((p) => !was.has(p.path));
  const strengthened = after.paths.filter((p) => p.strength > (was.get(p.path)?.strength ?? Infinity));
  const preview: PlacementPreview = {
    lit,
    strengthened,
    through: after.paths.filter((p) => !lit.includes(p) && !strengthened.includes(p) && pathCells(placed.hive, p).has(keyOf(cell))),
    broken: before.paths.filter((p) => !now.has(p.path)),
    honey: { before: focusHoney(state), after: focusHoney(placed) },
  };
  byHold.set(key, preview);
  return preview;
}

/**
 * The honey change as the held glyph shows it: `+78%` or `−12%` (a true
 * minus), `±0%` for none; from no honey at all, the rate it would make, `+2.4/s`.
 */
export function honeyChange({ honey: { before, after } }: PlacementPreview): string {
  if (!gt(before, 0)) return gt(after, 0) ? `+${fmtRate(after)}/s` : '±0%';
  const pct = Math.round((div(after, before).toNumber() - 1) * 100);
  return pct > 0 ? `+${pct}%` : pct < 0 ? `−${-pct}%` : '±0%';
}

/** What holding a glyph shows on each free cell it may go to (#204). */
export interface CellGains {
  /** Each cell's honey/s change in a focus session, by cell key. */
  readonly byCell: ReadonlyMap<CellKey, Num>;
  /** The cells with the greatest gain, every one tied for it; none when no cell gains. */
  readonly best: ReadonlySet<CellKey>;
}

/** A hold's gains so far: the cells routed, and those still to route. */
interface Progress {
  readonly byCell: Map<CellKey, Num>;
  readonly pending: Hex[];
  gains: CellGains;
}

/** Progress per focus rates (one per hive and levels), then per hold and the cells it may go to. */
const gainsMemo = new WeakMap<HiveRates, Map<string, Progress>>();

const NO_BEST: ReadonlySet<CellKey> = new Set();

/** The cells with the greatest gain, every one tied for it; none when no cell gains. */
function bestOf(byCell: ReadonlyMap<CellKey, Num>): ReadonlySet<CellKey> {
  const top = [...byCell.values()].reduce<Num | null>((m, g) => (m === null || gt(g, m) ? g : m), null);
  return top && gt(top, 0) ? new Set([...byCell].filter(([, g]) => eq(g, top)).map(([k]) => k)) : NO_BEST;
}

/**
 * The honey/s in a focus session that putting `held` on each of `cells` would
 * add (`focusHoneyGain`), whatever mode the hive is in now, and the best of
 * them, a pass at a time: each call routes cells until `budget` ms have
 * passed on `clock` (at least one; `Infinity` routes them all), and returns
 * the gains so far, with no best marked until `done`. Each cell routes its layout once (about 6 ms in a
 * Citrinitas hive on an idle machine), so the map spreads a hold's cells over
 * frames rather than stall the pickup. Memoised per hold for as long as the
 * hive stands: a hold pays once, and hovering across the map reads it back.
 */
export function cellGainsWithin(state: GameState, held: Picked, cells: readonly Hex[], budget: number, clock: () => number = () => performance.now()): { gains: CellGains; done: boolean } {
  const rates = hiveRates(state, 'focus');
  let byHold = gainsMemo.get(rates);
  if (!byHold) gainsMemo.set(rates, (byHold = new Map()));
  const key = `${heldKey(held)}>${cells.map(keyOf).join(';')}`;
  let progress = byHold.get(key);
  if (!progress) byHold.set(key, (progress = { byCell: new Map(), pending: [...cells], gains: { byCell: new Map(), best: NO_BEST } }));
  const { byCell, pending } = progress;
  if (pending.length) {
    const until = clock() + budget;
    do {
      const c = pending.shift()!;
      byCell.set(keyOf(c), focusHoneyGain(state, placing(state, held, c, 0)));
    } while (pending.length && clock() < until);
    progress.gains = { byCell: new Map(byCell), best: pending.length ? NO_BEST : bestOf(byCell) };
  }
  return { gains: progress.gains, done: pending.length === 0 };
}

/** A cell's gain as the map labels it: `+3.2/s`, `−0.4/s` (a true minus), `±0/s` for none. */
export function gainLabel(gain: Num): string {
  if (eq(gain, 0)) return '±0/s';
  return `${lt(gain, 0) ? '−' : '+'}${fmtRate(gain.abs())}/s`;
}
