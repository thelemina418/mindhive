/**
 * The element levels (spec 19, #206, ADR 0015): the zodiac's first layer.
 * Five levels, one for each element's qi and one for raw qi, each setting
 * what that qi is worth when it makes honey at the Heart. Bought with honey a
 * level at a time from the start, and cleared by a swarm. Pure.
 */
import { gte, mul, pow, sub, ZERO, type Num } from './num';
import { affordLevels } from './geometric';
import { TUNING } from './tuning';
import type { Element, TintElement } from './catalogue';
import type { GameState } from './state';

/** What an element level is bought for: one of the four elements' qi, or raw qi (`Raw`). No level is bought for Spirit. */
export type LevelledQi = TintElement | 'Raw';

/** A level for each of the five element levels, 0 when absent: a state's levels, or a per-element number like a base cost. */
export type ElementLevels = Readonly<Partial<Record<LevelledQi, number>>>;

/** The five element levels, in the order the zodiac shows them: the four elements, then raw qi. */
export const ELEMENT_LEVELS: readonly LevelledQi[] = ['Fire', 'Water', 'Air', 'Earth', 'Raw'];

/** Whether `x` names one of the five element levels. */
export const isElementLevel = (x: unknown): x is LevelledQi => ELEMENT_LEVELS.includes(x as LevelledQi);

/** The element level qi of `tint` takes: its element's, or raw qi's while untinted; none for Spirit. */
export const levelFor = (tint: Element | null): LevelledQi | null => (tint === null ? 'Raw' : tint === 'Spirit' ? null : tint);

/**
 * What qi arriving at the Heart with `tint` is worth in honey, per qi:
 * 1 + bonus × its element level (raw qi's while untinted, on the slower
 * curve). Spirit takes no level: ×1.
 */
export function elementWorth(levels: ElementLevels, tint: Element | null): number {
  const level = levelFor(tint);
  return level === null ? 1 : 1 + TUNING.elements.bonus[level] * (levels[level] ?? 0);
}

/** The cost of `element`'s next level: base × costGrowth^level. */
export const elementCost = (state: Pick<GameState, 'elements'>, element: LevelledQi): Num =>
  mul(TUNING.elements.baseCost[element], pow(TUNING.elements.costGrowth, state.elements[element] ?? 0));

/** Whether `element`'s next level is affordable now. */
export const elementAffordable = (state: Pick<GameState, 'elements' | 'honey'>, element: LevelledQi): boolean => gte(state.honey, elementCost(state, element));

/** The cost of the k-th next level of `element`, from its current level up. */
const levelCost = (state: Pick<GameState, 'elements'>, element: LevelledQi) => (k: number): Num =>
  elementCost({ elements: { [element]: (state.elements[element] ?? 0) + k } }, element);

/** How many levels of `element` honey covers now, and their total cost. */
export function maxElementBuy(state: Pick<GameState, 'elements' | 'honey'>, element: LevelledQi): { count: number; cost: Num } {
  if (!elementAffordable(state, element)) return { count: 0, cost: ZERO };
  const { count, left } = affordLevels(state.honey, TUNING.elements.costGrowth, levelCost(state, element));
  return { count, cost: sub(state.honey, left) };
}

/**
 * Buys one level of `element`, spending exactly its cost, or with `max` as
 * many as honey covers. When it may be bought is `permits`'s; refused when
 * honey is short of the next level: the very same state comes back.
 */
export function buyElement(state: GameState, element: LevelledQi, max = false): GameState {
  if (!elementAffordable(state, element)) return state;
  const { count, left } = max
    ? affordLevels(state.honey, TUNING.elements.costGrowth, levelCost(state, element))
    : { count: 1, left: sub(state.honey, elementCost(state, element)) };
  return { ...state, honey: left, elements: { ...state.elements, [element]: (state.elements[element] ?? 0) + count } };
}
