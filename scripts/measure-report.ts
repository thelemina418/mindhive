/** What `npm run measure -- --record` prints (#233): a line saying what was recorded, then the verdict and each failure. */
import type { Standing } from './measure-args';
import { CELL, type Checked, type Failure } from './measure-record';

/** At most this many failures are listed; the rest are counted. */
const SHOWN = 20;

const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One failure as a line: the frame, the mark or cell, and what was seen. */
export function failureLine(f: Failure): string {
  if (f.kind === 'empty') return f.why;
  const when = `frame ${f.frame} (${seconds(f.ms)})`;
  if (f.kind === 'jump') {
    const drawn = `drawn ${f.units} map units from where it was (one cell is ${CELL.toFixed(2)})`;
    return f.cells > 1 ? `${when}: mark ${f.dot} jumped ${plural(f.cells, 'cell')}, ${f.from.at} → ${f.to.at}, ${drawn}` : `${when}: mark ${f.dot} at ${f.to.at} was ${drawn}`;
  }
  return `${when}: cell ${f.cell} is struck (since frame ${f.firstStruck}) but drew no trace of the strike, in ${plural(f.frames, 'frame')}`;
}

/** The report for a recording of `minutes` of play at `speed` from `seed` on `shell` (named unless Lilith), with an armoury standing or nurses hatched if `standing` says so, and whether it passed. */
export function report(checked: Checked, { minutes, speed, seed, shell = 'lilith', standing = null }: { minutes: number; speed: number; seed: number; shell?: string; standing?: Standing | null }): { ok: boolean; text: string } {
  const on = `${shell === 'lilith' ? '' : ` on ${shell}`}${standing === 'nurse' ? ' with nurses hatched' : standing === 'armoury' ? ' with an armoury standing' : ''}`;
  const head = `measure: recorded ${plural(minutes, 'minute')} of play at ×${speed} from seed ${seed}${on} (the game played ${(checked.played / 60_000).toFixed(1)}): ${plural(checked.frames, 'frame')} over ${seconds(checked.ms)}, ${plural(checked.dots, 'bee mark')}, ${plural(checked.struck, 'cell')} struck.`;
  const { failures } = checked;
  if (!failures.length) return { ok: true, text: `${head}\nmeasure: passed. No bee mark moved more than one cell between frames; every struck cell drew the strike’s trace from its first frame.` };
  const lines = failures.slice(0, SHOWN).map((f) => `  ${failureLine(f)}`);
  if (failures.length > SHOWN) lines.push(`  … and ${failures.length - SHOWN} more`);
  return { ok: false, text: [head, `measure: FAILED, ${plural(failures.length, 'failure')}:`, ...lines].join('\n') };
}
