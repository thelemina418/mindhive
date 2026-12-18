/**
 * The Inspector's readout for a clicked cell or planet (spec 02, Ledger and
 * Inspector; #323): a heading that leads with what it is
 * (`Deposit ×8 · Lilith’s · depth 4`), then label/value rows (`Hold` ·
 * `2 211 / 3 417 · recovers 6.8/s`).
 */
import { achievementReadout, alarmReadout, bees, frontWalls, buildingLevel, buildersNow, hatchingNow, cellHoneyRate, cellRoom, gather, grantName, isAllowance, habitById, levelIn, planetReadout, PLANET_SYMBOL, type Planet, depthOf, eliteAt, fallsIn, mendingOf, frontWord, fullShellHold, HEART, heartOf, honeyRate, inBivouac, MOST_LEVELS, posts, POWER_NAMES, QUEEN_POWERS, scattered, shellOf, shellRecoveryOn, showsJelly, showsNurses, siteLine, siteWaits, strikePlanOf, strikes, TOP_LEVEL, TUNING, warmth, warmthAt, type BuildingKind, type EliteKind, type GameState } from '../engine/engine';
import { fmt, fmtRate, perSecond } from '../engine/num';
import { levelList } from './format';

/** One of the Inspector's rows: its label (`Hold`) and its value (`2 211 / 3 417 · recovers 6.8/s`). */
export interface Row {
  readonly label: string;
  readonly value: string;
}

/** The Inspector's readout: its heading line, then its rows. */
export interface Readout {
  readonly head: string;
  readonly rows: readonly Row[];
}

/** A readout line split at its first ` · `: `Blessing · harvest ×1.09` is `Blessing` and `harvest ×1.09`. */
export const row = (line: string): Row => {
  const at = line.indexOf(' · ');
  return at < 0 ? { label: line, value: '' } : { label: line.slice(0, at), value: line.slice(at + 3) };
};

/** A row as one line, `label · value`: how tests and the pace report read it. */
export const rowLine = ({ label, value }: Row): string => (value === '' ? label : `${label} · ${value}`);

/** A readout as lines, the heading first. */
export const readoutLines = (r: Readout): string[] => [r.head, ...r.rows.map(rowLine)];

/** Whose a cell is: the hive's, the shell's (by her name). */
function whose(state: GameState, key: string): string {
  return state.map.cells[key]?.side === 'hive' ? 'the hive’s' : `${shellOf(state).name}’s`;
}

/**
 * A cell's heading, leading with what it is: one of the two hearts
 * (`The Heart · depth 0`, `Lilith’s heart · depth 17`), a deposit
 * (`Deposit ×8 · Lilith’s · depth 4`), or ground (`Ground · the hive’s · depth 1`).
 */
export function cellLine(state: GameState, key: string): string {
  const shell = shellOf(state);
  const depth = `depth ${depthOf(shell, key)}`;
  if (key === HEART) return `The Heart · ${depth}`;
  if (key === heartOf(shell)) return `${shell.name}’s heart · ${depth}`;
  const y = state.map.cells[key]?.yield ?? 1;
  return [y > 1 ? `Deposit ×${y}` : 'Ground', whose(state, key), depth].join(' · ');
}

/** `word` with its first letter capitalised: `Nectary`. */
const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** What each kind does, as its Inspector row says it, with its level where it has more than one. */
const BUILDING_LINES: Readonly<Record<BuildingKind, (level: number) => string>> = {
  nursery: (l) => `Nursery · level ${l} of ${TUNING.nursery.levels} · room for ${TUNING.nursery.room * l} nurses`,
  lodge: (l) => `Lodge · level ${l} of ${TUNING.lodge.levels} · room for ${TUNING.lodge.room * l} builders`,
  armoury: (l) => `Armoury · level ${l} of ${TUNING.armoury.levels} · room for ${TUNING.armoury.room * l} ${TUNING.armoury.room * l === 1 ? 'champion' : 'champions'}`,
  comb: () => `Comb · ×${TUNING.comb.yield} honey · +${TUNING.comb.workers} workers`,
  chandlery: (l) => `Chandlery · level ${l} of ${TUNING.chandlery.levels} · +${TUNING.chandlery.walls * l} ${TUNING.chandlery.walls * l === 1 ? 'wall' : 'walls'} on every cell`,
  nectary: () => `Nectary · ×${TUNING.nectary.honey} honey on deposits beside`,
};

/** The building on a cell and what it does (`Building` · `Nursery · level 1 of 3 · room for 3 nurses`), or the site marked there and its points (`Site` · `armoury · 1 point`, spec 04, Placement and sites), or null with neither. */
export function buildingRow(state: GameState, key: string): Row | null {
  const kind = state.buildings[key];
  if (kind !== undefined) return { label: 'Building', value: BUILDING_LINES[kind](buildingLevel(state.buildingLevels, key)) };
  const site = state.sites[key];
  return site === undefined ? null : row(siteLine(site));
}

/** Why a site waits (`Waits for` · `honey · 220 of 400`), or null. */
export function waitsRow(state: GameState, key: string): Row | null {
  const waits = siteWaits(state, key);
  return waits === null ? null : { label: 'Waits for', value: waits.replace(/^Waits for /, '') };
}

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Honey per second to the hundredth, truncated, for one cell's small rate: `0.48`. */
const cellRate = (perSecond: number): string => (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2);

/**
 * A held cell's workers row: its posted workers against its room and the
 * honey they make, and at the Heart the workers waiting for a post and the
 * nurses (`Workers` · `4 of 5 · 0.12 honey/s · 244 waiting · 2 nurses`).
 * Null for the shell's cells.
 */
export function workerRow(state: GameState, key: string): Row | null {
  if (state.map.cells[key]?.side !== 'hive') return null;
  const post = posts(state)[key];
  const parts = [`${post?.workers ?? 0} of ${cellRoom(state.levels, state.buildings, key)}`, `${cellRate(cellHoneyRate(state, key).toNumber())} honey/s`];
  if (post?.waiting) parts.push(`${post.waiting} waiting`);
  if (post?.nurses) parts.push(count(post.nurses, 'nurse'));
  return { label: 'Workers', value: parts.join(' · ') };
}

/**
 * A held cell's level and the work toward its next, with the builders on it
 * and their work a second, craft's levels with it (spec 02, The tended hive,
 * Seen on the map; spec 05, Made exact #343): `Level` · `1 · 120 / 600 ·
 * 2 builders · 2/s`, or `3` at the top. The Heart has none; null there and
 * on the shell's cells.
 */
export function levelRow(state: GameState, key: string): Row | null {
  if (key === HEART || state.map.cells[key]?.side !== 'hive') return null;
  const level = levelIn(state.levels, key);
  if (level >= TOP_LEVEL) return { label: 'Level', value: String(level) };
  const work = Math.floor(state.levels[key]?.work ?? 0);
  const builders = buildersNow(state).filter((b) => b.key === key);
  const at = builders.length > 0 ? [count(builders.length, 'builder'), perSecond(builders.reduce((n, b) => n + b.rate, 0))] : [];
  return { label: 'Level', value: [String(level), `${work} / ${TUNING.levels.work[level]}`, ...at].join(' · ') };
}

/** The hatching on the Heart during an attempt, bees an hour, the brood's levels with it (spec 05, Made exact #343): `Hatching` · `12/h`. Null elsewhere and in the bivouac. */
export function hatchingRow(state: GameState, key: string): Row | null {
  if (key !== HEART || inBivouac(state)) return null;
  return { label: 'Hatching', value: perSecond(3600 * hatchingNow(state)).replace(/\/s$/, '/h') };
}

/** A held cell's warmth, to two places (`Warmth` · `0.7`). Null on the shell's cells. */
export function warmthRow(state: GameState, key: string): Row | null {
  if (state.map.cells[key]?.side !== 'hive') return null;
  return { label: 'Warmth', value: warmthAt(warmth(state), key).toFixed(2) };
}

/**
 * A held cell of the front's walls, as the wax section reads them (#344):
 * those standing full of what a cell can hold, its wax, and whether it
 * stands her next husk (`Walls` · `3 of 3 · 300 wax · stands the next
 * husk`). Null off the front, on the Heart, and on a shell that sends no
 * husks.
 */
export function wallsRow(state: GameState, key: string): Row | null {
  const w = frontWalls(state).find((f) => f.key === key);
  if (w === undefined) return null;
  return { label: 'Walls', value: `${w.full} of ${w.holds} · ${Math.floor(w.wax)} wax · ${w.stands ? 'stands' : 'falls to'} the next husk` };
}

/** Whole seconds, as the wax section writes them. */
const seconds = (s: number): string => `${Math.ceil(s)} s`;

/**
 * Her alarm on her heart, and what its next step brings, as the wax section
 * reads them (`Her alarm` · `0 · a husk every 240 s · takes 100 wax`, `Next
 * step` · `1 · every 233 s · takes 106 wax`). None elsewhere, or on a shell
 * that sends no husks.
 */
export function alarmRows(state: GameState, key: string): Row[] {
  const a = key === heartOf(shellOf(state)) ? alarmReadout(state) : null;
  if (a === null) return [];
  return [
    { label: 'Her alarm', value: `${a.alarm} · a husk every ${seconds(a.every)} · takes ${a.takes} wax` },
    { label: 'Next step', value: `${a.alarm + 1} · every ${seconds(a.next.every)} · takes ${a.next.takes} wax` },
  ];
}

/** A count of seconds as `m:ss`, or `h:mm:ss` from an hour. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** A factor to two decimal places at most: `1.5`, `2.25`, `3.38`. */
const times = (x: number): string => String(Math.round(x * 100) / 100);

/**
 * A shell cell's hold against its full hold, and what it recovers now and
 * why (`Hold` · `2 211 / 3 417 · recovers 6.8/s`, and `· mending beside it`,
 * `· harried by 10`; #341). The hive's cells no longer recover or are pushed
 * back (#340): null for them.
 */
export function holdRow(state: GameState, key: string): Row | null {
  const cell = state.map.cells[key];
  if (cell?.side !== 'shell') return null;
  const shell = shellOf(state);
  const plan = inBivouac(state) ? null : strikePlanOf(state);
  const why = [mendingOf(shell, state.map.cells, key) > 1 ? 'mending beside it' : null, plan?.lead === key && plan.harriers > 0 ? `harried by ${plan.harriers}` : null].filter((w) => w !== null);
  return { label: 'Hold', value: [`${fmt(cell.hold)} / ${fmt(fullShellHold(shell, key))}`, `recovers ${perSecond(shellRecoveryOn(state, key))}`, ...why].join(' · ') };
}

/** The strike on a shell cell and when it falls: `Strike` · `21/s · falls in 4:10`, or `· won’t fall`. Null where nothing strikes. */
export function strikeRow(state: GameState, key: string): Row | null {
  const strike = strikes(state)[key];
  const cell = state.map.cells[key];
  if (!cell || strike === undefined) return null;
  const steps = fallsIn(cell.hold.toNumber(), strike, shellRecoveryOn(state, key));
  return { label: 'Strike', value: `${perSecond(strike)} · ${steps === null ? 'won’t fall' : `falls in ${clock(steps)}`}` };
}

/** What each elite kind does, as its row reads (spec 02, The tended hive, Elites). */
const ELITE_LINES: Readonly<Record<EliteKind, string>> = {
  stout: `holds ×${TUNING.elites.stout}`,
  close: `${TUNING.elites.close} soldiers an edge`,
  mending: `her cells beside it recover ×${TUNING.elites.mending}`,
};

/** A cell of hers that is an elite, its kind and what it does: `Elite · stout · holds ×1.5`. Null elsewhere. */
export function eliteRow(state: GameState, key: string): Row | null {
  const kind = eliteAt(shellOf(state), state.map.cells, key);
  return kind === null ? null : { label: 'Elite', value: `${kind} · ${ELITE_LINES[kind]}` };
}

/** Each edge into a front cell of hers, warmest first, as soldiers striking across it of those that may: `Edges · 4 of 4 · 2 of 4`. Null off the front. */
export function edgesRow(state: GameState, key: string): Row | null {
  const cell = strikePlanOf(state).front.find((c) => c.key === key);
  return cell ? { label: 'Edges', value: cell.edges.map((e) => `${e.soldiers} of ${e.may}`).join(' · ') } : null;
}

/**
 * The Queen powers held, read-only, on the Heart during an attempt (spec 06,
 * The Inspector): `Queen powers · Fecund 2 · Temenos`, a power of one level
 * by its name alone. Null elsewhere, in the bivouac, and with none held.
 */
export function queenRow(state: GameState, key: string): Row | null {
  if (key !== HEART || inBivouac(state)) return null;
  const { queen } = state;
  const powers = QUEEN_POWERS.filter((p) => queen[p] > 0);
  if (powers.length === 0) return null;
  return { label: 'Queen powers', value: powers.map((p) => (MOST_LEVELS[p] === 1 ? POWER_NAMES[p] : `${POWER_NAMES[p]} ${queen[p]}`)).join(' · ') };
}

/**
 * The achievements held, on the Heart during an attempt, beside the Queen
 * powers (spec 08): `Achievements · Transitus · Votum`, every one by name in
 * `TUNING.achievements`' order, however many are held (eight at most). Null
 * elsewhere, in the bivouac, and with none held.
 */
export function achievementsRow(state: GameState, key: string): Row | null {
  if (key !== HEART || inBivouac(state)) return null;
  const held = achievementReadout(state);
  return held.length === 0 ? null : { label: 'Achievements', value: held.map((a) => a.name).join(' · ') };
}

/**
 * Choronzon's rule (spec 08): `Rally marker · scattered by Choronzon` on
 * every cell during her attempt, and on her heart in the bivouac. Null elsewhere.
 */
export function scatteredRow(state: GameState, key: string): Row | null {
  if (!scattered(state) || (inBivouac(state) && key !== heartOf(shellOf(state)))) return null;
  return { label: 'Rally marker', value: 'scattered by Choronzon' };
}

const present = (r: Row | null): r is Row => r !== null;

/**
 * The Inspector's readout for a cell (#323; #348): the heading, what the
 * cell is and whose, then its rows: a held cell's level, warmth and workers,
 * and on the front its walls, its building or site and why a site waits, a
 * shell cell's hold, the strike on it and its edges, and on her heart her
 * alarm and its next step. A held cell shows no hold or strike, a shell cell no building but a
 * site; the Heart (never built on, and with no level) adds the Queen powers and achievements held. On Choronzon each
 * ends with her rule (`scatteredRow`). In the bivouac, the heading and a
 * shell cell's hold, and her rule on her heart.
 */
export const inspection = (state: GameState, key: string): Readout => ({
  head: cellLine(state, key),
  rows: inBivouac(state)
    ? // In the bivouac the map is the chosen shell's ground, with no bees on it: a shell cell's hold.
      [state.map.cells[key]?.side === 'shell' ? holdRow(state, key) : null, eliteRow(state, key), scatteredRow(state, key)].filter(present)
    : [
        levelRow(state, key),
        warmthRow(state, key),
        workerRow(state, key),
        wallsRow(state, key),
        hatchingRow(state, key),
        buildingRow(state, key),
        waitsRow(state, key),
        holdRow(state, key),
        eliteRow(state, key),
        strikeRow(state, key),
        edgesRow(state, key),
        ...alarmRows(state, key),
        queenRow(state, key),
        achievementsRow(state, key),
        scatteredRow(state, key),
      ].filter(present),
});

/** The Inspector's readout for a cell as lines, `label · value` (`inspection`). */
export const inspectorLines = (state: GameState, key: string): string[] => readoutLines(inspection(state, key));

/**
 * A planet's readout (spec 07, The Inspector): its level and the hours to
 * the next as the heading (`☉ Sun · level 3 · 3 h to 4`), then its habit, its
 * blessing (`Blessing · harvest ×1.09`), the kinds and caste its levels have
 * granted (`Nectary · from level 2`), the allowance they have granted and from
 * which (`Allowance · +1 · from level 3`), and its next grant (`Next · level 6 · allowance +1`).
 */
export function planetInspection(state: GameState, planet: Planet): Readout {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const toNext = Math.ceil(p.toNext * 10 - 1e-9) / 10;
  const habit = habitById(state, p.habit)?.name;
  const { allowance } = gather(p.granted);
  const held = TUNING.options.filter((o) => o.planet === planet && o.level <= p.level);
  const from = levelList(held.filter((o) => isAllowance(o.grant)).map((o) => o.level));
  const kinds = held.flatMap((o) => (isAllowance(o.grant) ? [] : [{ label: capitalise(grantName(o.grant)), value: `from level ${o.level}` }]));
  return {
    head: `${PLANET_SYMBOL[planet]} ${planet} · level ${p.level} · ${toNext} h to ${p.level + 1}`,
    rows: [
      ...(habit === undefined ? [] : [{ label: 'Habit', value: habit }]),
      ...(p.blessing === null ? [] : [{ label: 'Blessing', value: `${p.blessing.effect} ×${times(p.blessing.factor)}` }]),
      ...kinds,
      ...(allowance > 0 ? [{ label: 'Allowance', value: `+${allowance} · from ${from}` }] : []),
      ...(p.next ? [{ label: 'Next', value: `level ${p.next.level} · ${grantName(p.next.grant)}` }] : []),
    ],
  };
}

/** A planet's readout as lines (`planetInspection`). */
export const planetLines = (state: GameState, planet: Planet): string[] => readoutLines(planetInspection(state, planet));

/** The ledger's lines: honey and its rate, the bees by caste (nurses once the hive has room for them), royal jelly once shown (null before), then the front's word. */
export function ledgerLines(state: GameState): { honey: string; bees: string; jelly: string | null; front: string } {
  const b = bees(state);
  return {
    honey: `${fmt(state.honey)} · +${fmtRate(honeyRate(state))}/s`,
    bees: [b.total, count(b.workers, 'worker'), count(b.builders, 'builder'), count(b.soldiers, 'soldier'), ...(showsNurses(state) ? [count(b.nurses, 'nurse')] : [])].join(' · '),
    jelly: showsJelly(state) ? fmt(state.jelly) : null,
    front: frontWord(state),
  };
}
