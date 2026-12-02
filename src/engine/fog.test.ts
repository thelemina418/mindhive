/** The fog says what maps it (spec 14): one readout for the fog as a whole, naming what maps its nearest ring. */
import { describe, expect, it } from 'vitest';
import { fogReadout, generateHive, initialState, TUNING, type GameState, type Planet } from './engine';
import { SATURN_JELLY, saturnHive, swarmsPaying } from './saturn.test-helper';
import { citrinitasState } from './abyss.test-helper';
import { D } from './num';

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** An Albedo hive after two swarms that paid `jelly`, with `unsealed`. */
const albedo = (unsealed: Planet[], jelly: number): GameState => {
  const s = initialState();
  return { ...s, swarms: 2, unsealed, history: swarmsPaying(jelly), hive: generateHive(s.seed, 2, unsealed, D(jelly)) };
};

describe('fogReadout', () => {
  it('in Nigredo names the first swarm as what maps ring 3', () => {
    expect(fogReadout(initialState())).toEqual(['Beyond this arc. Ring 3 is mapped in the hive the first swarm founds.']);
  });

  it('in an Albedo hive without the ♄ sanctum names ♄ for ring 4, and what maps the sanctum, counting the jelly', () => {
    expect(fogReadout(albedo(['Mercury', 'Venus', 'Mars'], 410))).toEqual([
      'Beyond this arc. Ring 4 is mapped in a hive founded once ♄ is unsealed.',
      `Its ♄ sanctum is mapped sooner, in a hive founded once ♂ and ♃ are unsealed and ${TUNING.saturnJelly} royal jelly has been paid in all · 410 / ${TUNING.saturnJelly}.`,
    ]);
  });

  it('in an Albedo hive that maps the ♄ sanctum names only ♄ for the rest of ring 4', () => {
    expect(fogReadout(saturnHive())).toEqual(['Beyond this arc. Ring 4 is mapped in a hive founded once ♄ is unsealed.']);
  });

  it('in the hive ♄ fell in says the next hive maps ring 4', () => {
    const s = initialState();
    const fell: GameState = { ...s, swarms: 2, unsealed: ALL, history: swarmsPaying(TUNING.saturnJelly), hive: generateHive(s.seed, 2, ALL.slice(0, 4), SATURN_JELLY) };
    expect(fogReadout(fell)).toEqual(['Ring 4 is mapped in the next hive.']);
  });

  it('has nothing to say where nothing is under fog: a Citrinitas hive, whose ring 5 is the Abyss', () => {
    expect(fogReadout(citrinitasState())).toBeNull();
  });
});
