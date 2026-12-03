/**
 * Honey credited at a session's or a breather's end (#156): time running out
 * by itself (`advanceTo`) ends it exactly as the player's End does at that
 * instant, auto-swarm and auto-buy included.
 */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, DIRECTIONS, initialState, keyOf, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { citrinitasState } from './abyss.test-helper';

/** Citrinitas with 200 honey and auto-buy on: an end buys ♌ and ♋. */
const buying = (): GameState => ({ ...initialState(), swarms: 1, unsealed: ['Saturn'], honey: D(200), autoBuy: true });

/** Rubedo with its six ring-1 cells conquered and auto-swarm at 6 jelly: an end swarms, then auto-buys on the new hive. */
function swarming(): GameState {
  const s = citrinitasState();
  const ring1 = DIRECTIONS.map(keyOf);
  const cells = { ...s.hive.cells, ...Object.fromEntries(ring1.map((k) => [k, { kind: 'open' } as const])) };
  return { ...s, abyssCrossed: true, autoSwarm: { on: true, threshold: D(6) }, autoBuy: true, hive: { ...s.hive, cells, conquered: ring1 } };
}

const games: [string, () => GameState][] = [
  ['auto-buy', buying],
  ['auto-swarm', swarming],
];

describe('honey credited at an end', () => {
  it.each(games)('a focus session running out by itself ends as End focus at that instant does (%s)', (_, game) => {
    // Overrun off: the 25-minute session ends by itself at its plan.
    const s = { ...startFocus(game(), 0), clock: 0, overrun: false };
    const end = 25 * 60_000;
    const byItself = advanceTo(s, end);
    const ended = apply({ ...advance(s, end / 1000, 'focus'), clock: end }, { type: 'endFocus', at: end });
    expect(byItself.session.mode).toBe('tending');
    expect(byItself).toEqual(ended);
  });

  it.each(games)('a breather running out by itself ends as End breather at that instant does (%s)', (_, game) => {
    const s = { ...apply({ ...game(), banked: 300 }, { type: 'takeBreather', at: 0 }), clock: 0 };
    const end = 300_000;
    const byItself = advanceTo(s, end);
    const ended = apply({ ...advance(s, end / 1000, 'breather'), clock: end }, { type: 'endBreather', at: end });
    expect(byItself.session.mode).toBe('tending');
    expect(byItself).toEqual(ended);
  });

  it('the ends credit, swarm and buy', () => {
    const focus = advanceTo({ ...startFocus(swarming(), 0), clock: 0, overrun: false }, 25 * 60_000);
    expect(focus.swarms).toBe(swarming().swarms + 1);
    const breather = advanceTo({ ...apply({ ...buying(), banked: 300 }, { type: 'takeBreather', at: 0 }), clock: 0 }, 300_000);
    expect(breather.zodiac.Leo).toBeGreaterThan(0);
  });
});
