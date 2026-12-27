/**
 * The Inspector's card for a cell (spec 02, Ledger and Inspector; ADR 0025,
 * The Inspector is a card; #382). Its heading is what is particular about the
 * cell (`Malphas`, `Deposit ×8`, `Heart`, or `Cell`), with a
 * short note beside it (`level 2`); under it, small, whose it is, its depth
 * and a short fact where there is one; one lead line with a bar (the shell's cell's
 * hold, a held cell's work toward its next level, the Heart's hatching); at
 * most four short facts on one line; and a second line only where it is the
 * point of the cell. `inspectorLines` says all of it in words. A planet's
 * card is `inspectPlanet.ts`; the table of what each kind of cell shows is in
 * `docs/build-log.md` (#382).
 */
import { actingNow, stirs, unrest, unrestReadout, bees, beelineInEffect, beelineReadout, combLine, combOf, heldDeposit, buildersNow, cellHoneyRate, cellWork, depthOf, demonAt, demonReading, fallsIn, frontWalls, frontWord, fullShellHold, hatchingNow, HEART, heartOf, hiveFront, honeyRate, levelIn, buerOf, nextBee, posts, reliquaryLine, powersHeld, scattered, secondsAhead, slotReadouts, coveredBy, magics, isOpen, malphasHolds, shellOf, shellRecoveryOn, showsJelly, strikePlanOf, strikes, stoodOf, TUNING, workAsks, workerPlaces, workingNow, workOn, type Between, type DemonKind, type GameState } from '../engine/engine';
import { D, fmt, fmtRate, perSecond, type Num } from '../engine/num';
import { classLine } from './classWords';
import { fallSpan, timer } from './format';
import { ABILITY_NAMES } from './heroWords';
import { capitalise, levelWords } from './words';
import { workLine, workName } from './workWords';

/** A label and its value: one fact (`Strike` · `21/s`), or the card's second line. A fact that is all words has no value (`won’t fall`). */
export interface Row {
  readonly label: string;
  readonly value: string;
}

/** The card's lead line: its label, what stands beside the label (`2 builders · 2/s`), its numbers, and how full its bar is, 0 to 1 (null: no bar). */
export interface Lead {
  readonly label: string;
  readonly beside: string | null;
  readonly value: string;
  readonly fill: number | null;
}

/** The Inspector's card. */
export interface Readout {
  /** What is particular about it: `Malphas`. */
  readonly title: string;
  /** Beside the heading, lighter: `level 1 of 3`. */
  readonly note: string | null;
  /** Under the heading, small: whose it is, its depth, a short fact. */
  readonly under: readonly string[];
  /** The shell's class of ground and what it turns, on a shell where magic is met; or the Work on a held cell. */
  readonly ground?: string;
  /** What a demon does, on a line of its own that wraps and is never cut (#471). */
  readonly rule?: string;
  readonly lead: Lead | null;
  /** At most four. */
  readonly facts: readonly Row[];
  /** The second line, where it is the point of the cell. */
  readonly more: Row | null;
}

/** A row as one line, `label · value`: how tests and a screen reader read it. */
export const rowLine = ({ label, value }: Row): string => (value === '' ? label : `${label} · ${value}`);

/** The card's heading and what is under it as one line, the shell’s class and a demon's rule last: `Malphas · demon · Lilith’s · depth 16 · holds ×1.5`. */
export const headLine = (r: Readout): string => [r.title, ...(r.note === null ? [] : [r.note]), ...r.under, ...(r.ground === undefined ? [] : [r.ground]), ...(r.rule === undefined ? [] : [r.rule])].join(' · ');

/** The lead as one line: `To level 3 · 120 / 600 · 2 builders · 2/s`. */
export const leadLine = (l: Lead): string => [l.label, l.value, ...(l.beside === null ? [] : [l.beside])].join(' · ');

/** A card as lines: its heading's, its lead's, each fact, its second line. */
export const readoutLines = (r: Readout): string[] => [headLine(r), ...(r.lead ? [leadLine(r.lead)] : []), ...r.facts.map(rowLine), ...(r.more ? [rowLine(r.more)] : [])];

/** Whose a cell is: the hive's, the shell's (by its name). */
function whose(state: GameState, key: string): string {
  return state.map.cells[key]?.side === 'hive' ? 'the hive’s' : `${shellOf(state).name}’s`;
}

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${fmt(D(n))} ${noun}${n === 1 ? '' : 's'}`;

/** Bees at a spot against its places: `2/4`, and past them `4/4, 12 crowding`. */
const against = (n: number, places: number, of = '/'): string => (n <= places ? `${n}${of}${places}` : `${places}${of}${places}, ${fmt(D(n - places))} crowding`);

/** What each demon but a Malphas does (spec 02, Demons), written whole: no number hidden. A Malphas's hold is its shell's (`malphasHolds`). */
const DEMON_LINES: Readonly<Record<Exclude<DemonKind, 'malphas'>, string>> = {
  bael: 'only the first soldier at each edge strikes in full',
  buer: `the shell’s cells beside it recover ×${TUNING.demons.buer}`,
  vepar: 'a husk of its own with every surge, at the front’s cell nearest it',
  amdusias: `the shell’s unrest +${TUNING.demons.amdusias} while it stands within ${TUNING.demons.rouses} of the hive’s ground`,
  valefor: `the held deposit nearest it gives ×${TUNING.demons.valefor} honey`,
  focalor: `the levels of the hive’s cells within ${TUNING.demons.near} count ×${TUNING.demons.focalor}`,
  halphas: `husks at the front’s cell nearest it, every ${TUNING.demons.halphas}× the shell’s heart’s`,
  raum: `the hive’s highest building works ${TUNING.demons.raum} levels lower`,
  vinea: `the hive’s cells within ${TUNING.demons.near} hold ${TUNING.demons.vinea} wall fewer`,
};

/**
 * What is particular about a cell, and its note: one of the two hearts
 * (`Heart` with its level once raised, `level 12 + 3`, `Lilith’s heart`), a demon by its name (`Malphas`), a
 * deposit (`Deposit ×8`), or `Cell`; a held cell has
 * its level as its note. Never `Ground`, nor the shell's name for a
 * kind of cell.
 */
function titled(state: GameState, key: string): { title: string; note: string | null } {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  if (key === HEART) return { title: 'Heart', note: state.buildings.heart.level > 0 ? `level ${levelWords(workingNow(state).heart)}` : null };
  if (key === heartOf(shell)) return { title: `${shell.name}’s heart`, note: null };
  const demon = demonAt(shell, state.map.cells, key);
  const note = cell?.side === 'hive' ? `level ${levelIn(state.levels, key)}` : null;
  if (demon !== null) return { title: capitalise(demon), note };
  const y = cell?.yield ?? 1;
  return { title: y > 1 ? `Deposit ×${y}` : 'Cell', note };
}

/**
 * A cell's name as the map leads with it (`mapReading.ts`, `spoken`): what it
 * is, whose, and its depth (`Deposit ×8 · Lilith’s · depth 4`, `Cell · the
 * hive’s · depth 1`, `Heart · depth 0`); the map says the rest mark by mark.
 */
export function cellLine(state: GameState, key: string): string {
  const shell = shellOf(state);
  const depth = `depth ${depthOf(shell, key)}`;
  if (key === HEART) return `Heart · ${depth}`;
  if (key === heartOf(shell)) return `${shell.name}’s heart · ${depth}`;
  const y = state.map.cells[key]?.yield ?? 1;
  return [y > 1 ? `Deposit ×${y}` : 'Cell', whose(state, key), depth].join(' · ');
}

/**
 * Under the heading: whose the cell is and its depth, then what the heading
 * left unsaid, each a few words: a deposit under a demon, the level of the Heart's cell, `demon`, a reaching one awake or asleep,
 * a Buer beside it, what taking it does to the shell's unrest (`raises unrest to 5 · 2 husks every 71 s`), `on the front` on a held cell of
 * it and `falls to the next husk` where its wax is short, a reliquary and
 * what taking it pays (`reliquary · 2 royal jelly`), and Choronzon's rule.
 */
function under(state: GameState, key: string, title: string): string[] {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  const shellHeart = key === heartOf(shell);
  const out = [...(shellHeart ? [] : [whose(state, key)]), `depth ${depthOf(shell, key)}`];
  const y = cell?.yield ?? 1;
  if (y > 1 && !title.startsWith('Deposit')) out.push(`deposit ×${y}`);
  // The Heart's card leads with the hatching, so its cell's level is said here.
  if (key === HEART && levelIn(state.levels, key) > 0) out.push(`cell level ${levelIn(state.levels, key)}`);
  const demon = demonAt(shell, state.map.cells, key);
  if (demon !== null) out.unshift('demon');
  const reading = demon === null ? null : demonReading(state, key);
  if (reading?.sleeps) out.push(reading.awake ? 'awake' : cell?.asleep ? 'asleep' : `asleep · wakes within ${TUNING.demons.wakes}`);
  // Before what the card's one line may cut short.
  for (const t of slotReadouts(state)) if (coveredBy(state, t).includes(key)) out.push(`${ABILITY_NAMES[t.ability]} acts ${timer(secondsAhead(state, t.acts))}`);
  if (cell?.side === 'shell' && buerOf(shell, state.map.cells, key) > 1) out.push('a Buer beside it');
  // A comb the second line doesn't read: on the shell's ground, kept for the hive's return.
  if (combOf(state, key) > 0 && cell?.side !== 'hive') out.push(`comb level ${combOf(state, key)}`);
  const then = stirs(state, key);
  if (then !== null) out.push(`${then.unrest > unrest(state) ? 'raises' : 'lowers'} unrest to ${then.unrest} · ${then.size === 1 ? 'a husk' : `${then.size} husks`} every ${Math.ceil(then.every)} s`);
  const relic = reliquaryLine(state, key);
  if (relic !== null) out.push(relic.replace(/^Reliquary/, 'reliquary'));
  if (key !== HEART && cell?.side === 'hive' && hiveFront(state).includes(key)) {
    out.push('on the front');
    const w = frontWalls(state).find((f) => f.key === key);
    if (w?.next) out.push(w.stands ? 'the next surge strikes it' : 'falls to the next surge');
  }
  if (scattered(state)) out.push('beeline scattered');
  // A cell of the beeline reads it (spec 04, The beeline): `beeline · 6 cells · 2 taken · ends at depth 9`.
  if (beelineInEffect(state)?.cells.includes(key)) {
    const b = beelineReadout(state);
    out.push(`beeline · ${b.value} · ${b.effect}`);
  }
  return out;
}

/**
 * A held cell's lead: the work toward its next level, the builders on it and
 * their work a second beside the label: `To level 3` · `120 / 600` · `2 builders · 2/s`; or the Work under way there.
 */
function levelLead(state: GameState, key: string, run: Between | null): Lead {
  const level = levelIn(state.levels, key);
  const under = workOn(state, key);
  const building = under !== null && !under.stands;
  const work = run?.work(key) ?? (building ? under.work : (state.levels[key]?.work ?? 0));
  const need = building ? workAsks(level) : cellWork(level);
  const at = buildersNow(state).find((b) => b.key === key);
  return {
    label: building ? `${workName(under.kind)} built` : `To level ${level + 1}`,
    beside: at === undefined ? null : `${count(at.builders, 'builder')} · ${perSecond(at.rate)}`,
    value: `${fmt(D(Math.floor(work)))} / ${fmt(D(Math.ceil(need)))}`,
    fill: Math.min(1, work / need),
  };
}

/** The Heart's lead: the hatching, bees an hour, its bar the part of the next bee hatched: `Hatching` · `12/h`. */
function hatchingLead(state: GameState): Lead {
  const { brood } = state.hive;
  return { label: 'Hatching', beside: null, value: perSecond(3600 * hatchingNow(state)).replace(/\/s$/, '/h'), fill: Math.max(0, Math.min(1, brood - Math.floor(brood + 1e-9))) };
}

/** A shell cell's lead: its hold against its full hold (`Hold` · `2 211 / 3 417`). */
function holdLead(state: GameState, key: string, run: Between | null): Lead {
  const hold = run?.hold(key) ?? state.map.cells[key]!.hold;
  const full = fullShellHold(shellOf(state), key);
  return { label: 'Hold', beside: null, value: `${fmt(hold)} / ${fmt(full)}`, fill: Math.max(0, Math.min(1, hold.toNumber() / full.toNumber())) };
}

/** Honey per second to the hundredth, truncated, for one cell's small rate: `0.48`. */
const cellRate = (perSecond: number): string => (perSecond >= 1000 ? fmtRate(D(perSecond)) : (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2));

/**
 * A held cell's facts: its workers against its places and those crowding past
 * them, the honey they make, and on the front of a
 * shell that sends husks its walls, those standing full of what a cell holds
 * (#344; its wax is the map's to draw): `Workers 4/4, 12
 * crowding`, `Honey 0.48/s`, `Walls 3/3`. At the Heart, its nurses and its melissae.
 */
function heldFacts(state: GameState, key: string): Row[] {
  const post = posts(state)[key];
  const out: Row[] = [];
  out.push({ label: 'Workers', value: against(post?.workers ?? 0, workerPlaces(stoodOf(state), key)) }, { label: 'Honey', value: `${cellRate(cellHoneyRate(state, key).toNumber())}/s` });
  if (post?.nurses) out.push({ label: 'Nurses', value: fmt(D(post.nurses)) });
  if (post?.melissae) out.push({ label: 'Melissae', value: fmt(D(post.melissae)) });
  const w = frontWalls(state).find((f) => f.key === key);
  if (post?.chandlers) out.push({ label: 'Chandlers', value: fmt(D(post.chandlers)) });
  if (w !== undefined) out.push({ label: 'Walls', value: `${w.full}/${w.holds}` });
  return out;
}

/** The time until a cell falls: the seconds the map counts (`760 s`), and to the second where the map rounds, `40:12` or `1:07:30`. */
function countdown(seconds: number): string {
  const whole = Math.ceil(seconds);
  const span = fallSpan(seconds);
  if (span.endsWith('s')) return span;
  const two = (n: number) => String(n).padStart(2, '0');
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60];
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/**
 * A shell cell's facts: the strike and the magic on it and when it falls,
 * and what it recovers now (#341): `Strike 21/s`, `Magic 7.2/s`, `falls in
 * 4:10` or `won’t fall`, `recovers 6.8/s`. One worn open says so alone: it
 * neither recovers nor is worked on. One of the front that no bee is sent to
 * while others are at work says why (#483): `passed over · every place taken
 * wears 3.1/s`, less than it recovers, or `waits · every place taken wears
 * 9.4/s`, when too few bees are left to take them.
 */
function shellFacts(state: GameState, key: string): Row[] {
  const recovers: Row = { label: 'recovers', value: perSecond(shellRecoveryOn(state, key)) };
  const out: Row[] = [];
  if (isOpen(state, key)) return [{ label: 'open · taken when the hive touches it', value: '' }];
  const strike = strikes(state)[key];
  const magic = magics(state)[key];
  if (strike !== undefined) out.push({ label: 'Strike', value: perSecond(strike) });
  if (magic !== undefined) out.push({ label: 'Magic', value: perSecond(magic) });
  if (out.length > 0) {
    const steps = fallsIn(state.map.cells[key]!.hold.toNumber(), (strike ?? 0) + (magic ?? 0), shellRecoveryOn(state, key));
    out.push(steps === null ? { label: 'won’t fall', value: '' } : { label: 'falls in', value: countdown(secondsAhead(state, steps)) });
  }
  out.push(recovers);
  const { front, deep } = strikePlanOf(state);
  const here = front.find((c) => c.key === key);
  if (here?.barred) return [{ label: 'past the thorns', value: 'left alone' }, recovers];
  if (out.length === 1 && here !== undefined && [...front, ...deep].some((c) => c.strike + c.magic > 0)) out.push({ label: here.full > here.recovery ? 'waits' : 'passed over', value: `every place taken wears ${perSecond(here.full)}` });
  return out;
}

/**
 * The second line, where it is the point of the cell: on a held deposit its comb (spec 04,
 * Combs: `Comb` · `level 2 · honey ×5 · next: 20 workers`); on the Heart the Queen powers held (spec
 * 06, The Inspector: `Queen powers` · `hatching ×3`); on the shell's heart its unrest,
 * on a shell that sends husks (`Unrest` · `0 · a husk every 240 s · takes 100 wax`); on a struck
 * cell of the shell's each edge into it, the highest cell first, as soldiers striking
 * across it against its places, and the melissae working it against theirs
 * before them (`Edges` · `4 of 4, 8 crowding · 2 of 4`; `Melissae` · `8 of 8 ·
 * edges 4 of 4 · 2 of 4`, and `8 of 8` alone on a deeper cell). Null elsewhere.
 */
function second(state: GameState, key: string): Row | null {
  if (heldDeposit(state, key)) return { label: 'Comb', value: combLine(state, key).replace(/^Comb · /, '') };
  if (key === HEART) {
    const powers = powersHeld(state);
    return powers === null ? null : { label: 'Queen powers', value: powers };
  }
  const a = key === heartOf(shellOf(state)) ? unrestReadout(state) : null;
  if (a !== null) return { label: 'Unrest', value: `${a.unrest} · ${a.size === 1 ? 'a husk' : `${a.size} husks`} every ${Math.ceil(a.every)} s · each takes ${fmt(D(a.takes))} wax` };
  const plan = strikePlanOf(state);
  const worn = [...plan.front, ...plan.deep].find((c) => c.key === key && c.strike + c.magic > 0);
  if (worn === undefined) return null;
  const edges = worn.strike > 0 ? worn.edges.map((e) => against(e.soldiers, e.places, ' of ')) : [];
  if (worn.melissae === 0) return { label: 'Edges', value: edges.join(' · ') };
  // The melissae first: a narrow card cuts the line short, and an edge's count is on the map too.
  return { label: 'Melissae', value: [against(worn.melissae, TUNING.places.melissae, ' of '), ...(edges.length > 0 ? [`edges ${edges.join(' · ')}`] : [])].join(' · ') };
}

/** The side a card's plate is drawn for: the Heart, the hive's other cells, or the shell's. */
export const sideOf = (state: GameState, key: string): 'heart' | 'hive' | 'shell' => (key === HEART ? 'heart' : state.map.cells[key]?.side === 'hive' ? 'hive' : 'shell');

/**
 * The Inspector's card for a cell (#382). A held cell leads with the work
 * toward its next level, the Heart with its hatching, a cell of the shell's with
 * its hold, each run on between the hive's steps by `run`, where it is given.
 */
export function inspection(state: GameState, key: string, run: Between | null = null): Readout {
  const { title, note } = titled(state, key);
  const demon = demonAt(shellOf(state), state.map.cells, key);
  const head = { title, note, under: under(state, key, title), ...(demon === null ? {} : { rule: demon === 'malphas' ? `holds ×${malphasHolds(shellOf(state))}` : DEMON_LINES[demon] }) };
  const side = sideOf(state, key);
  const ground = side === 'shell' ? classLine(shellOf(state), key, actingNow(state).breached.get(key)) : workLine(state, key);
  const said = { ...head, ...(ground === null ? {} : { ground }) };
  if (side === 'shell') return { ...said, lead: holdLead(state, key, run), facts: shellFacts(state, key).slice(0, 4), more: second(state, key) };
  return { ...said, lead: side === 'heart' ? hatchingLead(state) : levelLead(state, key, run), facts: heldFacts(state, key).slice(0, 4), more: second(state, key) };
}

/** The Inspector's card for a cell as lines (`readoutLines`): everything it shows, in words. */
export const inspectorLines = (state: GameState, key: string): string[] => readoutLines(inspection(state, key));

/** A rate per second written per minute, as `perSecond` writes it (`0.2/min`, `12/min`, `0.07/min`). */
export const perMinute = (n: number): string => `${perSecond(n * 60).slice(0, -2)}/min`;

/**
 * The top strip's ledger and what left it for the panel (#368): the honey and
 * its rate, the bee count and its hatching rate (#407: per minute, null while
 * none hatches or the shell has fallen, `nextBee`), royal jelly once shown
 * (null before), and the front's word (over the map, `Watch`).
 */
export function ledgerLines(state: GameState, honey: Num = state.honey): { honey: string; rate: string; bees: string; hatching: string | null; jelly: string | null; front: string } {
  const next = nextBee(state);
  return {
    honey: fmt(honey),
    rate: `+${fmtRate(honeyRate(state))}/s`,
    bees: fmt(D(bees(state).total)),
    hatching: next === null ? null : `+${perMinute(1 / next.each)}`,
    jelly: showsJelly(state) ? fmt(state.jelly) : null,
    front: frontWord(state),
  };
}
