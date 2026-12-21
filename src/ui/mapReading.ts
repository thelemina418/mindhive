/**
 * What the map reads, cell by cell (`DESIGN.md`, the map):
 * everything a frame draws, worked out once, for the drawing (`ShellMap`,
 * `CellMarks`, `FrontMarks`) and for each cell's accessible name
 * (`spoken`), so the two say the same. Pure.
 */
import {
  alarm,
  bees,
  buildingLevel,
  combOf,
  reliquaryAt,
  championPostNow,
  distance,
  demonAt,
  demonReadings,
  fallsIn,
  frontWalls,
  fullShellHold,
  HEART,
  heartOf,
  hiveFront,
  levelIn,
  neighbours,
  beelineInEffect,
  shellOf,
  stepShare,
  TOP_LEVEL,
  strikePlanOf,
  TUNING,
  huskPace,
  PLANETS,
  PLANET_SYMBOL,
  type Talisman,
  alarmTop,
  warmth,
  warmthAt,
  type BuildingKind,
  type DemonKind,
  type GameState,
  type Side,
  type StrikePlan,
} from '../engine/engine';
import { edgeTo } from './flourish';
import { fallTimer, timer } from './format';
import type { Struck, WaxWalls } from './frontArt';
import { cellLine } from './inspect';
import type { Alarm } from './mapArt';
import { counts, type Caste } from './marks';

/** One cell as the map draws it. What a side never carries is null, false or 0. */
export interface CellReading {
  readonly key: string;
  readonly side: Side;
  /** A held cell's level, 0 to 3; null on hers and on the Heart. */
  readonly level: number | null;
  /** The share of a held cell's next level built (0–1), while it is being built: work done toward it, or builders on it; null otherwise, on hers and on the Heart. */
  readonly next: number | null;
  /** A held cell's warmth, 0 to 1; null on hers. */
  readonly warmth: number | null;
  /** Whether the warmth is written: on the hive's cells of the front but the Heart. */
  readonly warmthShown: boolean;
  /** The hive's walls on a cell of the front, on a shell that sends husks. */
  readonly walls: (WaxWalls & { readonly wax: number; readonly stands: boolean }) | null;
  /** The edge (0–5: E SE SW W NW NE) her bite is cut into, on a cell that would not stand the next husk. */
  readonly bite: number | null;
  readonly demon: DemonKind | null;
  /** Whether the demon here is a reaching one asleep (spec 02, The shells' demons): drawn faint. */
  readonly demonAsleep: boolean;
  readonly building: { readonly kind: BuildingKind; readonly level: number } | null;
  readonly site: BuildingKind | null;
  /** A deposit's comb level, from 1, kept on either side's ground (spec 04, Combs and propolis); null at level 0. */
  readonly comb: number | null;
  /** A reliquary not yet taken this attempt (spec 06, Between shells): what taking it pays, royal jelly on its first take ever, else honey; null elsewhere. */
  readonly reliquary: 'jelly' | 'honey' | null;
  /** Each talisman on it, its planet and points, in Tree order, the 1-point ones first (spec 07, Talismans); none on hers. */
  readonly talismans: readonly Pick<Talisman, 'planet' | 'points'>[];
  /** The beeline's pennant: its last cell (spec 04, The beeline). */
  readonly pennant: boolean;
  /** Whether the pennant here is quiet: the aim is not the beeline, so it steers nothing (ADR 0025). */
  readonly pennantQuiet: boolean;
  /** Its place on the beeline, from 1, or null off it. */
  readonly onBeeline: number | null;
  /** A cell of hers struck, or short of its hold: its traces. */
  readonly struck: Struck | null;
  /** The strike on it in hold a second: 0 on a cell not struck. */
  readonly strike: number;
  /** The seconds until it falls, only while it is falling. */
  readonly falls: number | null;
  /** Her husks flying at it. */
  readonly husks: number;
  /** The soldiers harrying it, and the champions standing on it. */
  readonly harriers: number;
  readonly champions: number;
}

/** An edge of the front: the held cell the soldiers stand on, her cell they strike, how many do and how many may. */
export interface EdgeReading {
  readonly from: string;
  readonly to: string;
  readonly soldiers: number;
  readonly may: number;
}

/** A husk in flight: the cell it flies at, the steps it has left, and how far along it is drawn (0–1). */
export interface HuskReading {
  /** The husk while it flies: its cell and the step it lands at. */
  readonly id: string;
  readonly target: string;
  readonly left: number;
  readonly along: number;
  /** The demon's cell it flew from (a Halphas's or a Vepar's); absent for one from her heart. */
  readonly from?: string;
}

export interface MapReading {
  readonly cells: ReadonlyMap<string, CellReading>;
  /** Every edge of the front; the map writes the count only on those struck across and not full (`counted`). */
  readonly edges: readonly EdgeReading[];
  readonly husks: readonly HuskReading[];
  /** Her alarm and the seconds to her next husk; null on a shell that sends none. */
  readonly alarm: (Alarm & { readonly due: number }) | null;
  readonly plan: StrikePlan | null;
  /** Each post's whole bees by caste, as the bee marks count them. */
  readonly posts: ReadonlyMap<string, Readonly<Record<Caste, number>>>;
  /** The beeline in effect (spec 04, The beeline), or null. */
  readonly beeline: BeelineReading | null;
}

/** The beeline as the map draws it: one line from a held cell beside its first cell (none once she holds every cell beside it) through its cells, each taken or not, and whether it is quiet (the aim is not the beeline). */
export interface BeelineReading {
  readonly from: string | null;
  readonly cells: readonly string[];
  readonly taken: readonly boolean[];
  readonly quiet: boolean;
}

/** Whether an edge's count is written: soldiers strike across it, and fewer than may. */
export const counted = (e: EdgeReading): boolean => e.soldiers > 0 && e.soldiers < e.may;

/** A hold counts as full within this share: recovery tops it up by sums. */
const WHOLE = 0.999;

/**
 * How far along its flight a husk is drawn: from her heart as it leaves to
 * its cell as it lands, in one even motion across the steps it flies, with
 * `share` of the step under way (#400). It leaves with `whole` steps to
 * fly, one of which passes in the step it is sent, and lands in the step
 * its last runs out, so it is drawn over the `whole - 1` steps it is seen.
 */
export function huskAlong(left: number, whole: number, share: number): number {
  return whole <= 1 ? 1 : Math.max(0, Math.min(1, 1 - (left - share) / (whole - 1)));
}

/**
 * The map's reading of `state`. A husk is drawn between its steps by how far into the next
 * the hive is (`stepShare`), unless `still` (reduced motion): then where it
 * stands at its step.
 */
export function readMap(state: GameState, still = false): MapReading {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const herHeart = heartOf(shell);
  const plan = strikePlanOf(state);
  const heat = warmth(state);
  const front = new Set(hiveFront(state));
  const walls = new Map(frontWalls(state).map((w) => [w.key, w]));
  const struck = new Map(plan.front.map((c) => [c.key, c]));
  const line = beelineInEffect(state)?.cells ?? null;
  const end = line?.at(-1) ?? null;
  const flying = shell.husks === null ? [] : state.husks.flying;
  const pace = huskPace(state);
  const champions = bees(state).champions;
  const asleep = new Set(demonReadings(state).filter((d) => !d.awake).map((d) => d.key));
  const championPost = champions > 0 ? (championPostNow(state) ?? HEART) : null;
  const posted: ReadonlyMap<string, Readonly<Record<Caste, number>>> = counts(state);
  const relicOf = (key: string): CellReading['reliquary'] => {
    const at = reliquaryAt(state, key);
    return at === null || at.now ? null : at.ever ? 'honey' : 'jelly';
  };
  const out = new Map<string, CellReading>();
  for (const [key, cell] of Object.entries(cells)) {
    const held = cell.side === 'hive';
    const w = walls.get(key);
    const c = struck.get(key);
    const hold = held ? 1 : cell.hold.toNumber() / fullShellHold(shell, key).toNumber();
    const strike = c?.strike ?? 0;
    // The whole of the strike's trace is the most its edges can carry, so the tick stands where her recovery is against it.
    const most = Math.max(c?.full ?? 0, strike, 1e-9);
    const steps = c && strike > c.recovery ? fallsIn(cell.hold.toNumber(), strike, c.recovery) : null;
    const facing = neighbours(shell, key).find((n) => cells[n]?.side === 'shell');
    const level = held && key !== HEART ? levelIn(state.levels, key) : null;
    const work = state.levels[key]?.work ?? 0;
    out.set(key, {
      key,
      side: cell.side,
      level,
      next: level !== null && level < TOP_LEVEL && (work > 0 || ((posted.get(key)?.builder ?? 0) > 0 && state.buildings[key] === undefined)) ? Math.min(1, work / TUNING.levels.work[level]!) : null,
      warmth: held ? warmthAt(heat, key) : null,
      warmthShown: held && key !== HEART && front.has(key),
      walls: w ? { full: w.full, filling: w.scaffolds > w.full ? (w.wax - w.full * TUNING.wax.wall) / TUNING.wax.wall : null, holds: w.holds, wax: w.wax, stands: w.stands } : null,
      bite: w && !w.stands && facing !== undefined ? edgeTo(key, facing) : null,
      demon: demonAt(shell, cells, key),
      demonAsleep: asleep.has(key),
      building: state.buildings[key] ? { kind: state.buildings[key], level: buildingLevel(state.buildingLevels, key) } : null,
      site: state.sites[key] ?? null,
      comb: combOf(state, key) > 0 ? combOf(state, key) : null,
      reliquary: relicOf(key),
      talismans: PLANETS.flatMap((p) => state.talismans.filter((t) => t.cell === key && t.planet === p).sort((a, b) => a.points - b.points).map(({ planet, points }) => ({ planet, points }))),
      pennant: end === key,
      pennantQuiet: end === key && state.orders.aim !== 'beeline',
      onBeeline: line === null || !line.includes(key) ? null : line.indexOf(key) + 1,
      struck: !held && (strike > 0 || hold < WHOLE) ? { strike: strike / most, recovery: (c?.recovery ?? 0) / most, hold } : null,
      strike,
      falls: steps,
      husks: flying.filter((h) => h.target === key).length,
      harriers: plan.lead === key ? plan.harriers : 0,
      champions: championPost === key ? champions : 0,
    });
  }
  const sends = shell.husks !== null;
  const share = still ? 0 : stepShare(state);
  return {
    cells: out,
    edges: plan.front.flatMap((c) => c.edges.map((e) => ({ from: e.from, to: c.key, soldiers: e.soldiers, may: e.may }))),
    husks: flying.map((h) => {
      const whole = Math.max(1, Math.round(shell.husks!.fly * distance(shell, h.from ?? herHeart, h.target)));
      const id = `${h.from ?? ''}${h.target}@${Math.round(state.hive.played + h.left / pace)}`;
      return { id, target: h.target, left: h.left, along: huskAlong(h.left, whole, share), ...(h.from === undefined ? {} : { from: h.from }) };
    }),
    // The steps her alarm can reach: a step for each cell (× ☿'s blessing) nearer her heart, past Vigil's start (spec 06, Vows in levels).
    alarm: sends && cells[herHeart]?.side === 'shell' ? { steps: alarm(state), of: alarmTop(state), due: Math.max(0, state.husks.next) / huskPace(state) } : null,
    plan,
    posts: posted,
    beeline:
      line === null
        ? null
        : {
            from: [...neighbours(shell, line[0]!)].sort().find((k) => cells[k]?.side === 'hive') ?? null,
            cells: line,
            taken: line.map((k) => cells[k]?.side === 'hive'),
            quiet: state.orders.aim !== 'beeline',
          },
  };
}

const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/**
 * A cell's accessible name: its Inspector heading (`cellLine`), then every
 * mark the map draws on it in words, in the order of `name · number ·
 * effect`: `Ground · the hive’s · depth 1 · level 2 · next level 40% built ·
 * warmth 0.85 · 2 of 3 walls, a scaffold filling · 4 soldiers striking
 * across 1 edge`.
 */
export function spoken(state: GameState, map: MapReading, key: string): string {
  const c = map.cells.get(key);
  if (!c) return cellLine(state, key);
  const out = [cellLine(state, key)];
  if (c.level !== null) out.push(`level ${c.level}`);
  if (c.next !== null) out.push(`next level ${Math.round(c.next * 100)}% built`);
  if (c.warmth !== null && c.level !== null) out.push(`warmth ${c.warmth.toFixed(2)}`);
  if (c.walls) {
    out.push(`${c.walls.full} of ${plural(c.walls.holds, 'wall')}${c.walls.filling === null ? '' : ', a scaffold filling'}`);
    if (!c.walls.stands) out.push('falls to the next husk');
  }
  if (c.husks > 0) out.push(c.husks === 1 ? 'a husk flying at it' : `${c.husks} husks flying at it`);
  if (c.demon) out.push(`demon, ${c.demon}${c.demonAsleep ? ', asleep' : ''}`);
  if (c.building) out.push(`${c.building.kind}, level ${c.building.level}`);
  if (c.site) out.push(`site, ${c.site}`);
  if (c.comb !== null) out.push(`comb, level ${c.comb}`);
  if (c.reliquary !== null) out.push(c.reliquary === 'jelly' ? 'reliquary, royal jelly' : 'reliquary, honey');
  if (c.talismans.length > 0) out.push(`${plural(c.talismans.length, 'talisman')}, ${c.talismans.map((t) => `${PLANET_SYMBOL[t.planet]}${t.points === 1 ? '' : ` of ${t.points} points`}`).join(' ')}`);
  if (c.onBeeline !== null) out.push(`beeline, cell ${c.onBeeline}${c.pennant ? ', its end' : ''}${c.pennantQuiet ? ', not aimed at' : ''}`);
  if (c.struck) {
    if (c.struck.hold < WHOLE) out.push(`hold ${Math.round(c.struck.hold * 100)}%`);
    if (c.strike > 0) out.push(c.falls === null ? 'struck, holding' : `struck, falls in ${fallTimer(c.falls)}`);
  }
  const edges = map.edges.filter((e) => e.to === key && e.soldiers > 0);
  if (edges.length > 0) out.push(`soldiers striking ${edges.map((e) => `${e.soldiers} of ${e.may}`).join(', ')}`);
  if (c.harriers > 0) out.push(`harried by ${plural(c.harriers, 'soldier')}`);
  const post = map.posts.get(key);
  // Its soldiers, and how many of them stand in a line at an edge they strike across.
  const lines = map.edges.filter((e) => e.from === key && e.soldiers > 0 && (map.cells.get(e.to)?.strike ?? 0) > 0);
  const striking = lines.reduce((n, e) => n + e.soldiers, 0);
  for (const caste of ['worker', 'builder', 'soldier', 'nurse', 'champion'] as const) {
    if (!post || post[caste] === 0) continue;
    if (caste !== 'soldier' || striking === 0) out.push(plural(post[caste], caste));
    else out.push(striking >= post.soldier ? `${plural(post.soldier, 'soldier')} striking across ${plural(lines.length, 'edge')}` : `${plural(post.soldier, 'soldier')}, ${striking} striking across ${plural(lines.length, 'edge')}`);
  }
  if (map.alarm && key === heartOf(shellOf(state))) out.push(`alarm ${map.alarm.steps} of ${map.alarm.of}`, `next husk in ${timer(map.alarm.due)}`);
  return out.join(' · ');
}
