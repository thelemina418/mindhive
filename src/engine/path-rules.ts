/**
 * What the paths' virtues (spec 06, The paths' virtues; `paths.ts`) read
 * from the ground as play moves it: the ground a breather began on (Resh),
 * the cells taken this session (Lamed), Claritas's reach (Ayin, Nun, Yod),
 * a nursery in it (Yod), and the strike Teth's soldiers make from a cell
 * just taken. `sway.ts` and `play.ts` call them. Pure.
 */
import { depthOf, HEART, neighbours, type Cell } from './map';
import { edgeCap } from './elites';
import { byKey } from './front';
import { warmthAt, type Warmth } from './warmth';
import type { Paths } from './paths';
import type { Virtues } from './virtues';
import type { Shell } from './shells';
import type { BuildingLevels, Buildings, HandChange, Session } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The step the session running began at, or null: in tending, and in a session from an older save. */
const begunAt = (session: Pick<Session, 'mode' | 'from'>): number | null => (session.mode === 'tending' ? null : (session.from?.played ?? null));

/** `cells` as they stood at step `step`: each change after it undone, the latest first. Only a cell's side is put back. */
export function groundAt(cells: Cells, changes: readonly HandChange[], step: number): Cells {
  const out: Record<string, Cell> = { ...cells };
  for (let i = changes.length - 1; i >= 0; i--) {
    const c = changes[i]!;
    if (c.step <= step) break;
    if (c.cell === undefined || out[c.cell] === undefined) continue;
    out[c.cell] = { ...out[c.cell]!, side: c.won ? 'shell' : 'hive' };
  }
  return out;
}

/** Resh's ground (spec 06, The paths' virtues): in a breather with Resh open, the ground it began on, past which her alarm rises no step until it ends; else null. */
export const breatherGround = (paths: Paths, session: Pick<Session, 'mode' | 'from'>, cells: Cells, changes: readonly HandChange[]): Cells | null => {
  const at = begunAt(session);
  return paths.has('resh') && session.mode === 'breather' && at !== null ? groundAt(cells, changes, at) : null;
};

/** Lamed's cells (spec 06, The paths' virtues): with Lamed open, the cells taken since the session running began and held still, each as warm as the Heart; none in tending. */
export function takenThisSession(paths: Paths, session: Pick<Session, 'mode' | 'from'>, cells: Cells, changes: readonly HandChange[]): string[] {
  const at = begunAt(session);
  if (!paths.has('lamed') || at === null) return [];
  const out = new Set<string>();
  for (const c of changes) if (c.step > at && c.won && c.cell !== undefined && cells[c.cell]?.side === 'hive') out.add(c.cell);
  return [...out].sort(byKey);
}

/** Claritas's reach (spec 06, The paths' virtues): its rank, and with Ayin open one cell more for each rank of Silentium. The held cells this far from the Heart lose no warmth. */
export const claritasReach = (virtues: Virtues, paths: Paths): number => (virtues.claritas === 0 ? 0 : virtues.claritas + (paths.has('ayin') ? virtues.silentium : 0));

/** Whether `key` is inside Claritas's `reach`: within it of the Heart, along the ground. */
export const inReach = (shell: Shell, reach: number, key: string): boolean => reach > 0 && key !== HEART && depthOf(shell, key) <= reach;

/** The levels the nurseries among `buildings` nurse at (Yod, spec 06, The paths' virtues): with Yod open, one higher inside Claritas's `reach`; `levels` as they are otherwise. */
export function nurseLevels(shell: Shell, buildings: Buildings, levels: BuildingLevels, paths: Paths, reach: number): BuildingLevels {
  if (!paths.has('yod') || reach === 0) return levels;
  const out: Record<string, BuildingLevels[string]> = { ...levels };
  for (const [key, kind] of Object.entries(buildings)) if (kind === 'nursery' && inReach(shell, reach, key)) out[key] = { level: (levels[key]?.level ?? 1) + 1, work: levels[key]?.work ?? 0 };
  return out;
}

/**
 * Teth's strike (spec 06, The paths' virtues): the `n` soldiers Largitas
 * hatched on each cell of `taken` strike at once across its edges into her
 * cells beside it, by key, at most an edge's cap across each (`edge`,
 * Fortitudo's, more), each at the taken cell's warmth × `harder` there. The
 * strike on each of her cells, added up.
 */
export function tethStrike(shell: Shell, cells: Cells, taken: Iterable<string>, n: number, warmth: Warmth, each: number, harder: (key: string) => number, edge = 0): Map<string, number> {
  const out = new Map<string, number>();
  for (const from of taken) {
    let left = n;
    const by = warmthAt(warmth, from) * harder(from) * each;
    for (const into of [...neighbours(shell, from)].sort(byKey)) {
      if (left <= 0) break;
      if (cells[into]?.side !== 'shell') continue;
      const m = Math.min(left, edgeCap(shell, cells, into, edge));
      left -= m;
      out.set(into, (out.get(into) ?? 0) + m * by);
    }
  }
  return out;
}
