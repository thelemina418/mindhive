import { HORIZON_HOURS } from './buy';
import { earlyMissed, earlyWords, FIRST_LEVEL_MINUTES } from './early';
import { nextBetter, jellyRate, type Rung, type Earned } from './farming';
import { FLICKER_MINUTES } from './flicker';
import { importedLines, PLANET_HEADS, planetCells, planetLines } from './format-planets';
import type { Imported } from './planets';
import { MAX_GAP_HOURS } from './gaps';
import { CLIMBED, FALLS, MILESTONES, type Attempt, type PaceReport } from './run';
import { ACHIEVEMENT_NAME, LAST_NAMED, queenReadout, shellById, strengthReadout, type QueenPower } from '../engine/engine';
import { AFFORD_AT_MOST, before, burst, busiestHourAfterFirst, clock, fallMissed, fallOf, fewLevels, FIRST_GROUND_MINUTES, FIRST_SESSION_MINUTES, fortMoved, into, missed, ownTime, prose, ratioOf, ratioWords, shop, TREND, TREND_FROM } from './targets';

/** Credited hours to one decimal place. */
const h = (hours: number): string => `${hours.toFixed(1)}h`;

const miss = (bad: boolean): string => (bad ? ' ✗' : '');
const ends = (bad: boolean): string => (bad ? ' ✗' : '.');

/** Whether the run is long enough to judge the fort moves after the first hour, and none changed anything. */
const fortMissed = (report: PaceReport): boolean => report.credited > 1 && !fortMoved(report);

/** The strength levels the plain player bought in all its tendings, by kind, then the allowance points. */
const bought = (report: PaceReport): { kinds: { name: string; level: number }[]; points: number } => {
  const count = (what: string) => report.buys.flat().filter((b) => b === what).length;
  return { kinds: strengthReadout(report.state).kinds.map(({ kind, name }) => ({ name, level: count(kind) })), points: count('point') };
};

/** `Stingers 2 · allowance points 1`. */
const boughtWords = (report: PaceReport): string => {
  const { kinds, points } = bought(report);
  return [...kinds.map((k) => `${k.name} ${k.level}`), `allowance points ${points}`].join(' · ');
};

/** The Queen powers held at the run's end, each with its name: every level held was bought by the plain player. */
const powers = (report: PaceReport): { name: string; level: number }[] => queenReadout(report.state).map(({ name, level }) => ({ name, level }));

/** `Fecund 3 · Viaticum 2 · Quickening 1 · Temenos 0`. */
const powerWords = (report: PaceReport): string => powers(report).map((p) => `${p.name} ${p.level}`).join(' · ');

/** An attempt's flicker: `none`, or how many cells. */
const flickerWords = (a: Attempt): string => (a.flicker.length === 0 ? 'none' : `${a.flicker.length}`);

/** `3 over 2.5h`: a yield's jelly and time, or that it didn't fall. */
const earnedWords = (y: Earned | null): string => (y === null ? 'didn’t fall' : `${y.jelly.toFixed(2)} over ${h(y.hours)}`);

/** A Queen power's name, as the bivouac's panel reads it. */
const NAMES: { readonly [P in QueenPower]: string } = { fecund: 'Fecund', viaticum: 'Viaticum', quickening: 'Quickening', temenos: 'Temenos' };
const powerName = (power: QueenPower): string => NAMES[power];

/** One rung of the farming check: `Gamaliel retaken 1.20 a credited hour (3.00 over 2.5h) · Samael taken 2.00 (32.00 over 16.0h)`. */
const rungWords = (r: Rung): string =>
  `${shellById(r.retaken).name} retaken ${jellyRate(r.retake).toFixed(2)} (${earnedWords(r.retake)}) · ${shellById(r.next).name} taken ${jellyRate(r.taken).toFixed(2)} (${earnedWords(r.taken)})`;

/** The attempt's lines: its shell and bounds, each milestone into it, its per-attempt targets, its royal jelly and the powers it began with. */
function attemptLines(report: PaceReport, a: Attempt, i: number): string[] {
  const lines = [`Attempt ${i + 1} · ${shellById(a.shell).name} · ${clock(a.from)} to ${clock(a.to)} credited`];
  if (a.powers.length > 0) lines.push(`  Queen powers bought before it · ${a.powers.map((p) => powerName(p)).join(', ')}`);
  for (const m of report.reached) {
    if (m.attempt === i && MILESTONES.some((t) => t.id === m.id)) lines.push(`  ${clock(m.hours - a.from)} into it  ${m.label}  (target ${m.target})`);
  }
  if (a.early) lines.push(`  Honey ${FIRST_LEVEL_MINUTES} minutes into it · ${a.early.honey}, the cheapest level ${a.early.price} (target covers it)${ends(earlyMissed(a.early))}`);
  lines.push(`  Longest flat stretch · ${h(a.longest)} (target at most ${MAX_GAP_HOURS}h)${ends(a.longest > MAX_GAP_HOURS)}`);
  const { few, of } = fewLevels(a);
  lines.push(`  Levels a tending could afford · ${a.afford.length === 0 ? 'no tendings' : a.afford.join(' · ')}`);
  lines.push(`  ${few} of ${of} tendings could afford at most ${AFFORD_AT_MOST} levels (target at least 3 in 4)${ends(shop(a))}`);
  lines.push(`  Flicker, cells lost back within ${FLICKER_MINUTES} credited minutes · ${flickerWords(a)} (target none)${ends(a.flicker.length > 0)}`);
  for (const f of a.flicker) lines.push(`    ${f.cell} taken ${clock(f.taken)}, lost ${clock(f.lost)}`);
  lines.push(`  Royal jelly · bounty ${a.bounty} · tribute ${a.tribute.toFixed(2)}`);
  return lines;
}

/**
 * Each shell's fall: its cumulative and its own time (from the fall before)
 * beside its target, then each shell that never fell though its band has
 * closed. A shell not yet due is left out.
 */
function fallLines(report: PaceReport): string[] {
  const lines: string[] = [];
  let previous = 0;
  for (const shell of CLIMBED) {
    const fall = fallOf(report, shell.id);
    const target = FALLS.find((m) => m.id === `${shell.id}-falls`)!.target;
    const bad = miss(fallMissed(report, shell.id));
    if (fall) {
      const ratio = shell.place > LAST_NAMED ? ratioOf(report, shell.id) : undefined;
      const of = ratio === undefined ? '' : `, ${ratio.toFixed(2)}× ${prose(before(shell.id).id)}’s`;
      lines.push(`${clock(fall.hours)}  ${fall.label}, its own ${clock(fall.hours - previous)}${of}  (target ${target})${bad}`);
      previous = fall.hours;
    } else if (bad) lines.push(`never    ${shell.name} falls  (target ${target})${bad}`);
  }
  return lines;
}

/** The burst (spec 08): each supernal shell's own time against the trend from Gha'agsheblah's, once she has fallen. */
function burstLines(report: PaceReport): string[] {
  const all = burst(report);
  if (all.length === 0) return [];
  const lines = [`The burst, each supernal shell’s own time under the ${TREND}× trend from ${prose(TREND_FROM)}’s own ${clock(ownTime(report, TREND_FROM)!)}`];
  for (const b of all) {
    const trend = `(trend ${clock(b.trend)})${ends(b.missed)}`;
    lines.push(`  ${shellById(b.shell).name} ${b.own === undefined ? 'not fallen' : clock(b.own)} ${trend}`);
  }
  return lines;
}

/** `Transitus 111:30:00 · Corona 224:30:00`, by `time`, or `none`. */
const heldWords = (report: PaceReport, time: (hours: number) => string): string =>
  report.achievements.length === 0 ? 'none' : report.achievements.map((a) => `${ACHIEVEMENT_NAME[a.id]} ${time(a.hours)}`).join(' · ');

/**
 * The report as printed: the run, each shell's fall beside its target, each
 * attempt, then the run's checks, the planets' lines, the imported start (if
 * run) and what the run missed.
 */
export function formatReport(report: PaceReport, seed: number, imported?: Imported): string[] {
  const lines = [`Pace · plain player · seed ${seed} · ${h(report.credited)} credited · ${report.sessions} sessions · ${report.breathers} breathers`, ''];
  const falls = fallLines(report);
  if (falls.length > 0) lines.push(...falls, '');
  const bursting = burstLines(report);
  if (bursting.length > 0) lines.push(...bursting, '');
  for (const a of report.attempts.entries()) lines.push(...attemptLines(report, a[1], a[0]), '');
  lines.push(`Queen powers bought by kind · ${powerWords(report)}`);
  const never = powers(report).filter((p) => p.level === 0);
  if (never.length > 0) lines.push(`Queen powers never bought, for the owner to cut or merge · ${never.map((p) => p.name).join(' · ')}`);
  lines.push(`Achievements held, each first held at · ${heldWords(report, clock)}`);
  if (report.farming.length > 0) lines.push('Farming check, royal jelly a credited hour (target: the next better on every rung)');
  for (const r of report.farming) lines.push(`  ${rungWords(r)}${ends(!nextBetter(r))}`);
  lines.push(`Ground held at each credited hour from 0 · ${report.ground.join(' · ')}`);
  lines.push(`Ground changed hands each credited hour (counted, not judged) · ${report.changes.join(' · ')}`);
  lines.push(`Tendings whose fort move changed its cell, each credited hour · ${report.fortMoves.join(' · ')}`);
  const moves = report.fortMoves.slice(1).reduce((n, m) => n + m, 0);
  lines.push(`After the first hour, the fort moved in ${moves} ${moves === 1 ? 'tending' : 'tendings'} (target at least 1)${ends(fortMissed(report))}`);
  lines.push(`Levels bought by kind · ${boughtWords(report)}`);
  const unbought = bought(report).kinds.filter((k) => k.level === 0);
  if (unbought.length > 0) lines.push(`Never bought · ${unbought.map((k) => k.name).join(' · ')}`);
  lines.push(`Bought each tending · ${report.buys.map((b) => (b.length === 0 ? 'nothing' : b.join(', '))).join(' · ')}`);
  lines.push(`Fallback buys (the cheapest, when no copy took ground within ${HORIZON_HOURS}h) · ${report.fallbacks}`);
  lines.push(report.honeyZero ? 'Honey per second fell to 0 ✗' : 'Honey per second never fell to 0.');
  if (report.gaps.length === 0) lines.push(`No flat stretch over ${MAX_GAP_HOURS}h.`);
  for (const g of report.gaps) lines.push(`Flat stretch · ${h(g.to.hours - g.from.hours)} · ${g.from.label} (${h(g.from.hours)}) → ${g.to.label} (${h(g.to.hours)})`);
  lines.push(report.tendingChanged ? 'Tending changed the game: the hive must be frozen in tending.' : 'Tending never changed the game.');
  lines.push(...planetLines(report));
  if (imported) lines.push(...importedLines(imported));
  lines.push('');
  const missing = missed(report);
  if (missing.length === 0) lines.push('Every target met.');
  for (const m of missing) lines.push(`Missed: ${m}`);
  return lines;
}

/** The first numbered shell, judged by its ratio to Thaumiel's own time. */
const NUMBERED = CLIMBED.at(-1)!;

/** `1.35×`, or `—` until it and the shell before have fallen; marked when outside its band. */
const ratioCell = (report: PaceReport): string => {
  const ratio = ratioOf(report, NUMBERED.id);
  return ratio === undefined ? `—${miss(fallMissed(report, NUMBERED.id))}` : `${ratio.toFixed(2)}×${miss(fallMissed(report, NUMBERED.id))}`;
};

/** `30.0h · 38.0h · 65.5h ✗`: each supernal shell's own time, `never` while not fallen, marked over the trend; `—` before Gha'agsheblah falls. */
const burstCell = (report: PaceReport): string => {
  const all = burst(report);
  return all.length === 0 ? '—' : all.map((b) => `${b.own === undefined ? 'never' : h(b.own)}${miss(b.missed)}`).join(' · ');
};

/** One run of a grid: a seed, its report, and its imported start if run. */
export interface GridRow {
  readonly seed: number;
  readonly report: PaceReport;
  readonly imported?: Imported;
}

/** The grid as one Markdown table (ADR 0005, How to re-derive): a row a seed, each target missed marked ✗; per-attempt columns list the attempts in order. */
export function formatGrid(rows: readonly GridRow[]): string[] {
  const falls = CLIMBED.map((s) => FALLS.find((m) => m.id === `${s.id}-falls`)!);
  const heads = [
    'Seed',
    ...falls.map((f) => `${f.label} (${f.target})`),
    `${NUMBERED.name}’s own time ÷ ${prose(before(NUMBERED.id).id)}’s (${ratioWords})`,
    `The burst, supernal own times (under the ${TREND}× trend from ${prose(TREND_FROM)}’s)`,
    'Achievements held (credited)',
    `First ground, into each attempt (under ${FIRST_GROUND_MINUTES} minutes)`,
    'First deployment, into each attempt (within the first session)',
    'First deposit taken, into each attempt (within the first session)',
    `Honey ${FIRST_LEVEL_MINUTES} minutes in, of the cheapest level, each attempt (covers it)`,
    `Longest flat stretch, each attempt (at most ${MAX_GAP_HOURS}h)`,
    `Tendings that could afford at most ${AFFORD_AT_MOST} levels, each attempt (at least 3 in 4)`,
    'Flicker, each attempt (none)',
    'Farming, jelly a credited hour retaken → next, each rung (the next better)',
    'Queen powers bought',
    'Levels bought',
    'Fallback buys',
    'Fort moves after the first hour (at least one)',
    'Honey/s ever 0',
    'Changes of hands, busiest hour after the first (counted)',
    ...PLANET_HEADS,
  ];
  const out = [`| ${heads.join(' | ')} |`, `|${' --- |'.repeat(heads.length)}`];
  for (const { seed, report, imported } of rows) {
    const each = (cell: (a: Attempt, i: number) => string) => report.attempts.map(cell).join(' · ');
    const firstIn = (id: string, minutes: number) =>
      each((_a, i) => {
        const at = into(report, i, id);
        return at === undefined ? 'never' : `${clock(at)}${miss(at * 60 >= minutes)}`;
      });
    const cells = [
      String(seed),
      ...falls.map((_f, i) => {
        const shell = CLIMBED[i]!.id;
        const fell = fallOf(report, shell);
        return `${fell === undefined ? 'never' : clock(fell.hours)}${miss(fallMissed(report, shell))}`;
      }),
      ratioCell(report),
      burstCell(report),
      heldWords(report, h),
      firstIn('first-ground', FIRST_GROUND_MINUTES),
      firstIn('first-deployment', FIRST_SESSION_MINUTES),
      firstIn('first-deposit', FIRST_SESSION_MINUTES),
      each((a) => earlyWords(a.early)),
      each((a) => `${h(a.longest)}${miss(a.longest > MAX_GAP_HOURS)}`),
      each((a) => {
        const { few, of } = fewLevels(a);
        return `${few} of ${of}${miss(shop(a))}`;
      }),
      each((a) => `${flickerWords(a)}${miss(a.flicker.length > 0)}`),
      report.farming.length === 0 ? '—' : report.farming.map((r) => `${jellyRate(r.retake).toFixed(2)} → ${jellyRate(r.taken).toFixed(2)}${miss(!nextBetter(r))}`).join(' · '),
      powerWords(report),
      boughtWords(report),
      String(report.fallbacks),
      `${report.fortMoves.slice(1).reduce((n, m) => n + m, 0)}${miss(fortMissed(report))}`,
      report.honeyZero ? 'yes ✗' : 'no',
      String(busiestHourAfterFirst(report)),
      ...planetCells(report, imported),
    ];
    out.push(`| ${cells.join(' | ')} |`);
  }
  return out;
}
