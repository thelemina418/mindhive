/** The Inspector's lines for a clicked cell (spec 02, Ledger and Inspector). */
import { achievementReadout, bees, cellHoneyRate, gather, grantName, holdsNurses, isAllowance, habitById, planetReadout, PLANET_SYMBOL, type Planet, depthOf, fallsIn, fortRecovery, front, frontWord, fullShellHold, HEART, heartOf, hiveFront, honeyRate, inBivouac, judged, neighbours, MOST_LEVELS, posts, POWER_NAMES, press, pushedOn, QUEEN_POWERS, recoveryOn, scattered, shellOf, shellRecoveryOn, showsJelly, siteLine, siteWaits, strengthFactor, strikes, TUNING, type BuildingKind, type GameState } from '../engine/engine';
import { fmt, fmtRate, perSecond } from '../engine/num';
import { levelList } from './format';

/** Whose a cell is: the hive's, the shell's (by its name), or one of the two hearts. */
function sideName(state: GameState, key: string): string {
  const shell = shellOf(state);
  if (key === HEART) return 'The Heart';
  if (key === heartOf(shell)) return `${shell.name}’s heart`;
  return state.map.cells[key]?.side === 'hive' ? 'The hive' : shell.name;
}

/** A cell's first line: side · depth · deposit, the deposit left out of a ×1 cell. */
export function cellLine(state: GameState, key: string): string {
  const y = state.map.cells[key]?.yield ?? 1;
  return [sideName(state, key), `depth ${depthOf(shellOf(state), key)}`, ...(y > 1 ? [`deposit ×${y}`] : [])].join(' · ');
}

/** `word` with its first letter capitalised: `Spur`. */
const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** What each kind does, as its Inspector line says it. */
const BUILDING_LINES: Readonly<Record<BuildingKind, () => string>> = {
  comb: () => `Comb · ×${TUNING.comb.yield} honey · +${TUNING.comb.workers} workers`,
  fort: () => `Fort · recovers ×${TUNING.fort.recovery} here and beside`,
  spur: () => `Spur · strike ×${TUNING.spur.strike} beside`,
  nectary: () => `Nectary · ×${TUNING.nectary.honey} honey on deposits beside`,
};

/** The building on a cell and what it does (`Comb · ×3 honey · +2 workers`), or the site marked there and its cost (`Site · fort · 400 honey · 2 points`, spec 04, Placement and sites), or null with neither. */
export function buildingLine(state: GameState, key: string): string | null {
  const kind = state.buildings[key];
  if (kind !== undefined) return BUILDING_LINES[kind]();
  const site = state.sites[key];
  return site === undefined ? null : siteLine(state, site);
}

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Honey per second to the hundredth, truncated, for one cell's small rate: `0.48`. */
const cellRate = (perSecond: number): string => (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2);

/**
 * A held cell's workers line: its posted workers and the honey they make,
 * and at the Heart the workers waiting for a post and the nurses. Null for the shell's cells.
 */
export function workerLine(state: GameState, key: string): string | null {
  if (state.map.cells[key]?.side !== 'hive') return null;
  const post = posts(state)[key];
  const parts = [count(post?.workers ?? 0, 'worker'), `${cellRate(cellHoneyRate(state, key).toNumber())} honey/s`];
  if (post?.waiting) parts.push(`${post.waiting} waiting`);
  if (post?.nurses) parts.push(count(post.nurses, 'nurse'));
  return parts.join(' · ');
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
 * (`Hold 2 211 / 3 417 · recovers 6.8/s`); a hive cell's on the front, the
 * push back on it and its recovery (`Hold 100 · pressed 0.9/s · recovers 1.1/s`),
 * with what a fort beside it gives (`· fort ×4`) and the hive's wax (`· wax ×2.25`).
 * Null for the hive's cells off the front.
 */
export function holdLine(state: GameState, key: string): string | null {
  const cell = state.map.cells[key];
  if (cell?.side === 'shell') return `Hold ${fmt(cell.hold)} / ${fmt(fullShellHold(shellOf(state), key))} · recovers ${perSecond(shellRecoveryOn(state, key))}`;
  const hive = hiveFront(state);
  if (!cell || !hive.includes(key)) return null;
  const fort = fortRecovery(shellOf(state), state.buildings, key);
  const wax = strengthFactor(state.strength, 'wax');
  return `Hold ${fmt(cell.hold)} · pressed ${perSecond(pushedOn(shellOf(state), state.map.cells, key))} · recovers ${perSecond(recoveryOn(state, key))}${fort > 1 ? ` · fort ×${fort}` : ''}${wax > 1 ? ` · wax ×${times(wax)}` : ''}`;
}

/**
 * The strike on a shell cell and when it falls: `Struck 21/s · falls in 4:10`,
 * or `· won’t fall`. A front cell the soldiers won't strike because the hive
 * couldn't hold it says so: `Not struck · would fall back (pressed 2.4/s,
 * recovers 1.1/s)`. Null otherwise.
 */
export function strikeLine(state: GameState, key: string): string | null {
  const strike = strikes(state)[key];
  const cell = state.map.cells[key];
  if (!cell) return null;
  if (strike === undefined) {
    if (!front(state).includes(key)) return null;
    const j = judged(state, key);
    return j.holdable ? null : `Not struck · would fall back (pressed ${perSecond(j.pressed)}, recovers ${perSecond(j.recovers)})`;
  }
  const steps = fallsIn(cell.hold.toNumber(), strike, shellRecoveryOn(state, key));
  return `Struck ${perSecond(strike)} · ${steps === null ? 'won’t fall' : `falls in ${clock(steps)}`}`;
}

/** A shell cell's push back on each hive cell beside it: `Presses 1.2/s on the hive beside it`. Null off the front. */
export function pressLine(state: GameState, key: string): string | null {
  const cells = state.map.cells;
  const shell = shellOf(state);
  if (cells[key]?.side !== 'shell' || !neighbours(shell, key).some((n) => cells[n]?.side === 'hive')) return null;
  return `Presses ${perSecond(press(shell, key))} on the hive beside it`;
}

/**
 * The Queen powers held, read-only, on the Heart during an attempt (spec 06,
 * The Inspector): `Queen powers · Fecund 2 · Temenos`, a power of one level
 * by its name alone. Null elsewhere, in the bivouac, and with none held.
 */
export function queenLine(state: GameState, key: string): string | null {
  if (key !== HEART || inBivouac(state)) return null;
  const { queen } = state;
  const powers = QUEEN_POWERS.filter((p) => queen[p] > 0);
  if (powers.length === 0) return null;
  return ['Queen powers', ...powers.map((p) => (MOST_LEVELS[p] === 1 ? POWER_NAMES[p] : `${POWER_NAMES[p]} ${queen[p]}`))].join(' · ');
}

/**
 * The achievements held, on the Heart during an attempt, beside the Queen
 * powers (spec 08): `Achievements · Transitus · Votum`, every one by name in
 * `TUNING.achievements`' order, however many are held (eight at most). Null
 * elsewhere, in the bivouac, and with none held.
 */
export function achievementsLine(state: GameState, key: string): string | null {
  if (key !== HEART || inBivouac(state)) return null;
  const held = achievementReadout(state);
  return held.length === 0 ? null : ['Achievements', ...held.map((a) => a.name)].join(' · ');
}

/**
 * Choronzon's rule (spec 08): `Rally marker · scattered by Choronzon` on
 * every cell during her attempt, and on her heart in the bivouac. Null elsewhere.
 */
export function scatteredLine(state: GameState, key: string): string | null {
  if (!scattered(state) || (inBivouac(state) && key !== heartOf(shellOf(state)))) return null;
  return 'Rally marker · scattered by Choronzon';
}

/**
 * The Inspector's lines for a cell: who and where, its building or site and
 * why a site waits, then its workers, its hold, the strike on it and its
 * push back. A held cell shows no strike or push back, a shell cell no
 * building but a site; the Heart (never built on) adds the Queen powers and achievements held. On
 * Choronzon each ends with her rule (`scatteredLine`).
 * In the bivouac, the first and a shell cell's hold, and her rule on her heart.
 */
export const inspectorLines = (state: GameState, key: string): string[] =>
  // In the bivouac the map is the chosen shell's ground, with no bees on it: who and where, and a shell cell's hold.
  inBivouac(state)
    ? [cellLine(state, key), state.map.cells[key]?.side === 'shell' ? holdLine(state, key) : null, scatteredLine(state, key)].filter((l): l is string => l !== null)
    : [cellLine(state, key), buildingLine(state, key), siteWaits(state, key), workerLine(state, key), holdLine(state, key), strikeLine(state, key), pressLine(state, key), queenLine(state, key), achievementsLine(state, key), scatteredLine(state, key)].filter((l): l is string => l !== null);

/**
 * A planet's Inspector lines (spec 07, The Inspector): its level and the
 * hours to the next (`☉ Sun · level 3 · 3 h to 4`), its habit, its
 * blessing (`Blessing · harvest ×1.09`), the
 * kinds and caste its levels have granted (`Spur · from level 1`), the allowance
 * they have granted and from which (`Allowance +1 · from level 3`), and its next grant (`Next · level 6 · allowance +1`).
 */
export function planetLines(state: GameState, planet: Planet): string[] {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const toNext = Math.ceil(p.toNext * 10 - 1e-9) / 10;
  const habit = habitById(state, p.habit)?.name;
  const { allowance } = gather(p.granted);
  const held = TUNING.options.filter((o) => o.planet === planet && o.level <= p.level);
  const from = levelList(held.filter((o) => isAllowance(o.grant)).map((o) => o.level));
  const kinds = held.flatMap((o) => (isAllowance(o.grant) ? [] : [`${capitalise(grantName(o.grant))} · from level ${o.level}`]));
  return [
    `${PLANET_SYMBOL[planet]} ${planet} · level ${p.level} · ${toNext} h to ${p.level + 1}`,
    ...(habit === undefined ? [] : [`Habit · ${habit}`]),
    `Blessing · ${p.blessing.effect} ×${times(p.blessing.factor)}`,
    ...kinds,
    ...(allowance > 0 ? [`Allowance +${allowance} · from ${from}`] : []),
    ...(p.next ? [`Next · level ${p.next.level} · ${grantName(p.next.grant)}`] : []),
  ];
}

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
