import { describe, expect, it } from 'vitest';
import { apply, generateHive, goal, GOALS, initialState, keyOf, neighbours, type GameState, type Hex, type Planet } from './engine';
import { SATURN_JELLY, swarmsPaying } from './saturn.test-helper';
import { FOUR, laid, THREE } from './spirit.test-helper';

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const A: Hex = { q: 1, r: 0 };

/** A game with ♄ unsealed, in a hive generated after `swarms` swarms (radius 3 if ♄ fell in it, 4 if founded in Citrinitas). */
const citrinitas = (radius: 3 | 4): GameState => {
  const s = initialState();
  const hive = radius === 4 ? generateHive(s.seed, 3, ALL, SATURN_JELLY) : generateHive(s.seed, 2, ALL.slice(0, 4), SATURN_JELLY);
  return { ...s, swarms: radius === 4 ? 3 : 2, unsealed: ALL, history: swarmsPaying(500, radius === 4 ? 3 : 2), hive };
};
const solPlaced = (s: GameState): GameState => apply(s, { type: 'place', variety: 'Sol', cell: A, at: 0 });
const shellOpened = (s: GameState): GameState => {
  const shell = neighbours({ q: 0, r: 0 }).find((n) => keyOf(n) !== keyOf(A) && s.hive.cells[keyOf(n)]?.kind === 'sealed')!;
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(shell)]: { kind: 'open' } }, conquered: [keyOf(shell)] } };
};

describe('Citrinitas’s Goal line', () => {
  it('begins with placing Sol, conquering the shell and swarming, in that order', () => {
    expect(GOALS.Citrinitas.slice(0, 3).map((g) => g.text)).toEqual([
      'Place Sol where its qi reaches the Heart',
      'Conquer the shell beside the Heart',
      'Swarm',
    ]);
  });

  it('walks a new Citrinitas hive from placing Sol to conquering the shell', () => {
    expect(goal(citrinitas(4))).toBe('Place Sol where its qi reaches the Heart');
    expect(goal(solPlaced(citrinitas(4)))).toBe('Conquer the shell beside the Heart');
  });

  it('asks the hive ♄ fell in to swarm, once Sol is placed and the shell conquered', () => {
    expect(goal(shellOpened(solPlaced(citrinitas(3))))).toBe('Swarm');
  });

  it('counts `Swarm` done once a hive has been founded in Citrinitas', () => {
    const swarm = GOALS.Citrinitas.find((g) => g.text === 'Swarm')!;
    expect(swarm.done(citrinitas(3))).toBe(false);
    expect(swarm.done(citrinitas(4))).toBe(true);
  });

  it('names `Make Spirit` after `Swarm`', () => {
    expect(GOALS.Citrinitas.slice(2, 4).map((g) => g.text)).toEqual(['Swarm', 'Make Spirit']);
  });

  it('asks a new Citrinitas hive to make Spirit once its shell is conquered, until a meeting stands in its layout', () => {
    expect(goal(shellOpened(laid(THREE, citrinitas(4))))).toBe('Make Spirit');
    const made = GOALS.Citrinitas.find((g) => g.text === 'Make Spirit')!;
    expect(made.done(laid(THREE, citrinitas(4)))).toBe(false);
    expect(made.done(laid(FOUR, citrinitas(4)))).toBe(true);
  });

  it('judges `Make Spirit` per hive: a new hive with no meeting has not made it', () => {
    const made = GOALS.Citrinitas.find((g) => g.text === 'Make Spirit')!;
    const met = laid(FOUR, citrinitas(4));
    expect(made.done({ ...met, hive: citrinitas(4).hive })).toBe(false);
  });
});
