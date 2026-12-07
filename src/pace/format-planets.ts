/** The pace report's planet lines and the grid's planet columns (spec 07, Pace runner). */
import { ACHIEVEMENT_NAME, grantName, PLANET_SYMBOL, shellById, type BuildingKind } from '../engine/engine';
import { gapHours, longestOptionGap, MAX_OPTION_GAP_HOURS, neverUsed, optionLabel, type Fell, type Imported } from './planets';
import type { PaceReport } from './run';
import { clock } from './targets';

const h = (hours: number): string => `${hours.toFixed(1)}h`;
const miss = (bad: boolean): string => (bad ? ' ✗' : '');

/** `♄ ×1.05 · ♃ ×1.00 · …`, in Tree order. */
const blessingWords = (f: Fell): string => f.blessings.map((b) => `${PLANET_SYMBOL[b.planet]} ×${b.factor.toFixed(2)}`).join(' · ');

/** `39.0h · ♃ nurse (21.0h) → Gha'agsheblah falls (60.0h)`. */
const gapWords = (report: PaceReport): string => {
  const g = longestOptionGap(report);
  return `${h(gapHours(g))} · ${g.from.label} (${h(g.from.hours)}) → ${g.to.label} (${h(g.to.hours)})`;
};

const gapMissed = (report: PaceReport): boolean => gapHours(longestOptionGap(report)) > MAX_OPTION_GAP_HOURS;

/** The options granted, the longest gap between them, the blessings at each fall, and the options used. */
export function planetLines(report: PaceReport): string[] {
  const lines = ['Options granted, credited time and the shell attempted'];
  if (report.options.length === 0) lines.push('  none');
  for (const o of report.options) lines.push(`  ${clock(o.hours)}  ${PLANET_SYMBOL[o.planet]} ${o.planet} level ${o.level} · ${grantName(o.grant)} · ${shellById(o.shell).name}`);
  lines.push(`Longest gap between options, through Gha'agsheblah's fall · ${gapWords(report)} (target at most ${MAX_OPTION_GAP_HOURS}h)${gapMissed(report) ? ' ✗' : '.'}`);
  lines.push('Blessings at each fall');
  if (report.fell.length === 0) lines.push('  no fall');
  for (const f of report.fell) lines.push(`  ${shellById(f.shell).name} · ${blessingWords(f)}`);
  lines.push('Options used (target: each kind and the caste granted, used)');
  lines.push(`  Spurs deployed, each attempt · ${report.attempts.map((a) => a.deployed.spur).join(' · ')}`);
  lines.push(`  Nectaries deployed, each attempt · ${report.attempts.map((a) => a.deployed.nectary).join(' · ')}`);
  lines.push(`  Nurses at each fall · ${report.fell.length === 0 ? 'no fall' : report.fell.map((f) => `${shellById(f.shell).name} ${f.nurses}`).join(' · ')}`);
  const never = neverUsed(report);
  lines.push(`Options never used, for the author to cut or change · ${never.length === 0 ? 'none.' : `${never.join(' · ')} ✗`}`);
  return lines;
}

/** The imported start: the levels it carried, the achievements it held and when, then each shell's fall, cumulative and its own. Reported, never judged. */
export function importedLines({ levels, report }: Imported): string[] {
  const carried = levels.map((l) => `${PLANET_SYMBOL[l.planet]} ${l.level}`).join(' · ');
  const held = report.achievements.map((a) => `${ACHIEVEMENT_NAME[a.id]} ${clock(a.hours)}`).join(' · ');
  const lines = [
    `Imported start, the built-v30 fixture’s planet time and deeds, to Choronzon’s fall (reported, not judged) · ${carried === '' ? 'no levels' : carried}`,
    `  Achievements held, each first held at · ${held === '' ? 'none' : held}`,
  ];
  let previous = 0;
  for (const fall of report.reached.filter((m) => m.id.endsWith('-falls'))) {
    lines.push(`  ${clock(fall.hours)}  ${fall.label}, its own ${clock(fall.hours - previous)}`);
    previous = fall.hours;
  }
  return lines;
}

/** The grid's planet columns' heads. */
export const PLANET_HEADS = [
  'Options granted (credited)',
  `Longest gap between options (at most ${MAX_OPTION_GAP_HOURS}h)`,
  'Blessings at the last fall',
  'Options used: spurs · nectaries deployed · nurses at the last fall (each granted, used)',
  'Imported start, falls (reported)',
] as const;

/** One grid row's planet cells. */
export function planetCells(report: PaceReport, imported: Imported | undefined): string[] {
  const last = report.fell.at(-1);
  const sum = (kind: BuildingKind) => report.attempts.reduce((n, a) => n + a.deployed[kind], 0);
  const falls = imported?.report.reached.filter((m) => m.id.endsWith('-falls')).map((m) => `${shellById(m.id.replace(/-falls$/, '') as Fell['shell']).name} ${clock(m.hours)}`);
  return [
    report.options.length === 0 ? 'none' : report.options.map((o) => `${optionLabel(o)} ${h(o.hours)}`).join(' · '),
    `${h(gapHours(longestOptionGap(report)))}${miss(gapMissed(report))}`,
    last ? blessingWords(last) : '—',
    `${sum('spur')} · ${sum('nectary')} · ${last?.nurses ?? 0}${miss(neverUsed(report).length > 0)}`,
    falls === undefined ? '—' : falls.length === 0 ? 'none' : falls.join(' · '),
  ];
}
