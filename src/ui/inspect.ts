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
import { PLANETS, PLANET_SYMBOL, talismanEffect, talismanRule, talismansAt, alarmReadout, bees, beelineInEffect, beelineReadout, combLine, combOf, heldDeposit, buildingLevel, buildersNow, cellHoneyRate, cellRoom, depthOf, demonAt, demonReading, fallsIn, frontWalls, frontWord, fullShellHold, hatchingNow, HEART, heartOf, hiveFront, honeyRate, levelIn, buerOf, MOST_LEVELS, nextBee, levelNeed, propolisOn, propolisWord, posts, reliquaryLine, POWER_NAMES, QUEEN_POWERS, scattered, shellOf, shellRecoveryOn, showsJelly, siteWaits, strikePlanOf, strikes, TOP_LEVEL, TUNING, warmth, warmthAt, type BuildingKind, type DemonKind, type GameState } from '../engine/engine';
import { D, fmt, fmtRate, perSecond } from '../engine/num';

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

/** The card's heading and what is under it as one line, a demon's rule last: `Malphas · demon · Lilith’s · depth 16 · holds ×1.5`. */
export const headLine = (r: Readout): string => [r.title, ...(r.note === null ? [] : [r.note]), ...r.under, ...(r.rule === undefined ? [] : [r.rule])].join(' · ');

/** The lead as one line: `To level 3 · 120 / 600 · 2 builders · 2/s`. */
export const leadLine = (l: Lead): string => [l.label, l.value, ...(l.beside === null ? [] : [l.beside])].join(' · ');

/** A card as lines: its heading's, its lead's, each fact, its second line. */
export const readoutLines = (r: Readout): string[] => [headLine(r), ...(r.lead ? [leadLine(r.lead)] : []), ...r.facts.map(rowLine), ...(r.more ? [rowLine(r.more)] : [])];

/** Whose a cell is: the hive's, the shell's (by her name). */
function whose(state: GameState, key: string): string {
  return state.map.cells[key]?.side === 'hive' ? 'the hive’s' : `${shellOf(state).name}’s`;
}

/** `word` with its first letter capitalised: `Nectary`. */
export const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** What each demon does (spec 02, Demons), written whole: no number hidden. */
const DEMON_LINES: Readonly<Record<DemonKind, string>> = {
  malphas: `holds ×${TUNING.demons.malphas}`,
  bael: `${TUNING.demons.bael} soldiers an edge`,
  buer: `her cells beside it recover ×${TUNING.demons.buer}`,
  vepar: 'in a breather, husks at the front’s cell nearest it',
  amdusias: `a cell of hers taken within ${TUNING.demons.near} of it: alarm +${TUNING.demons.amdusias}`,
  valefor: `the held deposit nearest it gives ×${TUNING.demons.valefor} honey`,
  focalor: `the hive’s cells within ${TUNING.demons.near} lose warmth ×${TUNING.demons.focalor}`,
  halphas: `husks at the front’s cell nearest it, every ${TUNING.demons.halphas}× her heart’s`,
  raum: `the hive’s building nearest it ${TUNING.demons.raum} level lower`,
  vinea: `the hive’s cells within ${TUNING.demons.near} hold ${TUNING.demons.vinea} wall fewer`,
};

/**
 * What is particular about a cell, and its note: one of the two hearts
 * (`Heart`, `Lilith’s heart`), a building with its level (`Armoury`, `level 1
 * of 3`), a site with its propolis (`Armoury site`, `1 propolis`), a demon
 * by its name (`Malphas`), a deposit (`Deposit ×8`), or `Cell`; a held cell that is
 * no building has its level as its note. Never `Ground`, nor her name for a
 * kind of cell.
 */
function titled(state: GameState, key: string): { title: string; note: string | null } {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  if (key === HEART) return { title: 'Heart', note: null };
  if (key === heartOf(shell)) return { title: `${shell.name}’s heart`, note: null };
  const kind = state.buildings[key];
  if (kind !== undefined) return { title: capitalise(kind), note: TUNING[kind].levels > 1 ? `level ${buildingLevel(state.buildingLevels, key)} of ${TUNING[kind].levels}` : null };
  const site = state.sites[key];
  if (site !== undefined) return { title: `${capitalise(site)} site`, note: propolisWord(propolisOn(state, key, site)) };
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
 * left unsaid, each a few words: a deposit under a building, a site or a
 * demon, a building's cell at its top level, `demon`, a reaching one awake or asleep,
 * a Buer beside it, what a site waits for, `on the front` on a held cell of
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
  if (state.buildings[key] !== undefined && levelIn(state.levels, key) >= TOP_LEVEL) out.push(`cell level ${TOP_LEVEL}`);
  const demon = demonAt(shell, state.map.cells, key);
  if (demon !== null) out.unshift('demon');
  const reading = demon === null ? null : demonReading(state, key);
  if (reading?.sleeps) out.push(reading.awake ? 'awake' : demon === 'vepar' ? 'asleep outside a breather' : `asleep · wakes within ${TUNING.demons.wakes}`);
  if (cell?.side === 'shell' && buerOf(shell, state.map.cells, key) > 1) out.push('a Buer beside it');
  const waits = siteWaits(state, key);
  if (waits !== null) out.push(waits.replace(/^Waits/, 'waits'));
  // A comb the second line doesn't read: on her ground, kept for the hive's return, or under a building.
  if (combOf(state, key) > 0 && (cell?.side !== 'hive' || state.buildings[key] !== undefined)) out.push(`comb level ${combOf(state, key)}`);
  const relic = reliquaryLine(state, key);
  if (relic !== null) out.push(relic.replace(/^Reliquary/, 'reliquary'));
  if (key !== HEART && cell?.side === 'hive' && hiveFront(state).includes(key)) {
    out.push('on the front');
    if (frontWalls(state).some((w) => w.key === key && !w.stands)) out.push('falls to the next husk');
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
 * their work a second beside the label, craft's levels with it (spec 05, Made
 * exact #343): `To level 3` · `120 / 600` · `2 builders · 2/s`, `Cell level 2
 * → 3` under a building, which has a level of its own. None at the top level.
 */
function levelLead(state: GameState, key: string): Lead | null {
  const level = levelIn(state.levels, key);
  if (level >= TOP_LEVEL) return null;
  const work = Math.floor(state.levels[key]?.work ?? 0);
  const need = TUNING.levels.work[level]!;
  const builders = buildersNow(state).filter((b) => b.key === key);
  return {
    label: state.buildings[key] === undefined ? `To level ${level + 1}` : `Cell level ${level} → ${level + 1}`,
    beside: builders.length > 0 ? `${count(builders.length, 'builder')} · ${perSecond(builders.reduce((n, b) => n + b.rate, 0))}` : null,
    value: `${work} / ${need}`,
    fill: Math.min(1, work / need),
  };
}

/** The Heart's lead: the hatching, bees an hour, the brood's levels with it (spec 05, Made exact #343), its bar the part of the next bee hatched: `Hatching` · `12/h`. */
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
const cellRate = (perSecond: number): string => (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2);

/**
 * A held cell's facts: its warmth (the Heart's is full, and unsaid), its
 * posted workers against its room, the honey they make, and on the front of a
 * shell that sends husks its walls, those standing full of what a cell holds
 * (#344; its wax is the map's to draw): `Warmth 0.61`, `Workers 7/7`, `Honey
 * 0.48/s`, `Walls 3/3`. At the Heart, the workers waiting for a post and the
 * nurses. A building whose next level the map does not have what it asks
 * leads with it (spec 04, Late buildings): `Level 4 · needs its cell at
 * level 3`.
 */
function heldFacts(state: GameState, key: string): Row[] {
  const post = posts(state)[key];
  const out: Row[] = [];
  const lacks = levelNeed(state, key);
  if (lacks !== null) out.push({ label: `Level ${lacks.level}`, value: lacks.need });
  if (key !== HEART) out.push({ label: 'Warmth', value: warmthAt(warmth(state), key).toFixed(2) });
  out.push({ label: 'Workers', value: `${post?.workers ?? 0}/${cellRoom(state, key)}` }, { label: 'Honey', value: `${cellRate(cellHoneyRate(state, key).toNumber())}/s` });
  if (post?.waiting) out.push({ label: 'Waiting', value: String(post.waiting) });
  if (post?.nurses) out.push({ label: 'Nurses', value: String(post.nurses) });
  const w = frontWalls(state).find((f) => f.key === key);
  if (w !== undefined) out.push({ label: 'Walls', value: `${w.full}/${w.holds}` });
  return out;
}

/** The talismans on a held cell (spec 07, Talismans; #428, #433): each planet's 1-point ones, a symbol for each, with what they do on its area together, then each dearer one, its symbol marked `²` or `³`, with its rule (`Talismans` · `♂♂ strike ×1.2 · ♂² soldiers strike two away`); null with none. */
function talismanRow(state: GameState, key: string): Row | null {
  const on = talismansAt(state, key);
  const charms = PLANETS.flatMap((p) => {
    const n = on.filter((t) => t.planet === p && t.points === 1).length;
    const ones = n === 0 ? [] : [`${PLANET_SYMBOL[p].repeat(n)} ${talismanEffect(state, p, n)}`];
    const dearer = ([2, 3] as const).filter((points) => on.some((t) => t.planet === p && t.points === points)).map((points) => `${PLANET_SYMBOL[p]}${points === 2 ? '²' : '³'} ${talismanRule(p, points)}`);
    return [...ones, ...dearer];
  });
  return charms.length === 0 ? null : { label: 'Talismans', value: charms.join(' · ') };
}

/** A count of seconds as `m:ss`, or `h:mm:ss` from an hour. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/**
 * A cell of hers' facts: the strike on it and when it falls, what it
 * recovers now, and the soldiers harrying it (#341): `Strike 21/s`, `falls in
 * 4:10` or `won’t fall`, `recovers 6.8/s`, `harried by 10`.
 */
function herFacts(state: GameState, key: string): Row[] {
  const recovers: Row = { label: 'recovers', value: perSecond(shellRecoveryOn(state, key)) };
  const out: Row[] = [];
  const strike = strikes(state)[key];
  if (strike !== undefined) {
    const steps = fallsIn(state.map.cells[key]!.hold.toNumber(), strike, shellRecoveryOn(state, key));
    out.push({ label: 'Strike', value: perSecond(strike) }, steps === null ? { label: 'won’t fall', value: '' } : { label: 'falls in', value: clock(steps) });
  }
  out.push(recovers);
  const plan = strikePlanOf(state);
  if (plan.lead === key && plan.harriers > 0) out.push({ label: 'harried by', value: String(plan.harriers) });
  return out;
}

/** What each kind gives at `level`, as its card's second line says it. */
const GIVES: Readonly<Record<BuildingKind, (level: number) => string>> = {
  nursery: (l) => `room for ${count(TUNING.nursery.room * l, 'nurse')}`,
  lodge: (l) => `room for ${count(TUNING.lodge.room * l, 'builder')}`,
  armoury: (l) => `room for ${count(TUNING.armoury.room * l, 'champion')}`,
  chandlery: (l) => `+${count(TUNING.chandlery.walls * l, 'wall')} on every cell`,
  nectary: () => `×${TUNING.nectary.honey} honey on deposits beside`,
};

/**
 * The second line, where it is the point of the cell: what a building gives
 * (`Gives` · `room for 3 nurses`); on a held deposit its comb (spec 04,
 * Combs and propolis: `Comb` · `level 2 · honey ×5 · next: 20 workers`); on the Heart the Queen powers held (spec
 * 06, The Inspector: `Queen powers` · `Fecund 2 · Temenos`, a power of one
 * level by its name alone); on her heart her alarm, on a shell that sends
 * husks (`Alarm` · `0 · a husk every 240 s · takes 100 wax`); on a struck
 * cell of hers each edge into it, warmest first, as soldiers striking across
 * it of those that may (`Edges` · `4 of 4 · 2 of 4`). Null elsewhere.
 */
function second(state: GameState, key: string): Row | null {
  const kind = state.buildings[key];
  if (kind !== undefined) return { label: 'Gives', value: GIVES[kind](buildingLevel(state.buildingLevels, key)) };
  if (heldDeposit(state, key)) return { label: 'Comb', value: combLine(state, key).replace(/^Comb · /, '') };
  if (key === HEART) {
    const { queen } = state;
    const powers = QUEEN_POWERS.filter((p) => queen[p] > 0);
    return powers.length === 0 ? null : { label: 'Queen powers', value: powers.map((p) => (MOST_LEVELS[p] === 1 ? POWER_NAMES[p] : `${POWER_NAMES[p]} ${queen[p]}`)).join(' · ') };
  }
  const a = key === heartOf(shellOf(state)) ? alarmReadout(state) : null;
  if (a !== null) return { label: 'Alarm', value: `${a.alarm} · a husk every ${Math.ceil(a.every)} s · takes ${a.takes} wax` };
  if (strikes(state)[key] === undefined) return null;
  const struck = strikePlanOf(state).front.find((c) => c.key === key);
  return struck ? { label: 'Edges', value: struck.edges.map((e) => `${e.soldiers} of ${e.may}`).join(' · ') } : null;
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
  const head = { title, note, under: under(state, key, title), ...(demon === null ? {} : { rule: DEMON_LINES[demon] }) };
  const side = sideOf(state, key);
  if (side === 'shell') return { ...head, lead: holdLead(state, key), facts: herFacts(state, key).slice(0, 4), more: second(state, key) };
  // Its talismans are the second line where nothing else is; else a fact after its warmth.
  const more = second(state, key);
  const charms = talismanRow(state, key);
  const facts = heldFacts(state, key);
  if (charms !== null && more !== null) facts.splice(key === HEART ? 0 : 1, 0, charms);
  return { ...head, lead: side === 'heart' ? hatchingLead(state) : levelLead(state, key), facts: facts.slice(0, 4), more: more ?? charms };
}

/** The Inspector's card for a cell as lines (`readoutLines`): everything it shows, in words. */
export const inspectorLines = (state: GameState, key: string): string[] => readoutLines(inspection(state, key));

/** A rate per second written per minute, as `perSecond` writes it (`0.2/min`, `12/min`, `0.07/min`). */
export const perMinute = (n: number): string => `${perSecond(n * 60).slice(0, -2)}/min`;

/**
 * The top strip's ledger and what left it for the panel (#368): the honey and
 * its rate, the bee count and its hatching rate (#407: per minute, null while
 * none hatches or the shell has fallen, `nextBee`), royal jelly once shown
 * (null before), and the front's word.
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
