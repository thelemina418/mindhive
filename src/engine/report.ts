/**
 * The return report (spec 03, The return report): the hive as it stood when
 * a focus session began or a breather was taken, and the report's lines,
 * comparing that start with the hive now. The UI only renders the lines.
 * Pure.
 */
import { fmt, lt, sub, type Num } from './num';
import { depthOf, distance, heartOf } from './map';
import { shellOf } from './shells';
import { bees } from './hive';
import { fallen, front, frontWord } from './front';
import { habitById } from './habit-lookups';
import { breatherRate } from './blessings';
import { achievementReadout } from './achievements';
import { wholeMinutes as minutes } from './minutes';
import { total } from './buildings';
import { paid, tributeSince } from './ladder';
import { planetLevel } from './levels';
import { grantName, grantsBetween } from './options';
import { PLANET_SYMBOL, type Planet } from './planets';
import { BUILDING_KINDS, type ByKind, type GameState, type ReportStart } from './state';

/** Which line of the report: each appears at most once, in this order, but `level`, once for ☉ and once for the session's planet, and `achievement`, once for each first held. */
export type ReportLineKind = 'falls' | 'header' | 'ground' | 'deposits' | 'deployed' | 'buildingsLost' | 'honey' | 'bounty' | 'tribute' | 'achievement' | 'bees' | 'heart' | 'stall' | 'level' | 'banked';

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
 * achievements its fall first held (`Achievement · Votum · holding ×1.05`), the
 * tribute paid (`Royal jelly · +0.2 · tribute`), bees, cells to the shell's
 * heart (`Samael · 9 cells to her heart`), where the front stalled, and the
 * planets whose level rose (`☉ Sun · level 3 · allowance +1`), and the
 * breather banked. A
 * report from an older save, with no start kept, shows its header and the
 * breather banked only.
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
  const { fellAt, played, cellsTaken, cellsLost } = state.hive;
  const { name } = shellOf(state);
  // The shell fell during it: its defeat is the last recorded, its bounty paid then.
  const fell = fellAt !== null && fellAt > from.played;
  const { defeats } = state.ladder;
  if (fell) out.push(line('falls', `${name} falls`, `${Math.ceil(inReportTime(fellAt - from.played) / 60)} min in`));
  out.push(header);
  const now = reportStart(state);
  const taken = cellsTaken - from.cellsTaken;
  const lost = cellsLost - from.cellsLost;
  if (taken || lost || now.ground !== from.ground) out.push(line('ground', 'Ground', `${from.ground} → ${now.ground}`, parts(taken ? `+${taken} taken` : null, lost ? `${lost} lost` : null)));
  // Deposits by yield, gained and lost: the line shows whenever either moved, its net left out at 0.
  const change = (y: '4' | '8') => now.deposits[y] - from.deposits[y];
  const gained = (['4', '8'] as const).flatMap((y) => Array<string>(Math.max(0, change(y))).fill(`×${y}`));
  const dropped = (['4', '8'] as const).flatMap((y) => Array<string>(Math.max(0, -change(y))).fill(`×${y}`));
  const deposits = change('4') + change('8');
  if (gained.length || dropped.length) out.push(line('deposits', 'Deposits', deposits ? signed(deposits) : null, parts(gained.join(' ') || null, dropped.length ? `${dropped.join(' ')} lost` : null)));
  const deployed = since(state.hive.deployed, from.deployed);
  if (total(deployed) > 0) out.push(line('deployed', 'Deployed', `${total(deployed)}`, kinds(deployed)));
  const razed = since(state.hive.buildingsLost, from.buildingsLost);
  if (total(razed) > 0) out.push(line('buildingsLost', 'Buildings lost', `${total(razed)}`, kinds(razed)));
  // Honey spent on buildings can leave the session's net below its start.
  const net = sub(now.honey, from.honey);
  const honey = lt(net, 0) ? `-${fmt(sub(0, net))}` : `+${fmt(net)}`;
  if (fmt(net) !== '0') out.push(line('honey', 'Honey', honey));
  if (fell && defeats.length > 0) out.push(line('bounty', 'Royal jelly', `+${paid(defeats, defeats.length - 1)}`, 'bounty'));
  if (fell) out.push(...earnedLines(state));
  const tribute = jellyFraction(tributeSince(state, from));
  if (tribute !== '0') out.push(line('tribute', 'Royal jelly', `+${tribute}`, 'tribute'));
  if (now.bees !== from.bees) out.push(line('bees', 'Bees', signed(now.bees - from.bees), `${now.bees}`));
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
 * The planets whose level a session's `credited` seconds raised, ☉ first,
 * then `planet` (its habit's), each `☉ Sun · level 3 · allowance +1`, the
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
 * The achievements the last defeat first held (spec 08), each
 * `Achievement · Votum · holding ×1.05`: those held now and not without it.
 * A report holds at most one defeat, its fall's.
 */
function earnedLines(state: GameState): ReportLine[] {
  const before = new Set(achievementReadout({ ...state, ladder: { ...state.ladder, defeats: state.ladder.defeats.slice(0, -1) } }).map((a) => a.id));
  return achievementReadout(state)
    .filter((a) => !before.has(a.id))
    .map((a) => line('achievement', 'Achievement', a.name, a.effect));
}

/** Each kind's count now less its count at the start. */
const since = (now: ByKind, from: ByKind): ByKind => Object.fromEntries(BUILDING_KINDS.map((k) => [k, now[k] - from[k]])) as Record<keyof ByKind, number>;

/** The kinds counted, in the plan panel's order, a count before a kind counted more than once: `2 combs · nursery`. */
export const kinds = (counts: ByKind): string =>
  BUILDING_KINDS.filter((k) => counts[k] > 0)
    .map((k) => (counts[k] === 1 ? k : `${counts[k]} ${k}s`))
    .join(' · ');

/**
 * Royal jelly to the hundredth, truncated, trailing zeros trimmed (`0.03`,
 * `0.2`, `1.25`), so a session's small tribute shows; from 10, as `fmt` writes it.
 */
const jellyFraction = (n: Num): string => (n.lt(10) ? String(Math.max(0, Math.floor(n.toNumber() * 100 + 1e-6)) / 100) : fmt(n));

/** A whole change with its sign: `+9`, `-2`. */
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);
