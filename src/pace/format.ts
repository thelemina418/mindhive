import { fmt } from '../engine/num';
import { MAX_GAP_HOURS } from './gaps';
import type { PaceReport } from './run';

/** Credited hours as the report prints them: one decimal, then h (`4.2h`). */
export const hoursText = (hours: number): string => `${hours.toFixed(1)}h`;

/** Whether a record is one of the Stones: the first (`the-stone-is-made`) or a later one Multiplicatio counts (`stone-<n>`). */
const isStone = (id: string): boolean => id === 'the-stone-is-made' || /^stone-\d+$/.test(id);

/**
 * The runner's printout: the milestone timeline (with the hive, for a
 * milestone recorded with it), then the recurring milestones, one line per
 * hive (#34), then every Stone made, the first and Multiplicatio's, on one
 * line with its hours and hive so their growth shows (#62), then flagged
 * stretches, then the other checks' `flags` (`checks.ts`).
 */
export function formatReport(r: PaceReport, flags: readonly string[] = []): string[] {
  const lines = [`Pace · ${r.cycles} cycles · ${hoursText(r.endHours)} credited · honey ${fmt(r.state.honey)}`, ''];
  lines.push('Milestones (milestone · credited hours · target)');
  const recurring = r.reached.filter((m) => m.recurs && !isStone(m.id));
  for (const m of r.reached.filter((m) => !m.recurs)) {
    const hive = m.hive === undefined ? '' : ` · hive ${m.hive}`;
    lines.push(`  ${m.label} · ${hoursText(m.hours)}${hive} · target ${m.target}`);
  }
  for (const m of r.unreached) lines.push(`  ${m.label} · not reached · target ${m.target}`);
  if (r.reached.length + r.unreached.length === 0) lines.push('  (none registered)');
  if (recurring.length > 0) {
    lines.push('Recurring milestones, per hive (milestone credited hours)');
    const hives = [...new Set(recurring.map((m) => m.hive))];
    for (const hive of hives) {
      const inHive = recurring.filter((m) => m.hive === hive).map((m) => `${m.label} ${hoursText(m.hours)}`);
      lines.push(`  hive ${hive} · ${inHive.join(' · ')}`);
    }
  }
  const stones = r.reached.filter((m) => isStone(m.id));
  if (stones.length > 0) {
    const each = stones.map((m, i) => `Stone ${i + 1} ${hoursText(m.hours)}${m.hive === undefined ? '' : `, hive ${m.hive}`}`);
    lines.push(`Stones made (Stone credited hours, hive) · ${each.join(' · ')}`);
  }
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
