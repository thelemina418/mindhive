/**
 * The pace grid's report (#144): every seed × player run in one table, each
 * milestone's cell flagged against its window. A report, not a gate: the
 * runner exits 0 whatever is flagged.
 */
import type { PlayerId } from './args';
import { hoursText } from './format';
import type { Milestone, ReachedMilestone, Window } from './run';

/** One run of the grid, as a worker hands it back. */
export interface GridRow {
  readonly player: PlayerId;
  readonly seed: number;
  /** Credited hours when the run stopped. */
  readonly endHours: number;
  readonly reached: readonly ReachedMilestone[];
  /** The run's `paceFlags`. */
  readonly flags: readonly string[];
}

/** Hours to the minute: credited seconds gather rounding error, as the pins round them. */
const toMinute = (hours: number): number => Math.round(hours * 60) / 60;

/**
 * Whether a milestone's cell is flagged: reached outside its window, or not
 * reached in a run that went past the window's end. A milestone with no
 * window is never flagged.
 */
export function outsideWindow(window: Window | undefined, hours: number | undefined, endHours: number): boolean {
  if (!window) return false;
  if (hours === undefined) return window.max !== undefined && endHours >= window.max;
  const h = toMinute(hours);
  return (window.min !== undefined && h < window.min) || (window.max !== undefined && h > window.max);
}

/** A window as the header prints it: `3–5h`, `≤1h` or `≥125h`. */
function windowText({ min, max }: Window): string {
  if (min !== undefined && max !== undefined) return `${min}–${max}h`;
  return max !== undefined ? `≤${max}h` : `≥${min}h`;
}

const FLAG = '✗';
const width = (s: string): number => [...s].length;

/**
 * The grid as a Markdown table, padded to read in a terminal: a row per
 * (player, seed), a column per milestone that is not recurring or counted
 * (its header carrying its window), and the run's flags last. A cell is the
 * credited hours, with the hive where the milestone is recorded in one, and
 * ✗ where it is flagged. A milestone no row reached and none flagged takes no
 * column.
 */
export function formatGrid(rows: readonly GridRow[], milestones: readonly Milestone[]): string[] {
  const cell = (row: GridRow, m: Milestone): { text: string; shown: boolean } => {
    const r = row.reached.find((x) => x.id === m.id);
    const flagged = outsideWindow(m.window, r?.hours, row.endHours);
    const base = r === undefined ? '—' : `${hoursText(r.hours)}${r.hive === undefined ? '' : `, hive ${r.hive}`}`;
    return { text: flagged ? `${base} ${FLAG}` : base, shown: r !== undefined || flagged };
  };
  const columns = milestones.filter((m) => !m.recurs && !m.counted).filter((m) => rows.some((row) => cell(row, m).shown));
  const header = ['player', 'seed', ...columns.map((m) => (m.window ? `${m.label} ${windowText(m.window)}` : m.label)), 'flags'];
  const body = rows.map((row) => [row.player, String(row.seed), ...columns.map((m) => cell(row, m).text), row.flags.join('; ')]);
  const widths = header.map((h, i) => Math.max(width(h), ...body.map((r) => width(r[i]!))));
  const line = (cells: readonly string[]) => `| ${cells.map((c, i) => c + ' '.repeat(widths[i]! - width(c))).join(' | ')} |`;
  return [
    line(header),
    line(widths.map((w) => '-'.repeat(w))),
    ...body.map(line),
    '',
    `${FLAG} outside the milestone’s window, or not reached by the run’s end once past it.`,
  ];
}
