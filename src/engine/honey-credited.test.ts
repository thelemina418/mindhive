/**
 * Honey credited at a session's or a breather's end (#156): time running out
 * by itself (`advanceTo`) ends it exactly as the player's End does at that
 * instant, auto-swarm and auto-buy included.
 */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, DIRECTIONS, keyOf, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { citrinitasState } from './abyss.test-helper';
import { inAlbedo, laid, scenario, unsealed, withHoney } from './scenario.test-helper';

/** A lone Sol in Citrinitas with 200 honey and auto-buy on: an end buys raw qi's level, the only one that adds honey/s (#209). */
const buying = (): GameState => scenario(laid({ '1,0': 'Sol' }), inAlbedo, unsealed('Saturn'), withHoney(200));

/** Rubedo with its six ring-1 cells conquered and auto-swarm at 6 jelly: an end swarms, then auto-buys on the new hive. */
function swarming(): GameState {
  const s = citrinitasState();
  const ring1 = DIRECTIONS.map(keyOf);
  const cells = { ...s.hive.cells, ...Object.fromEntries(ring1.map((k) => [k, { kind: 'open' } as const])) };
  return { ...s, abyssCrossed: true, autoSwarm: { on: true, threshold: D(6) }, autoBuy: true, hive: { ...s.hive, cells, conquered: ring1 } };
}

/** Each game with what its end must have done: bought raw qi's level, or swarmed. */
const games: [string, () => GameState, (ended: GameState) => void][] = [
  ['auto-buy', buying, (ended) => expect(ended.elements.Raw).toBeGreaterThan(0)],
  ['auto-swarm', swarming, (ended) => expect(ended.swarms).toBe(swarming().swarms + 1)],
];

describe('honey credited at an end', () => {
  it.each(games)('a focus session running out by itself ends as End focus at that instant does (%s)', (_, game, effect) => {
    // Overrun off: the 25-minute session ends by itself at its plan.
    const s = { ...startFocus(game(), 0), clock: 0, overrun: false };
    const end = 25 * 60_000;
    const byItself = advanceTo(s, end);
    const ended = apply({ ...advance(s, end / 1000, 'focus'), clock: end }, { type: 'endFocus', at: end });
    expect(byItself.session.mode).toBe('tending');
    effect(byItself);
    expect(byItself).toEqual(ended);
  });

  it.each(games)('a breather running out by itself ends as End breather at that instant does (%s)', (_, game, effect) => {
    const s = { ...apply({ ...game(), banked: 300 }, { type: 'takeBreather', at: 0 }), clock: 0 };
    const end = 300_000;
    const byItself = advanceTo(s, end);
    const ended = apply({ ...advance(s, end / 1000, 'breather'), clock: end }, { type: 'endBreather', at: end });
    expect(byItself.session.mode).toBe('tending');
    effect(byItself);
    expect(byItself).toEqual(ended);
  });
});
