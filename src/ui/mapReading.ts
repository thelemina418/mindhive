/**
 * What the map reads, cell by cell (`DESIGN.md`, the map):
 * everything a frame draws, worked out once, for the drawing (`ShellMap`,
 * `CellMarks`, `FrontMarks`) and for each cell's accessible name
 * (`spoken`), so the two say the same. Pure.
 */
import {
  aimInEffect,
  stirs,
  thornsOf,
  unrest,
  buildersNow,
  combOf,
  reliquaryAt,
  distance,
  flight,
  demonAt,
  demonsOf,
  demonReadings,
  fallsIn,
  frontWalls,
  fullShellHold,
  heartOf,
  hiveFront,
  levelIn,
  neighbours,
  beelineInEffect,
  flowersNow,
  gatheringNow,
  pollenHere,
  returnsTo,
  shellOf,
  secondsAhead,
  stepShare,
  strikePlanOf,
  cellWork,
  huskPace,
  unrestTop,
  classOf,
  hasMagic,
  isOpen,
  TUNING,
  actingNow,
  strikeCounts,
  coveredBy,
  slotReadouts,
  type CellClass,
  type DemonKind,
  type GameState,
  type HeroAbilityId,
  type Side,
  type WorkKind,
  workBuilt,
} from '../engine/engine';
import { edgeTo } from './flourish';
import { D, fmt } from '../engine/num';
import { fallSpan, timer } from './format';
import type { Struck, WaxWalls } from './frontArt';
import { blocksLine } from './classWords';
import { ABILITY_NAMES } from './heroWords';
import { cellLine } from './inspect';
import { counts, type Caste } from './marks';
import { workName } from './workWords';

/** How a pollen cell stands to the scouts: past their reach, in it, or worked by them now. */
export type PollenReach = 'far' | 'near' | 'worked';

/** One cell as the map draws it. What a side never carries is null, false or 0. */
export interface CellReading {
  readonly key: string;
  readonly side: Side;
  /** A held cell's level, from 0 without end, the Heart's too; null on the shell's. */
  readonly level: number | null;
  /** The share of a held cell's next level built (0–1), while it is being built: work done toward it, or builders on it; null otherwise, and on the shell's. */
  readonly next: number | null;
  /** The Work on a held cell, and how far it is built, 1 once it stands (spec 09, Works); null with none. */
  readonly work: { readonly kind: WorkKind; readonly built: number } | null;
  /** Whether it is one of the hive's cells of the front (`data-front`). */
  readonly front: boolean;
  /** The hive's walls on a cell of the front, on a shell that sends surges. */
  readonly walls: (WaxWalls & { readonly wax: number; readonly stands: boolean }) | null;
  /** Whether it is a cell of the shell's in the hive's reach, beside a held one (#547): what it pays is lit there, and quiet deeper in. */
  readonly reached: boolean;
  /** The shell's unrest once this cell is taken, where taking it changes that, on ground in the hive's reach or just past the thorns (#550); null elsewhere. */
  readonly stirs: number | null;
  /** The Hero abilities acting on it now (spec 09, Heroes). */
  readonly acted: readonly HeroAbilityId[];
  /** The edge (0–5: E SE SW W NW NE) the shell's bite is cut into, on a cell its next surge would strike. */
  readonly bite: number | null;
  readonly demon: DemonKind | null;
  /** Whether the demon here is a reaching one asleep (spec 02, The shells' demons): drawn faint. */
  readonly demonAsleep: boolean;
  /** On a held cell whose demon comes back to it under a vow (#623): which, and in how many seconds; null elsewhere, and where the ground held round it keeps it gone. */
  readonly returns: { readonly demon: DemonKind; readonly left: number } | null;
  /** On a standing Buer's cell, the shell's cells beside it, which it mends (spec 02, Demons); empty elsewhere. */
  readonly mends: readonly string[];
  /** How near its heart the shell's unrest has woken it (#545): 1 beside the heart, 0 at the last ring woken; null on ground not woken, the heart's and the hive's. */
  readonly woken: number | null;
  /** A deposit's comb level, from 1, kept on either side's ground (spec 04, Combs); null at level 0. */
  readonly comb: number | null;
  /** A reliquary not yet taken this attempt (spec 06, Between shells): what taking it pays, royal jelly on its first take ever, else honey; null elsewhere. */
  readonly reliquary: 'jelly' | 'honey' | null;
  /** The pollen on a cell of the shell's (spec 09, Pollen), and the scouts bringing it; null elsewhere. */
  readonly pollen: { readonly reach: PollenReach; readonly scouts: number } | null;
  /** The beeline's pennant: its last cell (spec 04, The beeline). */
  readonly pennant: boolean;
  /** Whether the pennant here is quiet: the aim is not the beeline, so it steers nothing (ADR 0025). */
  readonly pennantQuiet: boolean;
  /** Its place on the beeline, from 1, or null off it. */
  readonly onBeeline: number | null;
  /** The shell's class of ground, on a cell of the shell's still standing, on a shell where magic is met; null elsewhere. */
  readonly ground: CellClass | null;
  /** The share less it turns away under a Breach (`Acting.breached`), 0 without one. */
  readonly less: number;
  /** The share of its strike rating it turns by (`strikeCounts`): 1 but for Rams and an Unveiling. */
  readonly counts: number;
  /** Whether it is a cell of the shell's worn open, waiting for the hive to touch it (spec 09, The two arms). */
  readonly open: boolean;
  /** A cell of the shell's struck, worked on, or short of its hold: the hold left, and how many of its rings are lit. */
  readonly struck: Struck | null;
  /** The strike on it in hold a second: 0 on a cell not struck. */
  readonly strike: number;
  /** The magic on it in hold a second, and the melissae working it. */
  readonly magic: number;
  readonly melissae: number;
  /** The seconds until it falls, only while it is falling. */
  readonly falls: number | null;
  /** The shell's husks flying at it. */
  readonly husks: number;
}

/** An edge of the front: the held cell the soldiers stand on, the shell's cell they strike, how many do and the places there are for them. */
export interface EdgeReading {
  readonly from: string;
  readonly to: string;
  readonly soldiers: number;
  readonly places: number;
  /** Whether it is no edge but an Onager's throw, onto a cell past those beside it. */
  readonly past: boolean;
}

/** A husk in flight: the cell it flies at, the steps it has left, and how far along it is drawn (0–1). */
export interface HuskReading {
  /** The husk while it flies: its cell and the step it lands at. */
  readonly id: string;
  readonly target: string;
  readonly left: number;
  readonly along: number;
  /** The demon's cell it flew from (a Halphas's or a Vepar's); absent for one from the shell's heart. */
  readonly from?: string;
}

export interface MapReading {
  readonly cells: ReadonlyMap<string, CellReading>;
  /** Every edge of the front; the map writes the count only on those struck across with places free (`counted`). */
  readonly edges: readonly EdgeReading[];
  readonly husks: readonly HuskReading[];
  /** The shell's unrest, of the steps it can reach, and the seconds to its next surge, for its heart's accessible name; null on a shell that sends none. */
  readonly unrest: { readonly steps: number; readonly of: number; readonly due: number } | null;
  /** The edges the thorns grow along (`thornsOf`): past them, taking a cell raises the shell's unrest. */
  readonly thorns: readonly { readonly from: string; readonly to: string }[];
  /** Each post's whole bees by caste, as the bee marks count them. */
  readonly posts: ReadonlyMap<string, Readonly<Record<Caste, number>>>;
  /** The beeline in effect (spec 04, The beeline), or null. */
  readonly beeline: BeelineReading | null;
}

/** The beeline as the map draws it: one line from a held cell beside its first cell (none once the shell holds every cell beside it) through its cells, each taken or not, and whether it is quiet (the aim is not the beeline). */
export interface BeelineReading {
  readonly from: string | null;
  readonly cells: readonly string[];
  readonly taken: readonly boolean[];
  readonly quiet: boolean;
}

/** Whether an edge's count is written: it is one, soldiers strike across it, and fewer than its places. */
export const counted = (e: EdgeReading): boolean => !e.past && e.soldiers > 0 && e.soldiers < e.places;

/** The most seconds a cell takes to fall from its full hold, for each ring lit after the first (#505): within 10 minutes two, within 3 three. Over the plain player's Propylaia and Lilith one cell struck in four lights one, three in five two, and one in seven three. */
const RING_WITHIN: readonly number[] = [600, 180];

/** The rings lit on a cell of `full` hold losing `net` a second, the shell's recovery taken off: how the hive's wear stands against the whole of the hold, whatever of it is left. None while it won't fall. */
export const ringsOf = (full: number, net: number): number => (net <= 0 ? 0 : 1 + RING_WITHIN.filter((s) => full / net <= s).length);

const NONE: readonly string[] = [];

/** A hold counts as full within this share: recovery tops it up by sums. */
const WHOLE = 0.999;

/**
 * How far along its flight a husk is drawn: from the shell's heart as it leaves to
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
  const shellHeart = heartOf(shell);
  const plan = strikePlanOf(state);
  const front = new Set(hiveFront(state));
  const walls = new Map(frontWalls(state).map((w) => [w.key, w]));
  const struck = new Map([...plan.front, ...plan.deep].map((c) => [c.key, c]));
  const line = beelineInEffect(state)?.cells ?? null;
  const end = line?.at(-1) ?? null;
  const flying = shell.surges === null ? [] : state.husks.flying;
  const pace = huskPace(state);
  const asleep = new Set(demonReadings(state).filter((d) => !d.awake).map((d) => d.key));
  const raised = new Set(buildersNow(state).map((b) => b.key));
  const posted: ReadonlyMap<string, Readonly<Record<Caste, number>>> = counts(state);
  const relicOf = (key: string): CellReading['reliquary'] => {
    const at = reliquaryAt(state, key);
    return at === null || at.now ? null : at.ever ? 'honey' : 'jelly';
  };
  const [pollen, near] = [pollenHere(state), new Set(flowersNow(state).map((f) => f.key))];
  const gathering = new Map(gatheringNow(state).map((g) => [g.key, g.scouts]));
  const pollenAt = (key: string): CellReading['pollen'] => (pollen.has(key) ? { reach: gathering.has(key) ? 'worked' : near.has(key) ? 'near' : 'far', scouts: gathering.get(key) ?? 0 } : null);
  const acting = slotReadouts(state).map((t) => ({ ability: t.ability, on: new Set(coveredBy(state, t)) }));
  const changes = actingNow(state);
  const { breached } = changes;
  const stirred = shell.surges !== null && cells[shellHeart]?.side === 'shell' ? unrest(state) : 0;
  const wakes = (key: string): number | null => {
    const steps = distance(shell, key, shellHeart);
    return steps < 1 || steps > stirred ? null : stirred === 1 ? 1 : 1 - (steps - 1) / (stirred - 1);
  };
  const returning = (key: string): CellReading['returns'] => {
    const r = returnsTo(shell, state, key);
    return r === null || r.kept ? null : { demon: demonsOf(shell)[key]!, left: secondsAhead(state, r.left) };
  };
  const out = new Map<string, CellReading>();
  for (const [key, cell] of Object.entries(cells)) {
    const held = cell.side === 'hive';
    const w = walls.get(key);
    const c = struck.get(key);
    const hold = held ? 1 : cell.hold.toNumber() / fullShellHold(shell, key).toNumber();
    const strike = c?.strike ?? 0;
    const magic = c?.magic ?? 0;
    const wears = strike + magic;
    const open = isOpen(state, key);
    const steps = c && wears > c.recovery ? fallsIn(cell.hold.toNumber(), wears, c.recovery) : null;
    const beside = neighbours(shell, key);
    const reached = !held && beside.some((n) => cells[n]?.side === 'hive');
    const facing = beside.find((n) => cells[n]?.side === 'shell');
    const level = held ? levelIn(state.levels, key) : null;
    const work = state.levels[key]?.work ?? 0;
    const under = state.groundworks[key];
    out.set(key, {
      key,
      side: cell.side,
      level,
      next: level !== null && (work > 0 || (raised.has(key) && under?.stands !== false)) ? Math.min(1, work / cellWork(level)) : null,
      work: under === undefined ? null : { kind: under.kind, built: workBuilt(state, key)! },
      front: held && front.has(key),
      walls: w ? { full: w.full, part: w.part, holds: w.holds, wax: w.wax, stands: w.stands } : null,
      reached,
      stirs: held ? null : (stirs(state, key)?.unrest ?? null),
      acted: acting.filter((a) => a.on.has(key)).map((a) => a.ability),
      bite: w?.next && facing !== undefined ? edgeTo(key, facing) : null,
      demon: demonAt(shell, cells, key),
      demonAsleep: asleep.has(key),
      returns: returning(key),
      mends: demonAt(shell, cells, key) === 'buer' && !asleep.has(key) ? neighbours(shell, key).filter((n) => cells[n]?.side === 'shell' && !isOpen(state, n)) : NONE,
      woken: held ? null : wakes(key),
      comb: combOf(state, key) > 0 ? combOf(state, key) : null,
      reliquary: relicOf(key),
      pollen: held ? null : pollenAt(key),
      pennant: end === key,
      pennantQuiet: end === key && aimInEffect(state) !== 'beeline',
      onBeeline: line === null || !line.includes(key) ? null : line.indexOf(key) + 1,
      less: breached.get(key) ?? 0,
      counts: strikeCounts(changes, c?.melissae ?? 0),
      ground: held || open || !hasMagic(shell) ? null : breached.get(key) === 1 ? 'plain' : classOf(shell, key),
      open,
      struck: !held && !open && (wears > 0 || hold < WHOLE) ? { hold, rings: c && wears > 0 ? ringsOf(fullShellHold(shell, key).toNumber(), wears - c.recovery) : null } : null,
      strike,
      magic,
      melissae: c?.melissae ?? 0,
      falls: steps === null ? null : secondsAhead(state, steps),
      husks: flying.filter((h) => h.target === key).length,
    });
  }
  const sends = shell.surges !== null;
  const share = still ? 0 : stepShare(state);
  return {
    cells: out,
    edges: [...plan.front, ...plan.deep].flatMap((c) => c.edges.map((e) => ({ from: e.from, to: c.key, soldiers: e.soldiers, places: e.places, past: flight(shell, e.from, c.key) > 1 }))),
    husks: flying.map((h) => {
      const whole = Math.max(1, Math.round(shell.surges!.fly * flight(shell, h.from ?? shellHeart, h.target)));
      const id = `${h.from ?? ''}${h.target}@${Math.round(state.hive.played + h.left / pace)}`;
      return { id, target: h.target, left: h.left, along: huskAlong(h.left, whole, share), ...(h.from === undefined ? {} : { from: h.from }) };
    }),
    // The steps the shell's unrest can reach: a step for each cell nearer its heart, past what a vow starts it at (#623).
    unrest: sends && cells[shellHeart]?.side === 'shell' ? { steps: unrest(state), of: unrestTop(state), due: secondsAhead(state, Math.max(0, state.husks.next) / huskPace(state)) } : null,
    thorns: thornsOf(state),
    posts: posted,
    beeline:
      line === null
        ? null
        : {
            from: [...neighbours(shell, line[0]!)].sort().find((k) => cells[k]?.side === 'hive') ?? null,
            cells: line,
            taken: line.map((k) => cells[k]?.side === 'hive'),
            quiet: aimInEffect(state) !== 'beeline',
          },
  };
}

const plural = (n: number, noun: string): string => `${fmt(D(n))} ${n === 1 ? noun : noun === 'melissa' ? 'melissae' : `${noun}s`}`;

/** Bees at a spot against its places, in words: `2 of 4`, and past them `4 of 4, 8 crowding`. */
export const atPlaces = (n: number, places: number): string => (n <= places ? `${n} of ${places}` : `${places} of ${places}, ${fmt(D(n - places))} crowding`);

/**
 * A cell's accessible name: its Inspector heading (`cellLine`), then every
 * mark the map draws on it in words, in the order of `name · number ·
 * effect`: `Ground · the hive’s · depth 1 · level 2 · next level 40% built ·
 * 2 of 3 walls, the next 40% laid · 4 soldiers striking across 1 edge`.
 */
export function spoken(state: GameState, map: MapReading, key: string): string {
  const c = map.cells.get(key);
  if (!c) return cellLine(state, key);
  const out = [cellLine(state, key)];
  if (c.level !== null) out.push(`level ${c.level}`);
  if (c.next !== null) out.push(`next level ${Math.round(c.next * 100)}% built`);
  if (c.work !== null) out.push(`${workName(c.work.kind)}${c.work.built >= 1 ? '' : `, ${Math.floor(c.work.built * 100)}% built`}`);
  out.push(...c.acted.map((a) => `${ABILITY_NAMES[a]} acts on it`));
  if (c.walls) {
    out.push(`${c.walls.full} of ${plural(c.walls.holds, 'wall')}${c.walls.part === null ? '' : `, the next ${Math.floor(c.walls.part * 100)}% laid`}`);
    if (c.bite !== null) out.push(c.walls.stands ? 'the next surge strikes it' : 'falls to the next surge');
  }
  if (c.husks > 0) out.push(c.husks === 1 ? 'a husk flying at it' : `${c.husks} husks flying at it`);
  if (c.ground !== null) out.push(`${c.ground}, ${blocksLine(c.ground, c.less, c.counts)}`);
  if (c.open) out.push('open, taken when the hive touches it');
  if (c.demon) out.push(`demon, ${c.demon}${c.demonAsleep ? ', asleep' : ''}`);
  if (c.returns !== null) out.push(`its demon, ${c.returns.demon}, comes back in ${fallSpan(c.returns.left)}`);
  if (c.comb !== null) out.push(`comb, level ${c.comb}`);
  if (c.reliquary !== null) out.push(c.reliquary === 'jelly' ? 'reliquary, royal jelly' : 'reliquary, honey');
  if (c.pollen !== null) out.push(`pollen${c.pollen.reach === 'far' ? '' : ', in the scouts’ reach'}`);
  if (c.pollen !== null && c.pollen.scouts > 0) out.push(`scouts bringing it ${atPlaces(Math.floor(c.pollen.scouts), TUNING.places.scouts)}`);
  if (c.reached && (c.reliquary !== null || (state.map.cells[key]?.yield ?? 1) > 1)) out.push('in reach');
  if (c.stirs !== null && map.unrest) out.push(`${c.stirs > map.unrest.steps ? 'raises' : 'lowers'} unrest to ${c.stirs}`);
  if (c.onBeeline !== null) out.push(`beeline, cell ${c.onBeeline}${c.pennant ? ', its end' : ''}${c.pennantQuiet ? ', not aimed at' : ''}`);
  if (c.struck) {
    if (c.struck.hold < WHOLE) out.push(`hold ${Math.round(c.struck.hold * 100)}%`);
    if (c.strike + c.magic > 0) out.push(`${c.strike > 0 ? 'struck' : 'worked on'}, ${c.falls === null ? 'holding' : `falls in ${fallSpan(c.falls)}`}`);
  }
  const edges = map.edges.filter((e) => e.to === key && e.soldiers > 0);
  if (edges.length > 0) out.push(`soldiers striking ${edges.map((e) => atPlaces(e.soldiers, e.places)).join(', ')}`);
  if (c.melissae > 0) out.push(`melissae working magic on it ${atPlaces(c.melissae, TUNING.places.melissae)}`);
  const post = map.posts.get(key);
  // Its soldiers, and how many of them stand in a line at an edge they strike across.
  const lines = map.edges.filter((e) => e.from === key && e.soldiers > 0 && (map.cells.get(e.to)?.strike ?? 0) > 0);
  const striking = lines.reduce((n, e) => n + e.soldiers, 0);
  for (const caste of ['worker', 'builder', 'soldier', 'nurse', 'chandler', 'melissa', 'scout'] as const) {
    if (!post || post[caste] === 0) continue;
    if (caste !== 'soldier' || striking === 0) out.push(plural(post[caste], caste));
    else out.push(striking >= post.soldier ? `${plural(post.soldier, 'soldier')} striking across ${plural(lines.length, 'edge')}` : `${plural(post.soldier, 'soldier')}, ${striking} striking across ${plural(lines.length, 'edge')}`);
  }
  if (map.unrest && key === heartOf(shellOf(state))) out.push(`unrest ${map.unrest.steps} of ${map.unrest.of}`, `next surge in ${timer(map.unrest.due)}`);
  return out.join(' · ');
}
