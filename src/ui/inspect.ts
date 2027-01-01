/**
 * The Inspector's card for a cell (spec 02, Ledger and Inspector; ADR 0025,
 * The Inspector is a card; #382). Its heading is what is particular about the
 * cell (`Malphas`, `Deposit ×8`, `Heart`, or `Cell`), with a
 * short note beside it (`level 2`); under it, small, whose it is, its depth
 * and a short fact where there is one; one lead line with a bar (the shell's cell's
 * hold, a held cell's work toward its next level, the Heart's hatching); on a
 * cell of the shell's in the arms' reach the sum that says whether it falls; the
 * bees there, by caste; a held cell's honey and walls; and what is happening
 * to it, a line each. `inspectorLines` says all of it in words. The sum, the
 * bees and the walls are `inspectWork.ts`.
 */
import { actingNow, stirs, unrest, unrestReadout, bees, beelineInEffect, beelineReadout, combLine, combOf, heldDeposit, buildersNow, cellHoneyRate, cellWork, depthOf, demonAt, demonReading, demonsOf, frontWalls, frontWord, flowersNow, fullShellHold, gatheringNow, hatchingNow, HEART, heartOf, hiveFront, honeyRate, levelIn, buerOf, nextBee, pollenHere, reliquaryLine, returnsTo, powersHeld, scattered, secondsAhead, slotReadouts, coveredBy, isOpen, malphasHolds, shellOf, shellRecoveryOn, showsJelly, strikeCounts, strikePlanOf, TUNING, workAsks, workingNow, workOn, within, type Between, type DemonKind, type GameState } from '../engine/engine';
import { D, fmt, fmtRate, fmtSteady, fmtThree, perSecond, type Num } from '../engine/num';
import { classLine } from './classWords';
import { figure } from './figures';
import { timer } from './format';
import { ABILITY_NAMES } from './heroWords';
import { countdown, crewLine, crews, mendsIn, sumLine, sumOn, wallsLine, wallsOn, type Crew, type Sum, type Walls } from './inspectWork';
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
  /** What is happening to it, or taking it would do, a line each: `Breach acts` · `12:40`. */
  readonly says: readonly Row[];
  /** The shell's class of ground and what it turns, on a shell where magic is met; or the Work on a held cell. */
  readonly ground?: string;
  /** What a demon does, on a line of its own that wraps and is never cut (#471). */
  readonly rule?: string;
  readonly lead: Lead;
  /** What wears it and what it recovers, on a cell of the shell's. */
  readonly sum: Sum | null;
  /** The bees at it. */
  readonly crews: readonly Crew[];
  /** What it makes, or what a cell no arm reaches recovers. */
  readonly facts: readonly Row[];
  /** On the front of a shell that sends husks. */
  readonly walls: Walls | null;
  /** The second line, where it is the point of the cell. */
  readonly more: Row | null;
}

/** A row as one line, `label · value`: how tests and a screen reader read it. */
export const rowLine = ({ label, value }: Row): string => (value === '' ? label : `${label} · ${value}`);

/** The card's heading and what is under it as one line, the shell’s class and a demon's rule last: `Malphas · demon · Lilith’s · depth 16 · holds ×1.5`. */
export const headLine = (r: Readout): string => [r.title, ...(r.note === null ? [] : [r.note]), ...r.under, ...r.says.map(rowLine), ...(r.ground === undefined ? [] : [r.ground]), ...(r.rule === undefined ? [] : [r.rule])].join(' · ');

/** The lead as one line: `To level 3 · 120 / 600 · 2 builders · 2/s`. */
export const leadLine = (l: Lead): string => [l.label, l.value, ...(l.beside === null ? [] : [l.beside])].join(' · ');

/** A card as lines: its heading's, its lead's, its sum, each caste at it, each fact, its walls, its second line. */
export const readoutLines = (r: Readout): string[] => [headLine(r), leadLine(r.lead), ...(r.sum ? [sumLine(r.sum)] : []), ...r.crews.map(crewLine), ...r.facts.map(rowLine), ...(r.walls ? [wallsLine(r.walls)] : []), ...(r.more ? [rowLine(r.more)] : [])];

/** Whose a cell is: the hive's, the shell's (by its name). */
function whose(state: GameState, key: string): string {
  return state.map.cells[key]?.side === 'hive' ? 'the hive’s' : `${within(shellOf(state))}’s`;
}

/** What each demon but a Malphas does (spec 02, Demons), written whole: no number hidden. A Malphas's hold is its shell's (`malphasHolds`). */
const DEMON_LINES: Readonly<Record<Exclude<DemonKind, 'malphas'>, string>> = {
  bael: 'only the first soldier at each edge strikes in full',
  buer: `the hollow’s cells beside it recover ×${TUNING.demons.buer}`,
  vepar: 'a husk of its own with every surge, at the front’s cell nearest it',
  amdusias: `the hollow’s unrest +${TUNING.demons.amdusias} while it stands within ${TUNING.demons.rouses} of the hive’s ground`,
  valefor: `the held deposit nearest it gives ×${TUNING.demons.valefor} honey`,
  focalor: `the levels of the hive’s cells within ${TUNING.demons.near} count ×${TUNING.demons.focalor}`,
  halphas: `husks at the front’s cell nearest it, every ${TUNING.demons.halphas}× the hollow’s heart’s`,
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
export function titled(state: GameState, key: string): { title: string; note: string | null } {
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

/** Under the heading: whose the cell is and its depth, then what the heading left unsaid, each a few words: a deposit under a demon, the level of the Heart's cell, a comb on the shell's ground, `demon`, a reaching one awake or asleep, and `on the front` on a held cell of it. */
function under(state: GameState, key: string, title: string): string[] {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  const out = [...(key === heartOf(shell) ? [] : [whose(state, key)]), `depth ${depthOf(shell, key)}`];
  const y = cell?.yield ?? 1;
  if (y > 1 && !title.startsWith('Deposit')) out.push(`deposit ×${y}`);
  // The Heart's card leads with the hatching, so its cell's level is said here.
  if (key === HEART && levelIn(state.levels, key) > 0) out.push(`cell level ${levelIn(state.levels, key)}`);
  // A comb the second line doesn't read: on the shell's ground, kept for the hive's return.
  if (combOf(state, key) > 0 && cell?.side !== 'hive') out.push(`comb level ${combOf(state, key)}`);
  const demon = demonAt(shell, state.map.cells, key);
  if (demon !== null) out.unshift('demon');
  const reading = demon === null ? null : demonReading(state, key);
  if (reading?.sleeps) out.push(reading.awake ? 'awake' : cell?.asleep ? 'asleep' : `asleep · wakes within ${TUNING.demons.wakes}`);
  if (key !== HEART && cell?.side === 'hive' && hiveFront(state).includes(key)) out.push('on the front');
  return out;
}

/**
 * What is happening to the cell, or taking it would do, a line each: a Hero
 * ability on it, what the next surge does to it, a Buer beside it, a demon on its way back under a vow, what taking
 * it does to the shell's unrest (`raises unrest to 5` · `2 husks every 71 s`), a
 * reliquary and what taking it pays, and the beeline through it.
 */
function says(state: GameState, key: string): Row[] {
  const shell = shellOf(state);
  const side = state.map.cells[key]?.side;
  const out: Row[] = [];
  const say = (label: string, value = ''): void => void out.push({ label, value });
  for (const t of slotReadouts(state)) if (coveredBy(state, t).includes(key)) say(`${ABILITY_NAMES[t.ability]} acts`, timer(secondsAhead(state, t.acts)));
  const w = key === HEART || side !== 'hive' ? undefined : frontWalls(state).find((f) => f.key === key);
  if (w?.next) say(w.stands ? 'the next surge strikes it' : 'falls to the next surge');
  const back = returnsTo(shell, state, key);
  if (back !== null) say(back.kept ? 'its demon stays gone while all beside it is held' : `its ${capitalise(demonsOf(shell)[key]!)} comes back unless all beside it is held`, timer(secondsAhead(state, back.left)));
  if (side === 'shell' && buerOf(shell, state.map.cells, key) > 1) say('a Buer beside it');
  const then = stirs(state, key);
  if (then !== null) say(`${then.unrest > unrest(state) ? 'raises' : 'lowers'} unrest to ${then.unrest}`, `${then.size === 1 ? 'a husk' : `${then.size} husks`} every ${Math.ceil(then.every)} s`);
  const relic = reliquaryLine(state, key);
  if (relic !== null) say('reliquary', relic.replace(/^Reliquary · /, ''));
  const pollen = pollenHere(state).get(key);
  if (pollen !== undefined) say('pollen', pollenLine(state, key, pollen));
  if (scattered(state)) say('beeline scattered');
  // A cell of the beeline reads it (spec 04, The beeline): `beeline` · `6 cells · 2 taken · ends at depth 9`.
  if (beelineInEffect(state)?.cells.includes(key)) {
    const b = beelineReadout(state);
    say('beeline', `${b.value} · ${b.effect}`);
  }
  return out;
}

/**
 * A held cell's lead: the work toward its next level, its builders' work a
 * second and when they are done beside the label: `To level 3` · `120 / 600` · `2/s · in 4:00`; or the Work under way there.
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
    beside: at === undefined ? null : `${perSecond(at.rate)} · in ${countdown(secondsAhead(state, Math.max(0, need - work) / at.rate))}`,
    value: `${fmt(D(Math.floor(work)))} / ${fmt(D(Math.ceil(need)))}`,
    fill: Math.min(1, work / need),
  };
}

/** The Heart's lead: the hatching, bees an hour, its bar the part of the next bee hatched, by the clock and not the step, and full where they come faster than one a second: `Hatching` · `12/h`. */
function hatchingLead(state: GameState): Lead {
  const next = nextBee(state);
  return { label: 'Hatching', beside: null, value: perSecond(3600 * hatchingNow(state)).replace(/\/s$/, '/h'), fill: next === null ? 0 : next.each < 1 ? 1 : next.grown };
}

/** A shell cell's lead: its hold against its full hold, and when it is whole again (`Hold` · `2 211 / 3 417` · `whole in 3:20`). */
function holdLead(state: GameState, key: string, run: Between | null): Lead {
  const hold = run?.hold(key) ?? state.map.cells[key]!.hold;
  const full = fullShellHold(shellOf(state), key);
  return { label: 'Hold', beside: mendsIn(state, key), value: `${fmt(hold)} / ${fmt(full)}`, fill: Math.max(0, Math.min(1, hold.toNumber() / full.toNumber())) };
}

/** Honey per second to the hundredth, truncated, for one cell's small rate: `0.48`. */
const cellRate = (perSecond: number): string => (perSecond >= 1000 ? fmtRate(D(perSecond)) : (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2));

/** A cell's facts: the honey a held one makes; on one of the shell's that neither arm reaches, or leaves alone past the thorns, what it recovers; one worn open says so. */
function factsOf(state: GameState, key: string, sum: Sum | null): Row[] {
  if (state.map.cells[key]?.side === 'hive') return [{ label: 'Honey', value: `${cellRate(cellHoneyRate(state, key).toNumber())}/s` }];
  if (isOpen(state, key)) return [{ label: 'open · taken when the hive touches it', value: '' }];
  if (sum !== null) return [];
  const barred = strikePlanOf(state).front.some((c) => c.key === key && c.barred);
  return [...(barred ? [{ label: 'past the thorns', value: 'left alone' }] : []), { label: 'Recovers', value: perSecond(shellRecoveryOn(state, key)) }];
}

/**
 * The second line, where it is the point of the cell: on a held deposit its comb (spec 04,
 * Combs: `Comb` · `level 2 · honey ×5 · next: 20 workers`); on the Heart the Queen powers held (spec
 * 06, The Inspector: `Queen powers` · `hatching ×3`); on the shell's heart its unrest,
 * on a shell that sends husks (`Unrest` · `0 · a husk every 240 s · takes 100 wax`). Null elsewhere.
 */
function second(state: GameState, key: string): Row | null {
  if (heldDeposit(state, key)) return { label: 'Comb', value: combLine(state, key).replace(/^Comb · /, '') };
  if (key === HEART) {
    const powers = powersHeld(state);
    return powers === null ? null : { label: 'Queen powers', value: powers };
  }
  const a = key === heartOf(shellOf(state)) ? unrestReadout(state) : null;
  return a === null ? null : { label: 'Unrest', value: `${a.unrest} · ${a.size === 1 ? 'a husk' : `${a.size} husks`} every ${Math.ceil(a.every)} s · each takes ${fmt(D(a.takes))} wax` };
}

/** What a pollen cell gives: what its scouts bring an hour, or that it is past their reach; and, on the shell's, what taking it wins: `12.4 an hour · 6.1 when taken`. */
function pollenLine(state: GameState, key: string, holds: number): string {
  const at = gatheringNow(state).find((g) => g.key === key);
  const flow = at !== undefined ? [`${figure(3600 * at.brings)} an hour`] : flowersNow(state).some((f) => f.key === key) ? [] : ['past the scouts’ reach'];
  const won = state.map.cells[key]?.side === 'hive' ? [] : [`${figure(holds)} when taken`];
  return [...flow, ...won].join(' · ') || 'no scouts on it';
}

/** The class of a cell of the shell's and what it turns, as the hive's Hero and abilities leave it. */
function groundLine(state: GameState, key: string): string | null {
  const acting = actingNow(state);
  const plan = strikePlanOf(state);
  return classLine(shellOf(state), key, acting.breached.get(key), strikeCounts(acting, [...plan.front, ...plan.deep].find((c) => c.key === key)?.melissae ?? 0));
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
  const ground = side === 'shell' ? groundLine(state, key) : workLine(state, key);
  const said = { ...head, ...(ground === null ? {} : { ground }), says: says(state, key), crews: crews(state, key), more: second(state, key) };
  if (side === 'shell') {
    const sum = sumOn(state, key);
    return { ...said, lead: holdLead(state, key, run), sum, facts: factsOf(state, key, sum), walls: null };
  }
  return { ...said, lead: side === 'heart' ? hatchingLead(state) : levelLead(state, key, run), sum: null, facts: factsOf(state, key, null), walls: wallsOn(state, key, run) };
}

/** The Inspector's card for a cell as lines (`readoutLines`): everything it shows, in words. */
export const inspectorLines = (state: GameState, key: string): string[] => readoutLines(inspection(state, key));

/** A rate per second written per minute, as `perSecond` writes it (`0.2/min`, `12/min`, `0.07/min`). */
export const perMinute = (n: number): string => `${perSecond(n * 60).slice(0, -2)}/min`;

/** The strip's hatching rate, a minute: from four figures its tenths say nothing, and take the room of the slot, as honey's do. */
const hatched = (n: number): string => (n >= 1000 ? fmtThree(D(n)) : perSecond(n).slice(0, -2));

/**
 * The top strip's ledger and what left it for the panel (#368): the honey and
 * its rate, the bee count, whether it is past four digits (`long`, #614), and its hatching rate (#407: per minute, null while
 * none hatches or the shell has fallen, `nextBee`), royal jelly once shown
 * (null before), and the front's word (over the map, `Watch`).
 */
export function ledgerLines(state: GameState, honey: Num = state.honey): { honey: string; rate: string; bees: string; long: boolean; hatching: string | null; jelly: string | null; front: string } {
  const next = nextBee(state);
  const rate = honeyRate(state);
  const { total } = bees(state);
  return {
    honey: fmtSteady(honey),
    // From five figures its tenths say nothing, and take the room of the slot.
    rate: `+${rate.gte(10_000) ? fmtThree(rate) : fmtRate(rate)}/s`,
    bees: fmtSteady(D(total)),
    long: total >= 10_000,
    hatching: next === null ? null : `+${hatched(60 / next.each)}/min`,
    jelly: showsJelly(state) ? fmt(state.jelly) : null,
    front: frontWord(state),
  };
}
