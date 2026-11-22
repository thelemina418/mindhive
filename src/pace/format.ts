import { fmt } from '../engine/num';
import { JUDGED_HOURS, MAX_GAP_HOURS } from './gaps';
import type { PaceReport } from './run';

const h = (hours: number) => `${hours.toFixed(1)}h`;

/** The runner's printout: the milestone timeline, then flagged stretches, then the other checks' `flags` (`checks.ts`). */
export function formatReport(r: PaceReport, flags: readonly string[] = []): string[] {
  const lines = [`Pace · ${r.cycles} cycles · ${h(r.endHours)} credited · honey ${fmt(r.state.honey)}`, ''];
  lines.push('Milestones (milestone · credited hours · target)');
  for (const m of r.reached) lines.push(`  ${m.label} · ${h(m.hours)} · target ${m.target}`);
  for (const m of r.unreached) lines.push(`  ${m.label} · not reached · target ${m.target}`);
  if (r.reached.length + r.unreached.length === 0) lines.push('  (none registered)');
  lines.push('');
  if (r.gaps.length + flags.length === 0) {
    lines.push(`No stretch over ${MAX_GAP_HOURS}h without a new milestone through ${JUDGED_HOURS}h, and no other check flagged.`);
  }
  for (const g of r.gaps) {
    lines.push(
      `FLAG: ${h(g.to.hours - g.from.hours)} with no new milestone (${g.from.label} ${h(g.from.hours)} → ${g.to.label} ${h(g.to.hours)})`,
    );
  }
  for (const f of flags) lines.push(`FLAG: ${f}`);
  return lines;
}
