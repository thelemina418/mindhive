import { fmt } from '../engine/num';
import { MAX_GAP_HOURS } from './gaps';
import type { PaceReport } from './run';

/** Credited hours as the report prints them: one decimal, then h (`4.2h`). */
export const hoursText = (hours: number): string => `${hours.toFixed(1)}h`;

/** The runner's printout: the milestone timeline (with the hive, for a milestone recorded with it), then flagged stretches, then the other checks' `flags` (`checks.ts`). */
export function formatReport(r: PaceReport, flags: readonly string[] = []): string[] {
  const lines = [`Pace · ${r.cycles} cycles · ${hoursText(r.endHours)} credited · honey ${fmt(r.state.honey)}`, ''];
  lines.push('Milestones (milestone · credited hours · target)');
  for (const m of r.reached) {
    const hive = m.hive === undefined ? '' : ` · hive ${m.hive}`;
    lines.push(`  ${m.label} · ${hoursText(m.hours)}${hive} · target ${m.target}`);
  }
  for (const m of r.unreached) lines.push(`  ${m.label} · not reached · target ${m.target}`);
  if (r.reached.length + r.unreached.length === 0) lines.push('  (none registered)');
  lines.push('');
  if (r.gaps.length + flags.length === 0) {
    lines.push(`No stretch over ${MAX_GAP_HOURS}h without a new milestone in any hive, and no other check flagged.`);
  }
  for (const g of r.gaps) {
    lines.push(
      `FLAG: ${hoursText(g.to.hours - g.from.hours)} with no new milestone (${g.from.label} ${hoursText(g.from.hours)} → ${g.to.label} ${hoursText(g.to.hours)})`,
    );
  }
  for (const f of flags) lines.push(`FLAG: ${f}`);
  return lines;
}
