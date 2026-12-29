/**
 * What is at work on a cell, as the Inspector's card reads it (`inspect.ts`):
 * the bees there by caste against their places (`crews`), the sum that says
 * whether a cell of the shell's falls (`sumOn`: strike and magic less what it
 * recovers), and a held cell's walls (`wallsOn`). Pure.
 */
import { buildersNow, fallsIn, frontWalls, fullShellHold, gatheringNow, HEART, isOpen, layingNow, posts, secondsAhead, shellOf, shellRecoveryOn, stoodOf, strikePlanOf, TUNING, unrestReadout, workerPlaces, type Between, type GameState } from '../engine/engine';
import { D, fmt } from '../engine/num';
import type { Mark } from './CasteMark';
import { fallSpan } from './format';

/** The bees of a caste at a cell: how many and the places there are for them (null: as many as are sent). */
export interface Crew {
  readonly caste: Mark;
  readonly name: string;
  readonly n: number;
  readonly places: number | null;
}

/** One term of the sum: what it is, its sign after the first, its number, and the caste that makes it. */
export interface Term {
  readonly label: string;
  readonly sign: '' | '+' | '−';
  readonly value: string;
  readonly caste: Mark | null;
}

/** What wears a cell of the shell's a second, term by term, what is left of it, and what comes of that: `falls in` `4:10`, or words alone. `idle` where no bee is at it, and the terms are what every place taken would do. */
export interface Sum {
  readonly terms: readonly Term[];
  readonly net: string;
  readonly comes: string;
  readonly time: string;
  readonly idle: boolean;
}

/** A held cell's walls: those whole of what it holds, the share laid of the one after them, and when that one stands. */
export interface Walls {
  readonly full: number;
  readonly holds: number;
  readonly part: number;
  readonly next: string | null;
}

/** The bees past the places of a crew. */
export const crowding = ({ n, places }: Crew): number => (places === null ? 0 : Math.max(0, n - places));

/** A crew as one line: `Workers · 4/4, 12 crowding`, `Nurses · 30`. */
export function crewLine(c: Crew): string {
  const over = crowding(c);
  const count = c.places === null ? fmt(D(c.n)) : `${c.n - over}/${c.places}${over > 0 ? `, ${fmt(D(over))} crowding` : ''}`;
  return `${c.name} · ${count}`;
}

/** The time until something is done: the seconds the map counts (`760 s`), and to the second where the map rounds, `40:12` or `1:07:30`. */
export function countdown(seconds: number): string {
  const whole = Math.ceil(seconds);
  const span = fallSpan(seconds);
  if (span.endsWith('s')) return span;
  const two = (n: number) => String(n).padStart(2, '0');
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60];
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** The shell's cell `key` as the two arms read it, on the front or deeper; undefined where neither reaches. */
const armsOn = (state: GameState, key: string) => {
  const { front, deep } = strikePlanOf(state);
  return front.find((c) => c.key === key) ?? deep.find((c) => c.key === key);
};

/** The bees at `key`: on a held cell its workers, its builders and its chandlers, and at the Heart its nurses the melissae and the scouts; on one of the shell's the two arms, where they reach, and the scouts that fly to it. */
export function crews(state: GameState, key: string): Crew[] {
  if (state.map.cells[key]?.side === 'hive') {
    const post = posts(state)[key];
    const built = buildersNow(state).find((b) => b.key === key)?.builders ?? 0;
    const more: readonly (readonly [Mark, string, number])[] = [['builder', 'Builders', built], ['chandler', 'Chandlers', post?.chandlers ?? 0], ['nurse', 'Nurses', post?.nurses ?? 0], ['melissa', 'Melissae', post?.melissae ?? 0], ['scout', 'Scouts', post?.scouts ?? 0]];
    return [
      { caste: 'worker', name: 'Workers', n: post?.workers ?? 0, places: workerPlaces(stoodOf(state), key) },
      ...more.filter(([, , n]) => n > 0).map(([caste, name, n]): Crew => ({ caste, name, n, places: null })),
    ];
  }
  const at = armsOn(state, key);
  const gathering = gatheringNow(state).find((g) => g.key === key);
  const scouts: Crew[] = gathering === undefined ? [] : [{ caste: 'scout', name: 'Scouts', n: Math.floor(gathering.scouts), places: TUNING.places.scouts }];
  if (at === undefined || at.barred || isOpen(state, key)) return scouts;
  const { edges, melissae } = at;
  const soldiers: Crew = { caste: 'soldier', name: 'Soldiers', n: edges.reduce((n, e) => n + e.soldiers, 0), places: edges.reduce((n, e) => n + e.places, 0) };
  const magic: Crew = { caste: 'melissa', name: 'Melissae', n: melissae, places: TUNING.places.melissae };
  return [...(edges.length > 0 ? [soldiers] : []), ...(state.hive.trained.melissae > 0 ? [magic] : []), ...scouts];
}

/** The places after the point that numbers up to `most` are summed to: none from a hundred, else one, and two below 1. */
const placesFor = (most: number): number => (most >= 100 ? 0 : most >= 1 ? 1 : 2);

/**
 * The sum on the shell's cell `key`: `Strike 21 + Magic 7.2 − Recovers 6.8 = 21.4/s`,
 * and what comes of it. Each number is rounded alike before they are
 * added, so what is read adds up. A cell of the front no bee is at reads what
 * every place taken would do there: whether it only waits for bees, or is
 * passed over, as they would wear it slower than it recovers (#483). Null on
 * one open, left alone past the thorns, or out of the two arms' reach.
 */
export function sumOn(state: GameState, key: string): Sum | null {
  const at = armsOn(state, key);
  if (at === undefined || at.barred || isOpen(state, key)) return null;
  const idle = at.strike + at.magic <= 0;
  if (idle && at.edges.length === 0) return null;
  const recovers = shellRecoveryOn(state, key);
  const worn: readonly (readonly [string, number, Mark | null])[] = idle
    ? [['Every place taken', at.full, null]]
    : ([['Strike', at.strike, 'soldier'], ['Magic', at.magic, 'melissa']] as const).filter(([, n]) => n > 0);
  const to = 10 ** placesFor(Math.max(recovers, ...worn.map(([, n]) => n)));
  const round = (n: number): number => Math.round(n * to) / to;
  const say = (n: number): string => {
    const size = Math.abs(n);
    const whole = Math.floor(size + 1e-9);
    const said = to === 1 || size >= 1e6 ? fmt(D(size)) : `${fmt(D(whole))}${size === whole ? '' : `.${(size - whole).toFixed(to === 10 ? 1 : 2).slice(2)}`}`;
    return n < 0 ? `−${said}` : said;
  };
  const all = worn.reduce((n, [, x]) => n + x, 0);
  const net = worn.reduce((n, [, x]) => n + round(x), 0) - round(recovers);
  const steps = fallsIn(state.map.cells[key]!.hold.toNumber(), all, recovers);
  const time = steps === null ? '' : countdown(secondsAhead(state, steps));
  return {
    terms: [...worn.map(([label, n, caste], i): Term => ({ label, sign: i === 0 ? '' : '+', value: say(round(n)), caste })), { label: 'Recovers', sign: '−', value: say(round(recovers)), caste: null }],
    net: `${say(round(net))}/s`,
    comes: idle ? (steps === null ? 'passed over' : 'waits · would fall in') : steps === null ? 'won’t fall' : 'falls in',
    time,
    idle,
  };
}

/** The sum as one line: `Strike 21 + Magic 7.2 − Recovers 6.8 = 21.4/s · falls in 4:10`. */
export const sumLine = (s: Sum): string => `${s.terms.map((t) => `${t.sign === '' ? '' : `${t.sign} `}${t.label} ${t.value}`).join(' ')} = ${s.net} · ${s.comes}${s.time === '' ? '' : ` ${s.time}`}`;

/** When a cell of the shell's worn less than it recovers has its whole hold again, `whole in 4:10`; null for one whole, or falling. */
export function mendsIn(state: GameState, key: string): string | null {
  if (isOpen(state, key)) return null;
  const at = armsOn(state, key);
  const gains = shellRecoveryOn(state, key) - (at === undefined ? 0 : at.strike + at.magic);
  const short = fullShellHold(shellOf(state), key).toNumber() - state.map.cells[key]!.hold.toNumber();
  return gains <= 0 || short < 1 ? null : `whole in ${countdown(secondsAhead(state, short / gains))}`;
}

/** The walls of `key`, on the front of a shell that sends husks, the one being laid run on between the hive's steps by `run`; null anywhere else. */
export function wallsOn(state: GameState, key: string, run: Between | null = null): Walls | null {
  const w = key === HEART ? undefined : frontWalls(state).find((f) => f.key === key);
  if (w === undefined) return null;
  const rate = layingNow(state).filter((l) => l.key === key).reduce((n, l) => n + l.rate, 0);
  const takes = unrestReadout(state)?.takes ?? 0;
  const laid = run?.walls(key) ?? w.full + (w.part ?? 0);
  const full = Math.min(w.holds, Math.floor(laid + 1e-9));
  const part = Math.max(0, laid - full);
  return { full, holds: w.holds, part, next: full >= w.holds || rate <= 0 ? null : `next in ${countdown(secondsAhead(state, ((1 - part) * takes) / rate))}` };
}

/** The walls as one line: `Walls · 2/3 · next in 40 s`. */
export const wallsLine = (w: Walls): string => [`Walls · ${w.full}/${w.holds}`, ...(w.next === null ? [] : [w.next])].join(' · ');
