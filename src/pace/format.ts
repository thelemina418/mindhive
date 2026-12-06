import { MAX_GAP_HOURS } from './gaps';
import type { PaceReport } from './run';

/** Credited hours to one decimal place. */
const h = (hours: number): string => `${hours.toFixed(1)}h`;

/** The report as printed: the run, each milestone beside its target, then the checks. */
export function formatReport(report: PaceReport): string[] {
  const lines = [`Pace · plain player · ${h(report.credited)} credited · ${report.sessions} sessions · ${report.breathers} breathers`, ''];
  if (report.reached.length === 0) lines.push('No milestones yet.');
  for (const m of report.reached) lines.push(`${h(m.hours).padStart(7)}  ${m.label}  (target ${m.target})`);
  lines.push('');
  if (report.gaps.length === 0) lines.push(`No flat stretch over ${MAX_GAP_HOURS}h.`);
  for (const g of report.gaps) lines.push(`Flat stretch · ${h(g.to.hours - g.from.hours)} · ${g.from.label} (${h(g.from.hours)}) → ${g.to.label} (${h(g.to.hours)})`);
  lines.push(report.tendingChanged ? 'Tending changed the game: the hive must be frozen in tending.' : 'Tending never changed the game.');
  return lines;
}
