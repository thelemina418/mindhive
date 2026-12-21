/**
 * The champions (spec 04, The tended hive, Building kinds; Orders, the
 * champions' training): each trained from a soldier for honey, as far as
 * the armouries have room; by hand in tending (`train`), or by the hive
 * itself in a session while the training's tick box is on (`play`). Pure.
 */
import { gte, sub, type Num } from './num';
import { bees, room } from './caste-mix';
import { TUNING } from './tuning';
import { countTrained, type Counting } from './tally';
import type { GameState, OrderReadout } from './state';

/** The honey the next champion costs with `champions` held: `champions.price` × `champions.growth` for each, rounded to whole honey. */
export const championPrice = (champions: number): number => Math.round(TUNING.champions.price * TUNING.champions.growth ** champions);

/** Whether one more champion may be trained with `champions` held, `roomFor` of them, `honey` in hand and `soldiers` to train from. */
export const trains = (champions: number, roomFor: number, honey: Num, soldiers: number): boolean => champions < roomFor && soldiers >= 1 && gte(honey, championPrice(champions));

/** The champions and honey once the hive trains every champion it can by itself (the tick box, spec 04): one from a soldier while the armouries have room (`roomFor`), the honey covers it and `soldiersWith(champions)` leaves a soldier, each counted into `t`. */
export function trainedAll(champions: number, roomFor: number, honey: Num, t: Counting, soldiersWith: (champions: number) => number): { champions: number; honey: Num } {
  while (trains(champions, roomFor, honey, soldiersWith(champions))) {
    honey = sub(honey, championPrice(champions));
    Object.assign(t, countTrained(t, championPrice(champions), true));
    champions++;
  }
  return { champions, honey };
}

/** Whether `train` may train a champion now: the armouries have room, the honey covers its price and there is a soldier. */
export const mayTrain = (state: GameState): boolean => trains(state.hive.champions, room(state).champions, state.honey, bees(state).soldiers);

/** `state` with one champion trained from a soldier by hand, its price paid and counted. */
export const train = (state: GameState): GameState => {
  const price = championPrice(state.hive.champions);
  return { ...state, honey: sub(state.honey, price), hive: { ...state.hive, champions: state.hive.champions + 1, tally: countTrained(state.hive.tally, price, false) } };
};

/** Whether `setTraining` would change something. */
export const mayTraining = (state: GameState, on: boolean): boolean => on !== state.orders.train;

/** `state` with the champions' training on or off. */
export const setTraining = (state: GameState, on: boolean): GameState => ({ ...state, orders: { ...state.orders, train: on } });

/** Whether the champions' line shows: the hive has room for a champion, or has one. */
export const showsChampions = (state: GameState): boolean => room(state).champions > 0 || state.hive.champions > 0;

/** The champions' line: `Champions · 1 of 2 · next 450 honey`, and the training's `Trains by itself in a session · on`. */
export function championsReadout(state: GameState): { champions: OrderReadout; training: OrderReadout; price: number } {
  const price = championPrice(state.hive.champions);
  return {
    champions: { name: 'Champions', value: `${state.hive.champions} of ${room(state).champions}`, effect: `next ${price} honey` },
    training: { name: 'Trains by itself in a session', value: state.orders.train ? 'on' : 'off', effect: null },
    price,
  };
}
