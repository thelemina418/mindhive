/**
 * The return report (spec 03, The return report): the hive as it stood when
 * a focus session began or a breather was taken, and the report's lines,
 * comparing that start with the hive now. The UI only renders the lines.
 * Pure.
 */
import { fallLine } from './shell-words';
import { D, fmt, fmtSmall, sub, type Num } from './num';
import { depthOf, distance, heartOf } from './map';
import { shellOf } from './shells';
import { bees } from './training';
import { fallen, front, frontWord } from './front';
import { habitById } from './habit-lookups';
import { breatherRate } from './rates';
import { achievementReadout } from './achievements';
import { wholeMinutes as minutes } from './minutes';
import { paid } from './ladder';
import { planetLevel } from './levels';
import { PLANET_SYMBOL, type Planet } from './planets';
import { renownAt } from './hero-trees';
import type { HeroId } from './hero-state';
import { shellById } from './shells';
import { TRAINED, type Defeat, type GameState, type ReportStart, type ResearchId } from './state';

/** Which line of the report: each appears at most once, in this order, but `level`, once for ☉ and once for the session's planet, and `achievement`, once for each first held (spec 03, Made exact: the return report). */
export type ReportLineKind =
  | 'falls'
  | 'header'
  | 'arrived'
  | 'ground'
  | 'lostToHusks'
  | 'deposits'
  | 'honey'
  | 'pollen'
  | 'research'
  | 'bounty'
  | 'renown'
  | 'achievement'
  | 'reliquaries'
  | 'completion'
  | 'bees'
  | 'levels'
  | 'works'
  | 'wax'
  | 'surges'
  | 'heart'
  | 'stall'
  | 'level'
  | 'banked';

/** One line of the return report, as a readout: its name, its number or change, and its detail (null for none). */
export interface ReportLine {
  readonly kind: ReportLineKind;
  readonly name: string;
  readonly value: string | null;
  readonly detail: string | null;
  /** Whose renown it is, on that line alone. */
  readonly hero?: HeroId;
  /** What was researched, on that line alone: the UI has the names. */
  readonly research?: readonly ResearchId[];
}

/** The hive's held cells. */
const held = (state: GameState) => Object.values(state.map.cells).filter((c) => c.side === 'hive');

/** How many cells the hive holds: its ground. */
export const heldGround = (state: GameState): number => held(state).length;

/** Cells from the hive's nearest ground to the heart of the shell it attempts: 0 once it has fallen. */
export function toHeart(state: GameState): number {
  const shell = shellOf(state);
  const heart = heartOf(shell);
  let nearest = Infinity;
  for (const [key, cell] of Object.entries(state.map.cells)) if (cell.side === 'hive') nearest = Math.min(nearest, distance(shell, key, heart));
  return Number.isFinite(nearest) ? nearest : 0;
}

/** The hive now, as the return report will compare it: taken when a focus session begins or a breather is taken. */
export function reportStart(state: GameState): ReportStart {
  const ground = held(state);
  return {
    ground: ground.length,
    cellsTaken: state.hive.cellsTaken,
    cellsLost: state.hive.cellsLost,
    deposits: { '4': ground.filter((c) => c.yield === 4).length, '8': ground.filter((c) => c.yield === 8).length },
    honey: state.honey,
    bees: bees(state).total,
    toHeart: toHeart(state),
    played: state.hive.played,
    jelly: state.jelly,
    tally: state.hive.tally,
  };
}

const line = (kind: ReportLineKind, name: string, value: string | null = null, detail: string | null = null): ReportLine => ({ kind, name, value, detail });

/** Parts of a detail, the empty ones left out, or null with none. */
const parts = (...xs: (string | null)[]): string | null => xs.filter((x) => x !== null).join(' · ') || null;

/**
 * The return report's lines, in order, for the report in `state` (none
 * without one): `<Shell> falls` first when the shell fell during it, the header,
 * then each readout that changed (ground, deposits,
 * honey, the royal jelly its bounty paid (`Royal jelly · +18 · bounty`) and its
 * achievements its fall first held (`Achievement · Votum · wax ×1.05`), the
 * reliquaries taken and what they paid, its completion's royal jelly, bees,
 * cells to the shell's heart (`Samael · 9 cells to its heart`), where the
 * front stalled, and the planets whose level rose (`☉ Sun · level 3`), and the breather banked. When the other hive took over
 * during it (`FirstHalf`), the first's half comes first, under its shell's
 * fall if it fell then, and the other's under `Samael · took over 30 min ago`
 * (spec 09, The second hive). A report from an older save, with no
 * start kept, shows its header and the breather banked only.
 */
export function returnReport(state: GameState): ReportLine[] {
  const r = state.report;
  if (!r) return [];
  const focus = r.kind === 'session';
  // Simulated seconds as the report's own time: credited time for focus, real time for a breather.
  const inReportTime = (simulated: number): number => (focus ? simulated : simulated / breatherRate());
  const header = focus ? line('header', `${minutes(r.credited)} min of focus`, `${PLANET_SYMBOL[r.planet]} ${r.planet}`, habitById(state, r.habit)?.name ?? null) : line('header', 'Breather', `${minutes(r.seconds)} min`);
  const banked = focus && r.breather !== null ? [line('banked', 'Breather banked', `${minutes(r.breather)} min`)] : [];
  const from = r.from;
  if (!from) return [header, ...banked];
  const out: ReportLine[] = [];
  const { fellAt, played } = state.hive;
  const { name } = shellOf(state);
  const { defeats } = state.ladder;
  const now = reportStart(state);
  const half = r.half;
  if (half) {
    // The first hive's half: its shell's fall, the header, what changed on it, its bounty and the achievements it first held. One that fell before the session was taken whole in it, which `changeLines` says.
    const fell = (half.fellAt ?? half.to.played) - half.from.played;
    if (fell > 0) out.push(line('falls', fallLine(shellById(half.shell)), `${Math.ceil(inReportTime(fell) / 60)} min in`));
    out.push(header, ...changeLines(half.from, half.to));
    if (fell > 0) out.push(line('bounty', 'Royal jelly', `+${paid(defeats, half.defeat)}`, 'bounty'), ...renownLines(defeats, half.defeat), ...earnedLines(state, defeats.slice(0, half.defeat + 1)));
    out.push(...tendedLines(half.to, half.from, sub(half.to.tally.made, half.from.tally.made)));
    out.push(line('arrived', name, `took over ${minutes(inReportTime(played - from.played))} min ago`));
  }
  // The shell fell during it (or during its second half): its defeat is the last recorded, its bounty paid then.
  const fell = fellAt !== null && fellAt > from.played;
  const falls = fell ? [line('falls', fallLine(shellOf(state)), `${Math.ceil(inReportTime(fellAt - from.played) / 60)} min in`)] : [];
  out.push(...(half ? falls : [...falls, header]));
  out.push(...changeLines(from, now));
  if (fell && defeats.length > 0) out.push(line('bounty', 'Royal jelly', `+${paid(defeats, defeats.length - 1)}`, 'bounty'), ...renownLines(defeats, defeats.length - 1));
  if (fell) out.push(...earnedLines(state, defeats));
  out.push(...tendedLines(now, from, sub(now.tally.made, from.tally.made)));
  if (!fallen(state) && now.toHeart !== from.toHeart) out.push(line('heart', name, `${now.toHeart} ${now.toHeart === 1 ? 'cell' : 'cells'} to its heart`, `was ${from.toHeart}`));
  if (frontWord(state) === 'Stalled') {
    const still = Math.min(played - Math.max(state.hive.gained ?? 0, state.hive.lost ?? 0), played - from.played);
    const depth = Math.min(...front(state).map((key) => depthOf(shellOf(state), key)));
    const stalled = minutes(inReportTime(still));
    if (stalled > 0 && Number.isFinite(depth)) out.push(line('stall', 'Stalled', `${stalled} min`, `at depth ${depth}`));
  }
  if (focus) out.push(...levelLines(state, r.planet, r.credited));
  return [...out, ...banked];
}

/** What the Hero who led earned with the defeat at `index`: `Renown · +2 · Warrior`, nothing where it earned none. */
function renownLines(defeats: readonly Defeat[], index: number): ReportLine[] {
  const earned = renownAt(defeats, index);
  return earned === null ? [] : [{ ...line('renown', 'Renown', `+${earned.renown}`, earned.hero[0]!.toUpperCase() + earned.hero.slice(1)), hero: earned.hero }];
}

/**
 * What changed on one shell from `from` to `to`, each line left out at
 * nothing: the ground, the cells the shell's husks took back, the deposits, the
 * honey made, the reliquaries taken (`Reliquaries · 1 taken · +2 royal
 * jelly`) and its first completion's royal jelly.
 */
function changeLines(from: ReportStart, to: ReportStart): ReportLine[] {
  const out: ReportLine[] = [];
  const t = to.tally;
  const was = from.tally;
  const taken = to.cellsTaken - from.cellsTaken;
  const lost = to.cellsLost - from.cellsLost;
  if (taken || lost || to.ground !== from.ground) out.push(line('ground', 'Ground', `${from.ground} → ${to.ground}`, parts(taken ? `+${taken} taken` : null, lost ? `${lost} lost` : null)));
  const lostTo = Object.entries(t.lostTo)
    .map(([key, n]) => [key, n - (was.lostTo[key] ?? 0)] as const)
    .filter(([, n]) => n > 0)
    .sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1));
  const lostCount = lostTo.reduce((sum, [, n]) => sum + n, 0);
  if (lostCount > 0) out.push(line('lostToHusks', 'Lost to husks', `${lostCount}`, lostTo.map(([key, n]) => (n > 1 ? `${key} ×${n}` : key)).join(' · ')));
  // Deposits by yield, gained and lost: the line shows whenever either moved, its net left out at 0.
  const change = (y: '4' | '8') => to.deposits[y] - from.deposits[y];
  const gained = (['4', '8'] as const).flatMap((y) => Array<string>(Math.max(0, change(y))).fill(`×${y}`));
  const dropped = (['4', '8'] as const).flatMap((y) => Array<string>(Math.max(0, -change(y))).fill(`×${y}`));
  const deposits = change('4') + change('8');
  if (gained.length || dropped.length) out.push(line('deposits', 'Deposits', deposits ? signed(deposits) : null, parts(gained.join(' ') || null, dropped.length ? `${dropped.join(' ')} lost` : null)));
  const made = sub(t.made, was.made);
  if (fmt(made) !== '0') out.push(line('honey', 'Honey', `+${fmt(made)}`, 'made'));
  const relics = t.reliquaries - was.reliquaries;
  const relicJelly = t.reliquaryJelly - was.reliquaryJelly;
  const relicHoney = sub(t.reliquaryHoney, was.reliquaryHoney);
  if (relics > 0) out.push(line('reliquaries', 'Reliquaries', `${relics} taken`, parts(relicJelly > 0 ? `+${relicJelly} royal jelly` : null, fmt(relicHoney) !== '0' ? `+${fmt(relicHoney)} honey` : null)));
  const completion = t.completionJelly - was.completionJelly;
  if (completion > 0) out.push(line('completion', 'Royal jelly', `+${completion}`, 'completion'));
  return out;
}

/**
 * What the tended hive did by itself, from `from` to `now` (spec 03, Made
 * exact: the return report), each line left out at nothing: the bees hatched
 * and the workers trained into each caste, the pollen brought and won, what was researched with it, the cell levels raised, the
 * Works built, the wax laid (with the honey it took
 * and its share of the `made`), and the shell's surges, with their husks and those
 * that died on the wax.
 */
function tendedLines(now: ReportStart, from: ReportStart, made: Num): ReportLine[] {
  const t = now.tally;
  const was = from.tally;
  const out: ReportLine[] = [];
  const hatched = t.hatched - was.hatched;
  const trained = TRAINED.map((c) => [c, t.trained[c] - was.trained[c]] as const).filter(([, n]) => n > 0);
  if (hatched > 0 || trained.length > 0) out.push(line('bees', 'Bees', `+${hatched}`, parts(`${now.bees}`, trained.length > 0 ? `trained ${trained.map(([c, n]) => (n === 1 ? `1 ${c.slice(0, -1)}` : `${n} ${c}`)).join(', ')}` : null)));
  const pollen = sub(t.pollen, was.pollen);
  if (pollen.gt(0)) out.push(line('pollen', 'Pollen', `+${fmtSmall(pollen)}`));
  const researched = t.researched.slice(was.researched.length);
  if (researched.length > 0) out.push({ ...line('research', 'Researched', `${researched.length}`), research: researched });
  const levels = t.levels - was.levels;
  if (levels > 0) out.push(line('levels', 'Cells', `+${levels}`, `${levels === 1 ? 'level' : 'levels'} raised`));
  const works = t.works - was.works;
  if (works > 0) out.push(line('works', 'Works', `+${works}`, 'built'));
  const wax = Math.floor(t.waxLaid - was.waxLaid + 1e-6);
  const waxHoney = sub(t.waxHoney, was.waxHoney);
  const share = made.gt(0) ? `${Math.round(waxHoney.div(made).toNumber() * 100)}% of the honey made` : null;
  const paidHoney = fmt(waxHoney) !== '0';
  if (wax > 0 || paidHoney) out.push(line('wax', 'Wax laid', fmt(D(wax)), paidHoney ? parts(`${fmt(waxHoney)} honey`, share) : null));
  const came = t.husksCame - was.husksCame;
  const surges = t.surges - was.surges;
  if (came > 0 || surges > 0) out.push(line('surges', 'Surges', `${surges}`, `${count(came, 'husk')} struck, ${t.husksDied - was.husksDied} died on the wax`));
  return out;
}

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/**
 * The planets whose level a session's `credited` seconds raised, ☉ first,
 * then `planet` (the one it was given to), each `☉ Sun · level 3`. Read from planet time
 * now less the session's: nothing is kept for it.
 */
function levelLines(state: GameState, planet: Planet, credited: number): ReportLine[] {
  return [...new Set<Planet>(['Sun', planet])].flatMap((p) => {
    const now = state.planetTime[p] ?? 0;
    const level = planetLevel(now, p);
    const was = planetLevel(Math.max(0, now - credited), p);
    if (level === was) return [];
    return [line('level', `${PLANET_SYMBOL[p]} ${p}`, `level ${level}`)];
  });
}

/**
 * The achievements the last of `defeats` first held (spec 08), each
 * `Achievement · Votum · wax ×1.05`: those held with it and not without it.
 */
function earnedLines(state: GameState, defeats: readonly Defeat[]): ReportLine[] {
  const held = (ds: readonly Defeat[]) => achievementReadout({ ...state, ladder: { ...state.ladder, defeats: ds } });
  const before = new Set(held(defeats.slice(0, -1)).map((a) => a.id));
  return held(defeats)
    .filter((a) => !before.has(a.id))
    .map((a) => line('achievement', 'Achievement', a.name, a.effect));
}

/** A whole change with its sign: `+9`, `-2`. */
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);
