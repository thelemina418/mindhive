/**
 * The return report (spec 03, The return report): the hive as it stood when
 * a focus session began or a breather was taken, and the report's lines,
 * comparing that start with the hive now. The UI only renders the lines.
 * Pure.
 */
import { D, fmt, sub, type Num } from './num';
import { depthOf, distance, heartOf } from './map';
import { shellOf } from './shells';
import { bees } from './hive';
import { fallen, front, frontWord } from './front';
import { habitById } from './habit-lookups';
import { breatherRate } from './blessings';
import { achievementReadout } from './achievements';
import { wholeMinutes as minutes } from './minutes';
import { total } from './buildings';
import { paid } from './ladder';
import { planetLevel } from './levels';
import { grantName, grantsBetween } from './options';
import { PLANET_SYMBOL, type Planet } from './planets';
import { shellById } from './shells';
import { BUILDING_KINDS, type BuildingKind, type ByKind, type Defeat, type GameState, type ReportStart } from './state';

/** Which line of the report: each appears at most once, in this order, but `level`, once for ☉ and once for the session's planet, and `achievement`, once for each first held (spec 03, Made exact: the return report). */
export type ReportLineKind =
  | 'falls'
  | 'header'
  | 'arrived'
  | 'ground'
  | 'lostToHusks'
  | 'deposits'
  | 'honey'
  | 'bounty'
  | 'achievement'
  | 'reliquaries'
  | 'completion'
  | 'bees'
  | 'levels'
  | 'builtUp'
  | 'waited'
  | 'deployed'
  | 'buildingsLost'
  | 'wax'
  | 'scaffolds'
  | 'husks'
  | 'wallsEmptied'
  | 'champions'
  | 'harried'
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
    deployed: state.hive.deployed,
    buildingsLost: state.hive.buildingsLost,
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
 * then each readout that changed (ground, deposits, buildings deployed and lost,
 * honey, the royal jelly its bounty paid (`Royal jelly · +18 · bounty`) and its
 * achievements its fall first held (`Achievement · Votum · wax ×1.05`), the
 * reliquaries taken and what they paid, her completion's royal jelly, bees,
 * cells to the shell's heart (`Samael · 9 cells to her heart`), where the
 * front stalled, and the planets whose level rose (`☉ Sun · level 3 ·
 * propolis +1`), and the breather banked. When the hive swarmed by itself
 * during it (`FirstHalf`), the fallen shell's half comes first, under her
 * fall, then the new shell's under `Samael · arrived 30 min ago` (spec 06,
 * Between shells: The return report). A report from an older save, with no
 * start kept, shows its header and the breather banked only.
 */
export function returnReport(state: GameState): ReportLine[] {
  const r = state.report;
  if (!r) return [];
  const focus = r.kind === 'session';
  // Simulated seconds as the report's own time: credited time for focus, real time for a breather.
  const inReportTime = (simulated: number): number => (focus ? simulated : simulated / breatherRate(state));
  const header = focus ? line('header', `${minutes(r.credited)} min of focus`, habitById(state, r.habit)?.name ?? null) : line('header', 'Breather', `${minutes(r.seconds)} min`);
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
    // The fallen shell's half: her fall, the header, what changed on her, her bounty and the achievements it first held.
    const fell = half.to.played - half.from.played;
    out.push(line('falls', `${shellById(half.shell).name} falls`, `${Math.ceil(inReportTime(fell) / 60)} min in`), header);
    out.push(...changeLines(half.from, half.to));
    out.push(line('bounty', 'Royal jelly', `+${paid(defeats, half.defeat)}`, 'bounty'), ...earnedLines(state, defeats.slice(0, half.defeat + 1)));
    out.push(...tendedLines(half.to, half.from, sub(half.to.tally.made, half.from.tally.made), inReportTime));
    out.push(line('arrived', name, `arrived ${minutes(inReportTime(played - from.played))} min ago`));
  }
  // The shell fell during it (or, after a swarm, during its second half): its defeat is the last recorded, its bounty paid then.
  const fell = fellAt !== null && fellAt > from.played;
  const falls = fell ? [line('falls', `${name} falls`, `${Math.ceil(inReportTime(fellAt - from.played) / 60)} min in`)] : [];
  out.push(...(half ? falls : [...falls, header]));
  out.push(...changeLines(from, now));
  if (fell && defeats.length > 0) out.push(line('bounty', 'Royal jelly', `+${paid(defeats, defeats.length - 1)}`, 'bounty'));
  if (fell) out.push(...earnedLines(state, defeats));
  out.push(...tendedLines(now, from, sub(now.tally.made, from.tally.made), inReportTime));
  if (!fallen(state) && now.toHeart !== from.toHeart) out.push(line('heart', name, `${now.toHeart} ${now.toHeart === 1 ? 'cell' : 'cells'} to her heart`, `was ${from.toHeart}`));
  if (frontWord(state) === 'Stalled') {
    const still = Math.min(played - Math.max(state.hive.gained ?? 0, state.hive.lost ?? 0), played - from.played);
    const depth = Math.min(...front(state).map((key) => depthOf(shellOf(state), key)));
    const stalled = minutes(inReportTime(still));
    if (stalled > 0 && Number.isFinite(depth)) out.push(line('stall', 'Stalled', `${stalled} min`, `at depth ${depth}`));
  }
  if (focus) out.push(...levelLines(state, r.planet, r.credited));
  return [...out, ...banked];
}

/**
 * What changed on one shell from `from` to `to`, each line left out at
 * nothing: the ground, the cells her husks took back, the deposits, the
 * honey made, the reliquaries taken (`Reliquaries · 1 taken · +2 royal
 * jelly`) and her first completion's royal jelly.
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
  if (lostCount > 0) out.push(line('lostToHusks', 'Lost to her husks', `${lostCount}`, lostTo.map(([key, n]) => (n > 1 ? `${key} ×${n}` : key)).join(' · ')));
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
 * and the castes they joined, the cell levels and building levels built up
 * (with the honey they took), the minutes building up waited for honey, the
 * buildings deployed and lost, the wax laid, the scaffolds raised (with their
 * honey and its share of the `made`), her husks, the walls they emptied, the
 * champions trained, and the minutes soldiers harried. Minutes are in the
 * report's own time (`inReportTime`).
 */
function tendedLines(now: ReportStart, from: ReportStart, made: Num, inReportTime: (simulated: number) => number): ReportLine[] {
  const t = now.tally;
  const was = from.tally;
  const out: ReportLine[] = [];
  const hatched = t.hatched - was.hatched;
  const nurses = t.nursesHatched - was.nursesHatched;
  const builders = t.buildersHatched - was.buildersHatched;
  const rest = hatched - nurses - builders;
  if (hatched > 0) out.push(line('bees', 'Bees', `+${hatched}`, parts(`${now.bees}`, nurses ? count(nurses, 'nurse') : null, builders ? count(builders, 'builder') : null, rest ? `${rest} workers and soldiers` : null)));
  const levels = t.levels - was.levels;
  if (levels > 0) out.push(line('levels', 'Levels', `+${levels}`, 'cells built up'));
  const builtUp = since(t.builtUp, was.builtUp);
  const builtUpHoney = sub(t.builtUpHoney, was.builtUpHoney);
  if (total(builtUp) > 0 || fmt(builtUpHoney) !== '0') out.push(line('builtUp', 'Built up', `+${total(builtUp)}`, parts(levelsByKind(builtUp), `${fmt(builtUpHoney)} honey`)));
  const waited = minutes(inReportTime(t.waited - was.waited));
  if (waited > 0) out.push(line('waited', 'Waited for honey', `${waited} min`, 'building up'));
  const deployed = since(now.deployed, from.deployed);
  if (total(deployed) > 0) out.push(line('deployed', 'Deployed', `${total(deployed)}`, kinds(deployed)));
  const razed = since(now.buildingsLost, from.buildingsLost);
  if (total(razed) > 0) out.push(line('buildingsLost', 'Buildings lost', `${total(razed)}`, kinds(razed)));
  const wax = Math.floor(t.waxLaid - was.waxLaid + 1e-6);
  if (wax > 0) out.push(line('wax', 'Wax laid', fmt(D(wax))));
  const scaffolds = t.scaffolds - was.scaffolds;
  const scaffoldHoney = sub(t.scaffoldHoney, was.scaffoldHoney);
  const share = made.gt(0) ? `${Math.round(scaffoldHoney.div(made).toNumber() * 100)}% of the honey made` : null;
  if (scaffolds > 0) out.push(line('scaffolds', 'Scaffolds', `${scaffolds} raised`, parts(`${fmt(scaffoldHoney)} honey`, share)));
  const came = t.husksCame - was.husksCame;
  if (came > 0) out.push(line('husks', 'Her husks', `${came} came`, `${t.husksDied - was.husksDied} died on the wax`));
  const emptied = t.wallsEmptied - was.wallsEmptied;
  if (emptied > 0) out.push(line('wallsEmptied', 'Walls emptied', `${emptied}`, 'by her husks'));
  const trained = t.trained - was.trained;
  if (trained > 0) out.push(line('champions', 'Champions', `+${trained}`, parts(`${t.trainedByHive - was.trainedByHive} by the hive`, `${fmt(sub(t.trainingHoney, was.trainingHoney))} honey`)));
  const harried = minutes(inReportTime(t.harried - was.harried));
  if (harried > 0) out.push(line('harried', 'Harried', `${harried} min`, 'soldiers the front had no room for'));
  return out;
}

/** The building levels finished by kind, in the panel's order: `nursery +1 · armoury +2`. */
export const levelsByKind = (counts: ByKind): string | null =>
  BUILDING_KINDS.filter((k) => counts[k] > 0)
    .map((k) => `${k} +${counts[k]}`)
    .join(' · ') || null;

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/**
 * The planets whose level a session's `credited` seconds raised, ☉ first,
 * then `planet` (its habit's), each `☉ Sun · level 3 · propolis +1`, the
 * grant left out of a level that grants none (spec 07). Read from planet time
 * now less the session's: nothing is kept for it.
 */
function levelLines(state: GameState, planet: Planet, credited: number): ReportLine[] {
  return [...new Set<Planet>(['Sun', planet])].flatMap((p) => {
    const now = state.planetTime[p] ?? 0;
    const level = planetLevel(now, p);
    const was = planetLevel(Math.max(0, now - credited), p);
    if (level === was) return [];
    const grants = grantsBetween(p, was, level).map(grantName);
    return [line('level', `${PLANET_SYMBOL[p]} ${p}`, `level ${level}`, parts(...grants))];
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

/** Each kind's count now less its count at the start. */
export const since = (now: ByKind, from: ByKind): ByKind => Object.fromEntries(BUILDING_KINDS.map((k) => [k, now[k] - from[k]])) as Record<keyof ByKind, number>;

/** Each kind's plural. */
const PLURAL: Readonly<Record<BuildingKind, string>> = { nursery: 'nurseries', lodge: 'lodges', armoury: 'armouries', chandlery: 'chandleries', nectary: 'nectaries' };

/** The kinds counted, in the plan panel's order, a count before a kind counted more than once: `nursery · 2 armouries`. */
export const kinds = (counts: ByKind): string =>
  BUILDING_KINDS.filter((k) => counts[k] > 0)
    .map((k) => (counts[k] === 1 ? k : `${counts[k]} ${PLURAL[k]}`))
    .join(' · ');

/** A whole change with its sign: `+9`, `-2`. */
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);
