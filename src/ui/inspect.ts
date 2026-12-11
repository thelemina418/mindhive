/**
 * The Inspector's readout for a clicked cell or planet (spec 02, Ledger and
 * Inspector; #323): a heading that leads with what it is
 * (`Deposit ×8 · Lilith’s · depth 4`), then label/value rows (`Hold` ·
 * `2 211 / 3 417 · recovers 6.8/s`).
 */
import { achievementReadout, bees, cellHoneyRate, gather, grantName, holdsNurses, isAllowance, habitById, planetReadout, PLANET_SYMBOL, type Planet, depthOf, fallsIn, fortRecovery, front, frontWord, fullShellHold, HEART, heartOf, hiveFront, honeyRate, inBivouac, judged, neighbours, MOST_LEVELS, posts, POWER_NAMES, press, pushedOn, QUEEN_POWERS, recoveryOn, scattered, shellOf, shellRecoveryOn, showsJelly, siteLine, siteWaits, strengthFactor, strikes, TUNING, type BuildingKind, type GameState } from '../engine/engine';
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

/** `word` with its first letter capitalised: `Spur`. */
const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** What each kind does, as its Inspector row says it. */
const BUILDING_LINES: Readonly<Record<BuildingKind, () => string>> = {
  comb: () => `Comb · ×${TUNING.comb.yield} honey · +${TUNING.comb.workers} workers`,
  fort: () => `Fort · recovers ×${TUNING.fort.recovery} here and beside`,
  spur: () => `Spur · strike ×${TUNING.spur.strike} beside`,
  nectary: () => `Nectary · ×${TUNING.nectary.honey} honey on deposits beside`,
};

/** The building on a cell and what it does (`Building` · `Comb · ×3 honey · +2 workers`), or the site marked there and its cost (`Site` · `fort · 400 honey · 2 points`, spec 04, Placement and sites), or null with neither. */
export function buildingRow(state: GameState, key: string): Row | null {
  const kind = state.buildings[key];
  if (kind !== undefined) return { label: 'Building', value: BUILDING_LINES[kind]() };
  const site = state.sites[key];
  return site === undefined ? null : row(siteLine(state, site));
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
 * A held cell's workers row: its posted workers and the honey they make,
 * and at the Heart the workers waiting for a post and the nurses
 * (`Workers` · `4 · 0.12 honey/s · 244 waiting · 2 nurses`). Null for the shell's cells.
 */
export function workerRow(state: GameState, key: string): Row | null {
  if (state.map.cells[key]?.side !== 'hive') return null;
  const post = posts(state)[key];
  const parts = [String(post?.workers ?? 0), `${cellRate(cellHoneyRate(state, key).toNumber())} honey/s`];
  if (post?.waiting) parts.push(`${post.waiting} waiting`);
  if (post?.nurses) parts.push(count(post.nurses, 'nurse'));
  return { label: 'Workers', value: parts.join(' · ') };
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
 * A cell's hold: a shell cell's against its full hold, and its recovery
 * (`Hold` · `2 211 / 3 417 · recovers 6.8/s`); a hive cell's on the front, the
 * push back on it and its recovery (`100 · pressed 0.9/s · recovers 1.1/s`),
 * with what a fort beside it gives (`· fort ×4`) and the hive's wax (`· wax ×2.25`).
 * Null for the hive's cells off the front.
 */
export function holdRow(state: GameState, key: string): Row | null {
  const cell = state.map.cells[key];
  if (cell?.side === 'shell') return { label: 'Hold', value: `${fmt(cell.hold)} / ${fmt(fullShellHold(shellOf(state), key))} · recovers ${perSecond(shellRecoveryOn(state, key))}` };
  const hive = hiveFront(state);
  if (!cell || !hive.includes(key)) return null;
  const fort = fortRecovery(shellOf(state), state.buildings, key);
  const wax = strengthFactor(state.strength, 'wax');
  return { label: 'Hold', value: `${fmt(cell.hold)} · pressed ${perSecond(pushedOn(shellOf(state), state.map.cells, key))} · recovers ${perSecond(recoveryOn(state, key))}${fort > 1 ? ` · fort ×${fort}` : ''}${wax > 1 ? ` · wax ×${times(wax)}` : ''}` };
}

/**
 * The strike on a shell cell and when it falls: `Strike` · `21/s · falls in 4:10`,
 * or `· won’t fall`. A front cell the soldiers won't strike because the hive
 * couldn't hold it says so: `none · would fall back (pressed 2.4/s,
 * recovers 1.1/s)`. Null otherwise.
 */
export function strikeRow(state: GameState, key: string): Row | null {
  const strike = strikes(state)[key];
  const cell = state.map.cells[key];
  if (!cell) return null;
  if (strike === undefined) {
    if (!front(state).includes(key)) return null;
    const j = judged(state, key);
    return j.holdable ? null : { label: 'Strike', value: `none · would fall back (pressed ${perSecond(j.pressed)}, recovers ${perSecond(j.recovers)})` };
  }
  const steps = fallsIn(cell.hold.toNumber(), strike, shellRecoveryOn(state, key));
  return { label: 'Strike', value: `${perSecond(strike)} · ${steps === null ? 'won’t fall' : `falls in ${clock(steps)}`}` };
}

/** A shell cell's push back on each hive cell beside it: `Push back` · `1.2/s on the hive beside it`. Null off the front. */
export function pressRow(state: GameState, key: string): Row | null {
  const cells = state.map.cells;
  const shell = shellOf(state);
  if (cells[key]?.side !== 'shell' || !neighbours(shell, key).some((n) => cells[n]?.side === 'hive')) return null;
  return { label: 'Push back', value: `${perSecond(press(shell, key))} on the hive beside it` };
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
 * The Inspector's readout for a cell (#323): the heading, what the cell is
 * and whose, then its rows: its workers, its building or site and why a site
 * waits, its hold, the strike on it and its push back. A held cell shows no
 * strike or push back, a shell cell no building but a site; the Heart (never
 * built on) adds the Queen powers and achievements held. On Choronzon each
 * ends with her rule (`scatteredRow`). In the bivouac, the heading and a
 * shell cell's hold, and her rule on her heart.
 */
export const inspection = (state: GameState, key: string): Readout => ({
  head: cellLine(state, key),
  rows: inBivouac(state)
    ? // In the bivouac the map is the chosen shell's ground, with no bees on it: a shell cell's hold.
      [state.map.cells[key]?.side === 'shell' ? holdRow(state, key) : null, scatteredRow(state, key)].filter(present)
    : [workerRow(state, key), buildingRow(state, key), waitsRow(state, key), holdRow(state, key), strikeRow(state, key), pressRow(state, key), queenRow(state, key), achievementsRow(state, key), scatteredRow(state, key)].filter(present),
});

/** The Inspector's readout for a cell as lines, `label · value` (`inspection`). */
export const inspectorLines = (state: GameState, key: string): string[] => readoutLines(inspection(state, key));

/**
 * A planet's readout (spec 07, The Inspector): its level and the hours to
 * the next as the heading (`☉ Sun · level 3 · 3 h to 4`), then its habit, its
 * blessing (`Blessing · harvest ×1.09`), the kinds and caste its levels have
 * granted (`Spur · from level 1`), the allowance they have granted and from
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
      { label: 'Blessing', value: `${p.blessing.effect} ×${times(p.blessing.factor)}` },
      ...kinds,
      ...(allowance > 0 ? [{ label: 'Allowance', value: `+${allowance} · from ${from}` }] : []),
      ...(p.next ? [{ label: 'Next', value: `level ${p.next.level} · ${grantName(p.next.grant)}` }] : []),
    ],
  };
}

/** A planet's readout as lines (`planetInspection`). */
export const planetLines = (state: GameState, planet: Planet): string[] => readoutLines(planetInspection(state, planet));

/** The ledger's lines: honey and its rate, the bees by caste (nurses once ♃ grants them), royal jelly once shown (null before), then the front's word. */
export function ledgerLines(state: GameState): { honey: string; bees: string; jelly: string | null; front: string } {
  const b = bees(state);
  return {
    honey: `${fmt(state.honey)} · +${fmtRate(honeyRate(state))}/s`,
    bees: [b.total, count(b.workers, 'worker'), count(b.soldiers, 'soldier'), ...(holdsNurses(state) ? [count(b.nurses, 'nurse')] : [])].join(' · '),
    jelly: showsJelly(state) ? fmt(state.jelly) : null,
    front: frontWord(state),
  };
}
