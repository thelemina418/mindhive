import { MAX_GAP_HOURS } from './gaps';
import { MILESTONES, type PaceReport } from './run';
import { busiestHourAfterFirst, clock, FIRST_GROUND_MINUTES, FIRST_SESSION_MINUTES, fortMoved, MAX_CHANGES_PER_HOUR, missed } from './targets';

/** Credited hours to one decimal place. */
const h = (hours: number): string => `${hours.toFixed(1)}h`;

const miss = (bad: boolean): string => (bad ? ' ✗' : '');

/** Whether the run is long enough to judge the fort moves after the first hour, and none changed anything. */
const fortMissed = (report: PaceReport): boolean => report.credited > 1 && !fortMoved(report);

/** The report as printed: the run, each milestone beside its target, then the checks. */
export function formatReport(report: PaceReport, seed: number): string[] {
  const lines = [`Pace · plain player · seed ${seed} · ${h(report.credited)} credited · ${report.sessions} sessions · ${report.breathers} breathers`, ''];
  if (report.reached.length === 0) lines.push('No milestones yet.');
  for (const m of report.reached) lines.push(`${clock(m.hours)}  ${m.label}  (target ${m.target})`);
  lines.push('');
  const busiest = busiestHourAfterFirst(report);
  lines.push(`Ground held at each credited hour from 0 · ${report.ground.join(' · ')}`);
  lines.push(`Ground changed hands each credited hour · ${report.changes.join(' · ')}`);
  lines.push(`After the first hour, at most ${busiest} in an hour (target at most ${MAX_CHANGES_PER_HOUR})${busiest > MAX_CHANGES_PER_HOUR ? ' ✗' : '.'}`);
  lines.push(`Tendings whose fort move changed its cell, each credited hour · ${report.fortMoves.join(' · ')}`);
  const moves = report.fortMoves.slice(1).reduce((n, m) => n + m, 0);
  lines.push(`After the first hour, the fort moved in ${moves} ${moves === 1 ? 'tending' : 'tendings'} (target at least 1)${fortMissed(report) ? ' ✗' : '.'}`);
  lines.push(report.honeyZero ? 'Honey per second fell to 0 ✗' : 'Honey per second never fell to 0.');
  if (report.gaps.length === 0) lines.push(`No flat stretch over ${MAX_GAP_HOURS}h.`);
  for (const g of report.gaps) lines.push(`Flat stretch · ${h(g.to.hours - g.from.hours)} · ${g.from.label} (${h(g.from.hours)}) → ${g.to.label} (${h(g.to.hours)})`);
  lines.push(report.tendingChanged ? 'Tending changed the game: the hive must be frozen in tending.' : 'Tending never changed the game.');
  lines.push('');
  const missing = missed(report);
  if (missing.length === 0) lines.push('Every target met.');
  for (const m of missing) lines.push(`Missed: ${m}`);
  return lines;
}

/** One run of a grid: a seed and its report. */
export interface GridRow {
  readonly seed: number;
  readonly report: PaceReport;
}

/** The grid as one Markdown table (ADR 0005, How to re-derive): a row a seed, each target missed marked ✗. */
export function formatGrid(rows: readonly GridRow[]): string[] {
  const [ground, stall, deployment, deposit] = MILESTONES;
  const out = [
    `| Seed | ${ground!.label} (${ground!.target}) | ${deployment!.label} (${deployment!.target}) | ${deposit!.label} (${deposit!.target}) | ${stall!.label} | Changes of hands, busiest hour after the first (at most ${MAX_CHANGES_PER_HOUR}) | Changes per credited hour | Ground held at each credited hour from 0 | Fort moves per credited hour (at least one after the first hour) | Honey/s ever 0 |`,
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const { seed, report } of rows) {
    const at = (id: string) => report.reached.find((m) => m.id === id)?.hours;
    const first = at(ground!.id);
    const stalled = at(stall!.id);
    const busiest = busiestHourAfterFirst(report);
    const inSession = (hours: number | undefined) => (hours === undefined ? 'never ✗' : `${clock(hours)}${miss(hours * 60 >= FIRST_SESSION_MINUTES)}`);
    const cells = [
      String(seed),
      first === undefined ? 'never ✗' : `${clock(first)}${miss(first * 60 >= FIRST_GROUND_MINUTES)}`,
      inSession(at(deployment!.id)),
      inSession(at(deposit!.id)),
      stalled === undefined ? 'never' : clock(stalled),
      `${busiest}${miss(busiest > MAX_CHANGES_PER_HOUR)}`,
      report.changes.join(' · '),
      report.ground.join(' · '),
      `${report.fortMoves.join(' · ')}${miss(fortMissed(report))}`,
      report.honeyZero ? 'yes ✗' : 'no',
    ];
    out.push(`| ${cells.join(' | ')} |`);
  }
  return out;
}
