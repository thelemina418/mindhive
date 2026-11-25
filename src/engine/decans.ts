/**
 * The decans (07-citrinitas.md, Decans): the second honey row, 36 decans,
 * three per sign, each ruled by a planet in the Chaldean order. A sign's three
 * are revealed once it reaches level 10 in Citrinitas, and kept for good;
 * their levels are bought with honey like signs and cleared by a swarm. Each
 * acts only on routes through its shape, a layout condition (`shapes.ts`).
 * The catalogue and the queries over a state's decan levels. Pure.
 */
import { gte, mul, pow, sub, ZERO, type Num } from './num';
import { PLANET_SYMBOL, type Planet } from './hive';
import { TUNING } from './catalogue';
import { arcOf } from './arc';
import { affordLevels } from './geometric';
import { SIGNS } from './zodiac';
import type { BuiltArc } from './catalogue';
import type { Decan, DecanLevels, GameState, Sign } from './state';

/** The shapes a decan asks of its ruler's glyphs: three in a straight line, three mutually adjacent, or six around one cell. */
export type Shape = 'line' | 'triangle' | 'ring';

export interface DecanInfo {
  readonly decan: Decan;
  readonly sign: Sign;
  /** I, II or III: its ten degrees within the sign. */
  readonly numeral: 'I' | 'II' | 'III';
  /** The planet whose glyphs must form its shape, and whose qi it multiplies. */
  readonly ruler: Planet;
  readonly shape: Shape;
  /** Its one effect line, its number taken from TUNING. */
  readonly line: string;
}

/** The planets in Chaldean order, slowest first; the decans run through it from ♂ at ♈ I. */
const CHALDEAN: readonly Planet[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];

const NUMERALS = ['I', 'II', 'III'] as const;

/**
 * Each decan's shape: a ring only for ☉, ☽ and ♀, whose allowance runs
 * largest; lines and triangles for ♂, ♃, ♄ and ☿, whose glyphs are fewer
 * (♈–♋ chosen in #24, ♌–♓ in #25; mechanics-citrinitas.md).
 */
const SHAPES: Readonly<Record<Sign, readonly Shape[]>> = {
  Aries: ['line', 'triangle', 'ring'],
  Taurus: ['line', 'triangle', 'line'],
  Gemini: ['line', 'triangle', 'ring'],
  Cancer: ['line', 'triangle', 'ring'],
  Leo: ['line', 'triangle', 'line'],
  Virgo: ['triangle', 'ring', 'line'],
  Libra: ['ring', 'triangle', 'line'],
  Scorpio: ['triangle', 'ring', 'triangle'],
  Sagittarius: ['triangle', 'triangle', 'line'],
  Capricorn: ['triangle', 'line', 'ring'],
  Aquarius: ['ring', 'triangle', 'ring'],
  Pisces: ['triangle', 'line', 'triangle'],
};

/** What each shape asks for, in an effect line. */
const SHAPE_WORDS: Record<Shape, (symbol: string) => string> = {
  line: (p) => `three ${p} in a line`,
  triangle: (p) => `three ${p} in a triangle`,
  ring: (p) => `six ${p} ringing a cell`,
};

/** `decan`'s effect line: `Routes through three ♂ in a line: ♂ qi +20% a level`. */
const lineOf = (decan: Decan, ruler: Planet, shape: Shape): string => {
  const p = PLANET_SYMBOL[ruler];
  return `Routes through ${SHAPE_WORDS[shape](p)}: ${p} qi +${Math.round(TUNING.decans[decan].bonus * 100)}% a level`;
};

/** The 36 decans, in zodiac order: ♈ I, ♈ II, ♈ III, ♉ I… */
export const DECANS: readonly DecanInfo[] = SIGNS.flatMap((s, i) =>
  NUMERALS.map((numeral, n): DecanInfo => {
    const decan: Decan = `${s.name} ${numeral}`;
    const ruler = CHALDEAN[(2 + 3 * i + n) % 7]!;
    const shape = SHAPES[s.name][n]!;
    return { decan, sign: s.name, numeral, ruler, shape, line: lineOf(decan, ruler, shape) };
  }),
);

/** Whether `x` names one of the 36 decans. */
export const isDecan = (x: unknown): x is Decan => DECANS.some((d) => d.decan === x);

/** `decan`'s catalogue entry. */
export const decanInfo = (decan: Decan): DecanInfo => DECANS.find((d) => d.decan === decan)!;

/** `decan`'s level, 0 when absent. */
export const decanLevel = (decans: DecanLevels, decan: Decan): number => decans[decan] ?? 0;

/** The cost of `decan`'s next level: base × growth^level. */
export function decanCost(state: Pick<GameState, 'decans'>, decan: Decan): Num {
  const { base, growth } = TUNING.decans[decan];
  return mul(base, pow(growth, decanLevel(state.decans, decan)));
}

/** The cost of the k-th next level of `decan`, from its current level up. */
const levelCost = (state: Pick<GameState, 'decans'>, decan: Decan) => (k: number): Num =>
  decanCost({ decans: { [decan]: decanLevel(state.decans, decan) + k } }, decan);

type Buying = Pick<GameState, 'decans' | 'revealedDecans' | 'honey'>;

/** Whether `decan` is revealed and its next level affordable now. */
export const decanAffordable = (state: Buying, decan: Decan): boolean =>
  state.revealedDecans.includes(decan) && gte(state.honey, decanCost(state, decan));

/**
 * How many levels of `decan` honey covers now, and their total cost: zero
 * levels, costing zero, for one not revealed. After paying `cost` honey is
 * below the next level's cost.
 */
export function decanMaxBuy(state: Buying, decan: Decan): { count: number; cost: Num } {
  if (!state.revealedDecans.includes(decan)) return { count: 0, cost: ZERO };
  const { count, left } = affordLevels(state.honey, TUNING.decans[decan].growth, levelCost(state, decan));
  return { count, cost: sub(state.honey, left) };
}

/**
 * Buys one level of `decan`, spending exactly its cost, or with `max` as many
 * as honey covers (`decanMaxBuy`). Refused outside tending, with an honesty
 * report owed, on a decan not revealed, or when honey is short: the very same
 * state comes back.
 */
export function buyDecan(state: GameState, decan: Decan, max = false): GameState {
  if (state.session.mode !== 'tending' || state.honesty || !decanAffordable(state, decan)) return state;
  const cost = decanCost(state, decan);
  const { count, left } = max ? affordLevels(state.honey, TUNING.decans[decan].growth, levelCost(state, decan)) : { count: 1, left: sub(state.honey, cost) };
  return { ...state, honey: left, decans: { ...state.decans, [decan]: decanLevel(state.decans, decan) + count } };
}

/** The share `decan` adds to its ruler's factor on a route through its shape: bonus × level, linear in the level (ADR 0004). */
export const decanEffect = (decans: DecanLevels, decan: Decan): number => TUNING.decans[decan].bonus * decanLevel(decans, decan);

/** The arcs in which a sign at level 10 reveals its decans. */
const REVEALING: readonly BuiltArc[] = ['Citrinitas'];

/** The sign level that reveals a sign's three decans. */
export const REVEAL_LEVEL = 10;

/**
 * `state` with the decans of every sign at level 10 or more revealed, in an
 * arc that reveals them, appended in zodiac order. Revealed decans are never
 * taken back. The very same state when nothing is new.
 */
export function revealDecans(state: GameState): GameState {
  if (!REVEALING.includes(arcOf(state))) return state;
  const fresh = DECANS.filter((d) => (state.zodiac[d.sign] ?? 0) >= REVEAL_LEVEL && !state.revealedDecans.includes(d.decan));
  if (fresh.length === 0) return state;
  return { ...state, revealedDecans: [...state.revealedDecans, ...fresh.map((d) => d.decan)] };
}
