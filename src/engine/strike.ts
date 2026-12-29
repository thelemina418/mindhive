/**
 * The two arms (spec 09, Bees, Places; The two arms; spec 04, The beeline;
 * ADRs 0025 and 0035). Soldiers strike from a held cell into a cell of the shell's
 * beside it, and from an Onager into those two away (spec 09, Works), each at what that held cell's level gives; an edge has places
 * for so many (`edgePlaces`). Melissae work magic on any cell of the shell's
 * within two cells of the hive's ground, over gaps too, so many places to a cell. A cell's ratings turn a part of each
 * away. The aim ranks the shell's cells for both, the beeline's first while it is
 * `beeline`. Each arm fills the places of the first cells they beat, and
 * those left over crowd the first cell the two beat together. A cell the orders
 * stop short of (`barred`) is ranked and read, and sent no one. Pure.
 */
import { depthOf, distance, heartOf, neighbours, type Cell } from './map';
import { nextOf } from './beeline';
import { through } from './classes';
import { edgePlaces, lulledTakes } from './demons';
import { byKey, frontOf } from './front';
import { cellGives, countedOn, type Counted } from './cell-levels';
import { crowdOn, worksAs } from './places';
import { NOT_ACTING, type Acting } from './acting';
import type { Shell } from './shells';
import type { Aim, CellLevels } from './state';
import { TUNING } from './tuning';
import { crowdDoes, magicOn, NO_WORKS, placesFrom, shellFrom, thrownOn, type Stood } from './work-rules';

type Cells = Readonly<Record<string, Cell>>;

/** One edge into a cell of the shell's: the held cell the soldiers stand on, what its level multiplies their strike by, how many strike in full across it (`places`), what one crowding it does (`does`), and how many do, those crowding it among them. */
export interface Edge {
  readonly from: string;
  readonly gives: number;
  readonly places: number;
  readonly does: number;
  readonly soldiers: number;
}

/**
 * A cell of the shell's as the two arms read it: whether the orders stop short of it (`barred`), its edges the strongest first
 * (on a cell deeper than the front only an Onager's), what gets through its ratings a
 * second with every place taken (`full`), the strike and the magic getting
 * through now, the melissae working on it, and what it recovers now.
 */
export interface FrontStrike {
  readonly key: string;
  readonly barred: boolean;
  readonly edges: readonly Edge[];
  readonly full: number;
  readonly strike: number;
  readonly magic: number;
  readonly melissae: number;
  readonly recovery: number;
}

/**
 * The two arms now: every cell of the front in the aim's order (the first is
 * the cell the aim points at, `lead`), the deeper cells melissae or an Onager's soldiers reach in the
 * same order (`deep`), the soldiers' places along the
 * front's edges, and the soldiers and melissae no cell falls to, who wait
 * (`waiting`, `resting`).
 */
export interface StrikePlan {
  readonly front: readonly FrontStrike[];
  readonly deep: readonly FrontStrike[];
  readonly lead: string | null;
  readonly places: number;
  readonly waiting: number;
  readonly resting: number;
}

/** What the arms read besides the ground: the level each cell counts as, the Works standing, the orders' aim and the beeline's cells, the cells they stop short of (`barred`: those past the limit on unrest), each soldier's strike and each melissa's magic (0 without a Shrine at work), each cell's recovery and its hold now, 0 for one worn open, and what the hive's Hero does to them (a War cry is in `each` and a cell that doesn't heal in `recovery` already) and its abilities do, the cells where scouts are among them (`danced`, a Waggle dance's). */
export interface StrikeInput {
  readonly counted: Counted;
  readonly stood: Stood;
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly barred: ReadonlySet<string>;
  readonly each: number;
  readonly magic: number;
  readonly recovery: (key: string) => number;
  readonly hold: (key: string) => number;
  readonly acting: Pick<Acting, 'quarry' | 'charge' | 'breached' | 'spear' | 'rams' | 'unveils' | 'choir' | 'waggle'>;
  readonly danced: ReadonlySet<string>;
}

/** The bees of the two arms at work. */
export interface Arms {
  readonly soldiers: number;
  readonly melissae: number;
}

/** The strike of `soldiers` across `edges`, each soldier `each` × what its cell's level gives: the places first, the strongest edge's first, then the rest crowding every edge evenly. With the soldiers at each edge. */
function across(edges: readonly Edge[], soldiers: number, each: number): { edges: Edge[]; strike: number } {
  let left = soldiers;
  const full = edges.map((e) => {
    const n = Math.min(left, e.places);
    left -= n;
    return n;
  });
  const stood = edges.map((e, i): Edge => ({ ...e, soldiers: full[i]! + crowdOn(left, edges.length, i) }));
  return { edges: stood, strike: stood.reduce((n, e) => n + worksAs(e.soldiers, e.places, e.does) * e.gives, 0) * each };
}

/** A cell of the shell's before the arms are sent: its edges, none struck yet, what gets through with every place taken, and what a soldier's strike (before its cell's level) and a melissa's magic come to there past its ratings; `bare`, a soldier's with a melissa there, which an Unveiling leaves no rating to turn. */
export interface ShellCell {
  readonly key: string;
  readonly barred: boolean;
  readonly edges: readonly Edge[];
  readonly full: number;
  readonly each: number;
  readonly bare: number;
  readonly magic: number;
}

/** What reading the shell's cells takes: `StrikeInput` less what changes each second. */
type Reading = Pick<StrikeInput, 'counted' | 'stood' | 'aim' | 'beeline' | 'barred' | 'each' | 'magic' | 'acting' | 'danced'>;

/** Each of `keys` with its edges, the strongest first (ties by key), none struck yet, and what gets through with every place taken. */
function edgesOf(shell: Shell, cells: Cells, { counted, stood, barred, each, magic, acting, danced }: Omit<Reading, 'aim' | 'beeline'>, keys: readonly string[]): ShellCell[] {
  const thrown = thrownOn(shell, cells, stood);
  return keys.map((key) => {
    const places = edgePlaces(shell, cells, key);
    const edges = [...neighbours(shell, key).filter((n) => cells[n]?.side === 'hive'), ...(thrown.get(key) ?? [])]
      .map((from) => ({ from, gives: cellGives(counted(from)), places: placesFrom(stood, from, places), does: acting.charge.soldiers ? 1 : crowdDoes(stood.gatehouse, from), soldiers: 0 }))
      .sort((a, b) => b.gives - a.gives || byKey(a.from, b.from));
    const takes = (acting.quarry?.cell === key ? acting.quarry.takes : 1) * lulledTakes(shell, cells, key) * (danced.has(key) ? acting.waggle : 1);
    const turned = acting.breached.get(key);
    // Rams halve what strike ratings are left.
    const strike = each * (through(shell, key, 'strike', 1 - (1 - (turned ?? 0)) * acting.rams) * takes);
    const mine = { each: strike, bare: acting.unveils && magic > 0 ? each * takes : strike, magic: magic * (through(shell, key, 'magic', turned) * takes) * magicOn(shell, stood, key) };
    return { key, barred: barred.has(key), edges, full: edges.reduce((n, e) => n + e.places * e.gives, 0) * mine.bare + TUNING.places.melissae * mine.magic, ...mine };
  });
}

/** The shell's cells past the front that melissae reach: up to `magic.deep` cells from the hive's ground, over gaps, and `works.spire` deeper from each of `spires`. */
export function deepOf(shell: Shell, cells: Cells, front: readonly string[], spires: ReadonlyMap<string, number> = NO_WORKS.spire): string[] {
  const { deep } = TUNING.magic;
  const seen = shellFrom(shell, cells, Object.keys(cells).filter((key) => cells[key]!.side === 'hive'), deep);
  for (const [spire, times] of spires) for (const key of shellFrom(shell, cells, [spire], deep + TUNING.works.spire * times)) seen.add(key);
  const on = new Set(front);
  return [...seen].filter((key) => !on.has(key)).sort(byKey);
}

/** The shell's cells past the front that either arm reaches: melissae's where the Shrine is at work (`magic`), and an Onager's soldiers'. */
export function pastFront(shell: Shell, cells: Cells, front: readonly string[], magic: boolean, stood: Stood): string[] {
  const on = new Set(front);
  return [...new Set([...(magic ? deepOf(shell, cells, front, stood.spire) : []), ...[...thrownOn(shell, cells, stood).keys()].filter((key) => !on.has(key))])].sort(byKey);
}

/**
 * The aim's order over `front` (spec 04, Orders; ADR
 * 0025): `wide` the cell the two arms wear hardest with every place taken, then the
 * shallowest; `heart` the nearest the shell's heart, then the hardest worn;
 * `deposits` (as written, not played) the nearest a deposit of the shell's less
 * its yield ÷ 4, then as `wide`; `beeline` the beeline's next cell (the
 * first of its cells the hive doesn't hold) first when it is on the front,
 * then as `wide`, and `wide` alone when the soldiers can't reach it or there
 * is none (spec 04, The beeline). Under the other three the beeline has no
 * effect. Every distance is along the ground; ties by key.
 */
function ranked<C extends { key: string; full: number }>(shell: Shell, cells: Cells, front: readonly C[], aim: Aim, beeline: readonly string[] | null): C[] {
  const wide = (a: C, b: C): number => b.full - a.full || depthOf(shell, a.key) - depthOf(shell, b.key);
  const heart = heartOf(shell);
  const deposits = Object.entries(cells).filter(([, c]) => c.side === 'shell' && c.yield > 1);
  const toDeposit = (key: string): number => (deposits.length === 0 ? depthOf(shell, key) : Math.min(...deposits.map(([at, c]) => distance(shell, key, at) - c.yield / 4)));
  const by: (a: C, b: C) => number =
    aim === 'heart' ? (a, b) => distance(shell, a.key, heart) - distance(shell, b.key, heart) || b.full - a.full : aim === 'deposits' ? (a, b) => toDeposit(a.key) - toDeposit(b.key) || wide(a, b) : wide;
  const next = aim === 'beeline' ? nextOf(cells, beeline) : null;
  const pull = (key: string): number => (key === next ? 0 : 1);
  return [...front].sort((a, b) => pull(a.key) - pull(b.key) || by(a, b) || byKey(a.key, b.key));
}

/** The shell's cells as the aim ranks them: the front's, and those deeper that either arm reaches; and the order melissae take them in, none without a Shrine at work. */
export interface Sighted {
  readonly front: readonly ShellCell[];
  readonly deep: readonly ShellCell[];
  readonly forMagic: readonly ShellCell[];
}

/** `front` in the aim's order, the first cell of it the orders let the arms strike taking `spear` × the strike (Spearhead's). */
function speared(front: readonly ShellCell[], spear: number): readonly ShellCell[] {
  if (spear === 1) return front;
  const first = front.find((c) => !c.barred);
  return front.map((c) => (c === first ? { ...c, each: c.each * spear, bare: c.bare * spear, full: c.full + (spear - 1) * c.bare * c.edges.reduce((n, e) => n + e.places * e.gives, 0) } : c));
}

/**
 * The shell's cells as the aim ranks them, with their edges: all of the plan but
 * where the bees go, so a play that trains bees every second ranks them only
 * when the ground, a level or the work of each changes. Soldiers take the
 * front in this order, then the deeper cells an Onager reaches; melissae take the beeline's cells in reach first, in
 * the chain's order, while the aim is on it, then the front, then the deeper
 * cells.
 */
export function sighted(shell: Shell, cells: Cells, input: Reading): Sighted {
  const on = frontOf(shell, cells);
  const rank = (keys: readonly string[]): ShellCell[] => ranked(shell, cells, edgesOf(shell, cells, input, keys), input.aim, input.beeline);
  const front = speared(rank(on), input.acting.spear);
  const deep = rank(pastFront(shell, cells, on, input.magic > 0, input.stood));
  if (input.magic === 0) return { front, deep, forMagic: [] };
  const reached = new Set(deepOf(shell, cells, on, input.stood.spire));
  const all = [...front, ...deep.filter((c) => reached.has(c.key))];
  const chain = input.aim === 'beeline' ? (input.beeline ?? []).flatMap((key) => all.filter((c) => c.key === key)) : [];
  return { front, deep, forMagic: [...new Set([...chain, ...all])] };
}

/**
 * Where `soldiers` and `melissae` go on the shell's cells (spec 09, Where they go).
 * In the aim's order each cell of the front has its places filled, the
 * strongest edge's first, if the soldiers there beat its recovery or take it
 * outright this second; a cell they don't is passed over. Then melissae fill
 * the places of each cell in their order that they beat with the strike
 * already on it. Those left of both go together to the first cell of the
 * front they beat with whoever is there, crowding it; where there is none,
 * the melissae left go to the first deeper cell they beat. They wait only
 * when there is none. With an Unveiling melissae go before any of it, one to
 * a cell, to those that turn strike and that the soldiers left would beat with
 * one there, as many as there are soldiers for. A cell `barred` is passed over by all of them. A cell worn open is sent no one: the hive takes it as
 * soon as it touches it.
 */
export const strikePlan = (shell: Shell, cells: Cells, arms: Arms, input: StrikeInput): StrikePlan => sentOver(sighted(shell, cells, input), arms, input);

/** `strikePlan`, the shell's cells ranked already (`sighted`). */
export function sentOver({ front, deep, forMagic }: Sighted, arms: Arms, input: Pick<StrikeInput, 'recovery' | 'hold' | 'acting'>): StrikePlan {
  // The cells soldiers strike: the front's, then those an Onager reaches past it.
  const struck = [...front, ...deep.filter((c) => c.edges.length > 0)];
  const placesAt = struck.map((c) => c.edges.reduce((n, e) => n + e.places, 0));
  const beats = (key: string, worn: number): boolean => worn > input.recovery(key) || worn >= input.hold(key);
  const closed = (c: ShellCell): boolean => c.barred || input.hold(c.key) <= 0;
  const soldiers = new Map<string, number>();
  const melissae = new Map<string, number>();
  const eachAt = (c: ShellCell): number => (melissae.has(c.key) ? c.bare : c.each);
  // What gets through at a cell a second, with those sent and `s` and `m` more.
  const strikeAt = (c: ShellCell, s = 0): number => across(c.edges, (soldiers.get(c.key) ?? 0) + s, eachAt(c)).strike;
  const magicAt = (c: ShellCell, m = 0): number => worksAs((melissae.get(c.key) ?? 0) + m, TUNING.places.melissae, input.acting.charge.melissae ? 1 : input.acting.choir) * c.magic;
  let left = arms.soldiers;
  let over = arms.melissae;
  let free = left;
  struck.forEach((c, i) => {
    if (c.bare === c.each || closed(c) || free < 1 || over < 1 || !forMagic.includes(c)) return;
    const n = Math.min(free, placesAt[i]!);
    melissae.set(c.key, 1);
    if (beats(c.key, strikeAt(c, n) + magicAt(c))) {
      free -= n;
      over--;
    } else melissae.delete(c.key);
  });
  struck.forEach((c, i) => {
    const n = Math.min(left, placesAt[i]!);
    if (n < 1 || closed(c) || !beats(c.key, strikeAt(c, n) + magicAt(c))) return;
    soldiers.set(c.key, n);
    left -= n;
  });
  for (const c of forMagic) {
    if (over < 1) break;
    const there = melissae.get(c.key) ?? 0;
    const n = Math.min(over, TUNING.places.melissae - there);
    if (closed(c) || !beats(c.key, strikeAt(c) + magicAt(c, n))) continue;
    melissae.set(c.key, there + n);
    over -= n;
  }
  if (left > 0 || over > 0) {
    const both = front.find((c) => !closed(c) && beats(c.key, strikeAt(c, left) + magicAt(c, over)));
    const alone = both === undefined && over > 0 ? forMagic.find((c) => !closed(c) && beats(c.key, magicAt(c, over))) : both;
    const thrown = both ?? struck.find((c) => !closed(c) && beats(c.key, strikeAt(c, left) + magicAt(c)));
    if (thrown !== undefined) {
      soldiers.set(thrown.key, (soldiers.get(thrown.key) ?? 0) + left);
      left = 0;
    }
    if (alone !== undefined) {
      melissae.set(alone.key, (melissae.get(alone.key) ?? 0) + over);
      over = 0;
    }
  }
  const read = (c: ShellCell): FrontStrike => ({
    key: c.key,
    barred: c.barred,
    full: c.full,
    recovery: input.recovery(c.key),
    magic: magicAt(c),
    melissae: melissae.get(c.key) ?? 0,
    ...across(c.edges, soldiers.get(c.key) ?? 0, eachAt(c)),
  });
  return { front: front.map(read), deep: deep.map(read), lead: front.find((c) => !c.barred)?.key ?? null, places: placesAt.reduce((n, p) => n + p, 0), waiting: left, resting: over };
}

/** The strike getting through a second on each cell struck in `plan`, the front's first, in the aim's order. */
export const struckIn = (plan: StrikePlan): Record<string, number> => Object.fromEntries([...plan.front, ...plan.deep].filter((c) => c.strike > 0).map((c) => [c.key, c.strike]));

/** The magic getting through a second on each cell worked on in `plan`, the front's first, in the aim's order. */
export const magicIn = (plan: StrikePlan): Record<string, number> => Object.fromEntries([...plan.front, ...plan.deep].filter((c) => c.magic > 0).map((c) => [c.key, c.magic]));

/** Where the soldiers would strike with no Shrine: the orders' `aim` and the `beeline`'s cells, and the cells' levels the soldiers strike at (none raised when absent). */
export interface Sights {
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly levels?: CellLevels;
}

/** The front cells of `cells` in the aim's order (`strikePlan`'s, every place taken): the first is the cell the aim points at. */
export const strikeOrder = (shell: Shell, cells: Cells, { aim, beeline, levels = {} }: Sights): string[] =>
  sighted(shell, cells, { counted: countedOn(shell, cells, levels), aim, beeline, barred: new Set(), stood: NO_WORKS, each: 1, magic: 0, acting: NOT_ACTING, danced: new Set() }).front.map((c) => c.key);
