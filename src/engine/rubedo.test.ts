/** Rubedo (spec 08, #50): the arc from the moment the Abyss is crossed. */
import { describe, expect, it } from 'vitest';
import { apply, arcOf, arcRules, disclosure, goal, initialState, type GameState } from './engine';
import { besideSupernals } from './abyss.test-helper';
import { conquer } from './conquest';
import { GOALS } from './goal';

/** A Citrinitas game, the Supernals sanctum targeted one qi short of falling. */
function beforeCrossing(): GameState {
  const { cell, state } = besideSupernals();
  return { ...state, hive: { ...state.hive, target: cell } };
}

/** The Abyss crossed: the targeted Supernals sanctum conquered. */
const crossedInPlay = (): GameState => conquer(beforeCrossing());

describe('the Rubedo arc', () => {
  it('is Citrinitas before the crossing and Rubedo from it', () => {
    const before = beforeCrossing();
    expect(arcOf(before)).toBe('Citrinitas');
    expect(arcOf({ ...before, abyssCrossed: true })).toBe('Rubedo');
  });

  it('keeps automated targeting and auto-buy, and adds auto-swarm', () => {
    expect(arcRules('Rubedo')).toMatchObject({ automatedTargeting: true, autoBuy: true, autoSwarm: true });
  });

  it('is the only arc with auto-swarm', () => {
    for (const arc of ['Nigredo', 'Albedo', 'Citrinitas'] as const) expect(arcRules(arc).autoSwarm).toBe(false);
  });
});

describe('the hive the Abyss fell in', () => {
  it('keeps its Citrinitas cells and radius 4', () => {
    const before = beforeCrossing();
    const crossed = crossedInPlay();
    expect(crossed.abyssCrossed).toBe(true);
    expect(arcOf(crossed)).toBe('Rubedo');
    expect(crossed.hive.maxRadius).toBe(4);
    const site = before.hive.sanctums.Supernals!;
    const { [site]: _was, ...others } = before.hive.cells;
    const { [site]: now, ...kept } = crossed.hive.cells;
    expect(now).toEqual({ kind: 'open' });
    expect(kept).toEqual(others);
  });
});

describe('the Rubedo Goal', () => {
  it('reads from the Rubedo list once crossed', () => {
    const crossed = { ...beforeCrossing(), abyssCrossed: true };
    expect(GOALS.Rubedo.map((g) => g.text)).toEqual(
      expect.arrayContaining(['Place Sol where its qi reaches the Heart', 'Conquer the shell beside the Heart', 'Swarm']),
    );
    expect(GOALS.Rubedo.slice(0, 3).map((g) => g.text)).toEqual(['Place Sol where its qi reaches the Heart', 'Conquer the shell beside the Heart', 'Swarm']);
    // No Sol is laid: the first Rubedo item stands.
    expect(goal(crossed)).toBe('Place Sol where its qi reaches the Heart');
  });

  it('is past Swarm only in a hive founded in Rubedo', () => {
    const swarm = GOALS.Rubedo.find((g) => g.id === 'swarm')!;
    const crossed = crossedInPlay();
    expect(swarm.done(crossed)).toBe(false);
    const swarmed = apply(crossed, { type: 'swarm', at: 2_000 });
    expect(swarmed.swarms).toBe(crossed.swarms + 1);
    expect(arcOf(swarmed)).toBe('Rubedo');
    expect(swarm.done(swarmed)).toBe(true);
  });
});

describe('disclosure', () => {
  it('still reports exactly eight things for a fresh game', () => {
    expect(disclosure(initialState())).toHaveLength(8);
  });
});
