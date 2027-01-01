import { describe, expect, it } from 'vitest';
import { advance, apply, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { drawsNow, motionOf, type Motion } from './frames';
import { settle } from './marks';

/** How many of a second's sixty frames are drawn. */
function inASecond(motion: Motion, tending = false): number {
  let [last, n] = [0, 0];
  for (let f = 1; f <= 60; f++) {
    const t = (f * 1000) / 60;
    if (drawsNow(t - last, motion, tending)) [last, n] = [t, n + 1];
  }
  return n;
}

describe('how often the hive is drawn (#641)', () => {
  it('is every frame for a flourish, a quarter of them for bees that walk, which the map moves between, and few for bars and figures', () => {
    expect(inASecond('flourish')).toBe(60);
    expect(inASecond('walk')).toBe(15);
    expect(inASecond('still')).toBe(12);
    expect(inASecond('still', true)).toBe(4);
    // What moves in tending moves as well as in a session.
    expect(inASecond('walk', true)).toBe(15);
  });

  it('counts the bees as walking until each stands in its place', () => {
    const s: GameState = apply(crafted({}, 40), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    let swarm = settle(null, s, 0);
    expect(motionOf(null, 0)).toBe('still');
    expect(motionOf(swarm, 0)).toBe('still');
    expect(motionOf(swarm, 1)).toBe('flourish');
    // A cell taken from under the hive's hands: some of the forty go to it.
    const later = advance(crafted({ '1,0': { side: 'hive' }, '2,0': { side: 'hive' } }, 60), 1, 'focus');
    swarm = settle(swarm, { ...later, map: { ...later.map, seed: s.map.seed } }, 0.1);
    expect(motionOf(swarm, 0)).toBe('walk');
    for (let t = 0.2; t < 12; t += 0.1) swarm = settle(swarm, { ...later, map: { ...later.map, seed: s.map.seed } }, t);
    expect(motionOf(swarm, 0)).toBe('still');
  });
});
