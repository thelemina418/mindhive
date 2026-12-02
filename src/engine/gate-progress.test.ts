/** Gates show progress (spec 14, Disclosure): every Goal that waits on a total shows it live. */
import { describe, expect, it } from 'vitest';
import { GOALS, TUNING, type GameState } from './engine';
import { swarmsPaying } from './saturn.test-helper';
import { D } from './num';
import { afterSaturn } from './spirit.test-helper';

/** fmt groups thousands with a thin space: `1 365`. */
/** The copy `id`'s Goal item gives `state`, as the Goal line would show it. */
const copy = (arc: keyof typeof GOALS, id: string, state: GameState): string => {
  const item = GOALS[arc].find((g) => g.id === id)!;
  return item.textFor?.(state) ?? item.text;
};

/** `afterSaturn()` with its swarms having paid `jelly` in all. */
const paying = (jelly: number, s: GameState = afterSaturn()): GameState => ({ ...s, swarms: 2, history: swarmsPaying(jelly, 2) });

describe('a jelly gate on the Goal line', () => {
  it('counts the jelly paid in all against the threshold, ♄’s', () => {
    expect(copy('Albedo', 'pay-saturn-jelly', paying(410))).toBe(`Swarm until ${TUNING.saturnJelly} royal jelly has been paid in all · 410 / ${TUNING.saturnJelly}`);
  });

  it('counts the Abyss’s the same', () => {
    expect(copy('Citrinitas', 'pay-abyss-jelly', paying(900))).toBe(`Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all · 900 / 1 365`);
  });

  it('counts each of the Stone’s stages that waits for jelly', () => {
    const white = TUNING.stone.jelly[1]!;
    expect(copy('Rubedo', 'pay-stone-jelly-white', paying(1500))).toBe(`Swarm until ${white} royal jelly has been paid in all · 1 500 / 1 950`);
  });
});

describe('a Stone stage on the Goal line', () => {
  it('shows the share of the stage being filled, floored', () => {
    const s: GameState = { ...afterSaturn(), abyssCrossed: true, stone: D(TUNING.stone.stages[0] * 0.427) };
    expect(copy('Rubedo', 'fill-black', s)).toBe('Fill the Stone · Black · 42%');
  });
});
