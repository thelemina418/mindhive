/**
 * The Inspector's card for a cell (spec 02, Ledger and Inspector; ADR 0025,
 * The Inspector is a card; #382). Its heading is what is particular about the
 * cell (`Malphas`, `Deposit ×8`, `Armoury`, `Heart`, or `Cell`), with a
 * short note beside it (`level 2`); under it, small, whose it is, its depth
 * and a short fact where there is one; one lead line with a bar (her cell's
 * hold, a held cell's work toward its next level, the Heart's hatching); at
 * most four short facts on one line; and a second line only where it is the
 * point of the cell. `inspectorLines` says all of it in words. A planet's
 * card is `inspectPlanet.ts`; the table of what each kind of cell shows is in
 * `docs/build-log.md` (#382).
 */
import { alarmReadout, bees, beelineInEffect, beelineReadout, combLine, combOf, heldDeposit, buildingOn, buildersNow, leverOf, cellHoneyRate, cellWork, depthOf, demonAt, demonReading, fallsIn, frontWalls, frontWord, fullShellHold, hatchingNow, HEART, heartOf, hiveFront, honeyRate, levelIn, buerOf, nextBee, nextTrained, posts, reliquaryLine, powersHeld, scattered, magics, isOpen, malphasHolds, shellOf, shellRecoveryOn, showsJelly, stopped, strikePlanOf, strikes, TUNING, workerPlaces, workingNow, type BuildingKind, type DemonKind, type GameState } from '../engine/engine';
import { D, fmt, fmtRate, perSecond } from '../engine/num';
import { classLine } from './classWords';
import { timer } from './format';
import { capitalise, levelWords } from './words';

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
  /** Her class of ground and what it turns, on a shell where magic is met. */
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

/** The card's heading and what is under it as one line, her class and a demon's rule last: `Malphas · demon · Lilith’s · depth 16 · holds ×1.5`. */
export const headLine = (r: Readout): string => [r.title, ...(r.note === null ? [] : [r.note]), ...r.under, ...(r.ground === undefined ? [] : [r.ground]), ...(r.rule === undefined ? [] : [r.rule])].join(' · ');

/** The lead as one line: `To level 3 · 120 / 600 · 2 builders · 2/s`. */
export const leadLine = (l: Lead): string => [l.label, l.value, ...(l.beside === null ? [] : [l.beside])].join(' · ');

/** A card as lines: its heading's, its lead's, each fact, its second line. */
export const readoutLines = (r: Readout): string[] => [headLine(r), ...(r.lead ? [leadLine(r.lead)] : []), ...r.facts.map(rowLine), ...(r.more ? [rowLine(r.more)] : [])];

/** Whose a cell is: the hive's, the shell's (by her name). */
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
  buer: `her cells beside it recover ×${TUNING.demons.buer}`,
  vepar: 'a husk of its own with every raid, at the front’s cell nearest it',
  amdusias: `her alarm +${TUNING.demons.amdusias} while it stands within ${TUNING.demons.rouses} of the hive’s ground`,
  valefor: `the held deposit nearest it gives ×${TUNING.demons.valefor} honey`,
  focalor: `the levels of the hive’s cells within ${TUNING.demons.near} count ×${TUNING.demons.focalor}`,
  halphas: `husks at the front’s cell nearest it, every ${TUNING.demons.halphas}× her heart’s`,
  raum: `the hive’s building nearest it works ${TUNING.demons.raum} levels lower`,
  vinea: `the hive’s cells within ${TUNING.demons.near} hold ${TUNING.demons.vinea} wall fewer`,
};

/** A building's level as its card's note: `level 12 + 3`. */
const buildingNote = (state: GameState, kind: BuildingKind): string => `level ${levelWords(workingNow(state)[kind])}`;

/**
 * What is particular about a cell, and its note: one of the two hearts
 * (`Heart` with its level once raised, `Lilith’s heart`), a building with its
 * level (`Armoury`, `level 12 + 3`), a demon by its name (`Malphas`), a
 * deposit (`Deposit ×8`), or `Cell`; a held cell that is
 * no building has its level as its note. Never `Ground`, nor her name for a
 * kind of cell.
 */
function titled(state: GameState, key: string): { title: string; note: string | null } {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  if (key === HEART) return { title: 'Heart', note: state.buildings.heart.level > 0 ? buildingNote(state, 'heart') : null };
  if (key === heartOf(shell)) return { title: `${shell.name}’s heart`, note: null };
  const kind = buildingOn(state.buildings, key);
  if (kind !== null) return { title: capitalise(kind), note: buildingNote(state, kind) };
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
 * left unsaid, each a few words: a deposit under a demon, `stopped` on a
 * building whose cell she took, the level of the Heart's cell, `demon`, a reaching one awake or asleep,
 * a Buer beside it, `on the front` on a held cell of
 * it and `falls to the next husk` where its wax is short, a reliquary and
 * what taking it pays (`reliquary · 2 royal jelly`), and Choronzon's rule.
 */
function under(state: GameState, key: string, title: string): string[] {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  const herHeart = key === heartOf(shell);
  const out = [...(herHeart ? [] : [whose(state, key)]), `depth ${depthOf(shell, key)}`];
  const y = cell?.yield ?? 1;
  if (y > 1 && !title.startsWith('Deposit')) out.push(`deposit ×${y}`);
  const building = buildingOn(state.buildings, key);
  if (building !== null && stopped(state, building)) out.push('stopped');
  // The Heart's card leads with the hatching, so its cell's level is said here.
  if (key === HEART && levelIn(state.levels, key) > 0) out.push(`cell level ${levelIn(state.levels, key)}`);
  const demon = demonAt(shell, state.map.cells, key);
  if (demon !== null) out.unshift('demon');
  const reading = demon === null ? null : demonReading(state, key);
  if (reading?.sleeps) out.push(reading.awake ? 'awake' : `asleep · wakes within ${TUNING.demons.wakes}`);
  if (cell?.side === 'shell' && buerOf(shell, state.map.cells, key) > 1) out.push('a Buer beside it');
  // A comb the second line doesn't read: on her ground, kept for the hive's return.
  if (combOf(state, key) > 0 && cell?.side !== 'hive') out.push(`comb level ${combOf(state, key)}`);
  const relic = reliquaryLine(state, key);
  if (relic !== null) out.push(relic.replace(/^Reliquary/, 'reliquary'));
  if (key !== HEART && cell?.side === 'hive' && hiveFront(state).includes(key)) {
    out.push('on the front');
    const w = frontWalls(state).find((f) => f.key === key);
    if (w?.next) out.push(w.stands ? 'her next raid strikes it' : 'falls to her next raid');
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
 * their work a second beside the label: `To level 3` · `120 / 600` · `2 builders · 2/s`, `Cell level 2
 * → 3` under a building, which has a level of its own.
 */
function levelLead(state: GameState, key: string): Lead {
  const level = levelIn(state.levels, key);
  const work = state.levels[key]?.work ?? 0;
  const need = cellWork(level);
  const at = buildersNow(state).find((b) => b.key === key);
  return {
    label: buildingOn(state.buildings, key) === null ? `To level ${level + 1}` : `Cell level ${level} → ${level + 1}`,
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

/** A cell of hers' lead: its hold against its full hold (`Hold` · `2 211 / 3 417`). */
function holdLead(state: GameState, key: string): Lead {
  const hold = state.map.cells[key]!.hold;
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
 * crowding`, `Honey 0.48/s`, `Walls 3/3`. At the nursery, its nurses, and at the shrine, its melissae.
 */
function heldFacts(state: GameState, key: string): Row[] {
  const post = posts(state)[key];
  const out: Row[] = [];
  out.push({ label: 'Workers', value: against(post?.workers ?? 0, workerPlaces(state.buildings, key)) }, { label: 'Honey', value: `${cellRate(cellHoneyRate(state, key).toNumber())}/s` });
  if (post?.nurses) out.push({ label: 'Nurses', value: fmt(D(post.nurses)) });
  if (post?.melissae) out.push({ label: 'Melissae', value: fmt(D(post.melissae)) });
  const w = frontWalls(state).find((f) => f.key === key);
  if (post?.chandlers) out.push({ label: 'Chandlers', value: fmt(D(post.chandlers)) });
  if (w !== undefined) out.push({ label: 'Walls', value: `${w.full}/${w.holds}` });
  return out;
}

/** A count of seconds as `m:ss`, or `h:mm:ss` from an hour. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/**
 * A cell of hers' facts: the strike and the magic on it and when it falls,
 * and what it recovers now (#341): `Strike 21/s`, `Magic 7.2/s`, `falls in
 * 4:10` or `won’t fall`, `recovers 6.8/s`. One worn open says so alone: it
 * neither recovers nor is worked on. One of the front that no bee is sent to
 * while others are at work says why (#483): `passed over · every place taken
 * wears 3.1/s`, less than it recovers, or `waits · every place taken wears
 * 9.4/s`, when too few bees are left to take them.
 */
function herFacts(state: GameState, key: string): Row[] {
  const recovers: Row = { label: 'recovers', value: perSecond(shellRecoveryOn(state, key)) };
  const out: Row[] = [];
  if (isOpen(state, key)) return [{ label: 'open · taken when the hive touches it', value: '' }];
  const strike = strikes(state)[key];
  const magic = magics(state)[key];
  if (strike !== undefined) out.push({ label: 'Strike', value: perSecond(strike) });
  if (magic !== undefined) out.push({ label: 'Magic', value: perSecond(magic) });
  if (out.length > 0) {
    const steps = fallsIn(state.map.cells[key]!.hold.toNumber(), (strike ?? 0) + (magic ?? 0), shellRecoveryOn(state, key));
    out.push(steps === null ? { label: 'won’t fall', value: '' } : { label: 'falls in', value: clock(steps) });
  }
  out.push(recovers);
  const { front, deep } = strikePlanOf(state);
  const here = front.find((c) => c.key === key);
  if (out.length === 1 && here !== undefined && [...front, ...deep].some((c) => c.strike + c.magic > 0)) out.push({ label: here.full > here.recovery ? 'waits' : 'passed over', value: `every place taken wears ${perSecond(here.full)}` });
  return out;
}

/** Below this many seconds a bee, a building's training is read as a rate: a clock would only flicker. */
const STEADY = 4;

/** The next bee a building trains, in words (#503): `next in 0:12`; `one every 2 s` where they come too quickly to count down; or why none is coming. */
function nextWords(state: GameState, kind: Exclude<BuildingKind, 'heart'>): string {
  const next = nextTrained(state, kind);
  if ('seconds' in next) return next.each < STEADY ? `one every ${fmt(D(Math.max(0.1, next.each)))} s` : `next in ${timer(next.seconds)}`;
  if (next.waits === 'queue') return `after the ${next.after}`;
  return { stopped: 'none while stopped', room: 'no room for more', wanted: 'no more wanted', worker: 'waits for a worker' }[next.waits];
}

/** What a building's caste is, as its card's second line says it: `nurses · 7 of 14 · next in 0:12`, and `none while stopped` on a cell she took. */
function trainedLine(state: GameState, kind: Exclude<BuildingKind, 'heart'>): Row {
  const { caste } = leverOf(kind);
  const { room } = workingNow(state)[kind];
  return { label: 'Trains', value: `${caste} · ${fmt(D(bees(state)[caste]))} of ${fmt(D(room))} · ${nextWords(state, kind)}` };
}

/**
 * The second line, where it is the point of the cell: what a building trains
 * (`Trains` · `nurses · 7 of 14 · next in 0:12`); on a held deposit its comb (spec 04,
 * Combs: `Comb` · `level 2 · honey ×5 · next: 20 workers`); on the Heart the Queen powers held (spec
 * 06, The Inspector: `Queen powers` · `hatching ×3`); on her heart her alarm,
 * on a shell that sends husks (`Alarm` · `0 · a husk every 240 s · takes 100 wax`); on a struck
 * cell of hers each edge into it, the highest cell first, as soldiers striking
 * across it against its places, and the melissae working it against theirs
 * before them (`Edges` · `4 of 4, 8 crowding · 2 of 4`; `Melissae` · `8 of 8 ·
 * edges 4 of 4 · 2 of 4`, and `8 of 8` alone on a deeper cell). Null elsewhere.
 */
function second(state: GameState, key: string): Row | null {
  const kind = buildingOn(state.buildings, key);
  if (kind !== null && kind !== 'heart') return trainedLine(state, kind);
  if (heldDeposit(state, key)) return { label: 'Comb', value: combLine(state, key).replace(/^Comb · /, '') };
  if (key === HEART) {
    const powers = powersHeld(state);
    return powers === null ? null : { label: 'Queen powers', value: powers };
  }
  const a = key === heartOf(shellOf(state)) ? alarmReadout(state) : null;
  if (a !== null) return { label: 'Alarm', value: `${a.alarm} · ${a.size === 1 ? 'a husk' : `${a.size} husks`} every ${Math.ceil(a.every)} s · each takes ${fmt(D(a.takes))} wax` };
  const plan = strikePlanOf(state);
  const worn = [...plan.front, ...plan.deep].find((c) => c.key === key && c.strike + c.magic > 0);
  if (worn === undefined) return null;
  const edges = worn.strike > 0 ? worn.edges.map((e) => against(e.soldiers, e.places, ' of ')) : [];
  if (worn.melissae === 0) return { label: 'Edges', value: edges.join(' · ') };
  // The melissae first: a narrow card cuts the line short, and an edge's count is on the map too.
  return { label: 'Melissae', value: [against(worn.melissae, TUNING.places.melissae, ' of '), ...(edges.length > 0 ? [`edges ${edges.join(' · ')}`] : [])].join(' · ') };
}

/** The side a card's plate is drawn for: the Heart, the hive's other cells, or hers. */
export const sideOf = (state: GameState, key: string): 'heart' | 'hive' | 'shell' => (key === HEART ? 'heart' : state.map.cells[key]?.side === 'hive' ? 'hive' : 'shell');

/**
 * The Inspector's card for a cell (#382). A held cell leads with the work
 * toward its next level, the Heart with its hatching, a cell of hers with
 * its hold.
 */
export function inspection(state: GameState, key: string): Readout {
  const { title, note } = titled(state, key);
  const demon = demonAt(shellOf(state), state.map.cells, key);
  const head = { title, note, under: under(state, key, title), ...(demon === null ? {} : { rule: demon === 'malphas' ? `holds ×${malphasHolds(shellOf(state))}` : DEMON_LINES[demon] }) };
  const side = sideOf(state, key);
  const ground = side === 'shell' ? classLine(shellOf(state), key) : null;
  if (side === 'shell') return { ...head, ...(ground === null ? {} : { ground }), lead: holdLead(state, key), facts: herFacts(state, key).slice(0, 4), more: second(state, key) };
  return { ...head, lead: side === 'heart' ? hatchingLead(state) : levelLead(state, key), facts: heldFacts(state, key).slice(0, 4), more: second(state, key) };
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
export function ledgerLines(state: GameState): { honey: string; rate: string; bees: string; hatching: string | null; jelly: string | null; front: string } {
  const next = nextBee(state);
  return {
    honey: fmt(state.honey),
    rate: `+${fmtRate(honeyRate(state))}/s`,
    bees: fmt(D(bees(state).total)),
    hatching: next === null ? null : `+${perMinute(1 / next.each)}`,
    jelly: showsJelly(state) ? fmt(state.jelly) : null,
    front: frontWord(state),
  };
}
