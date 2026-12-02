import { describe, expect, it } from 'vitest';
import { arcStanding, generateHive, initialState, type GameState, type Planet } from './engine';
import { SATURN_JELLY, swarmsPaying } from './saturn.test-helper';
import { ABYSS_JELLY } from './abyss.test-helper';
import { TUNING } from './catalogue';

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** A game after `swarms` swarms with `unsealed`, its hive generated as the last swarm founded it. */
const after = (swarms: number, unsealed: Planet[], hiveUnsealed: Planet[] = unsealed, jelly = 0): GameState => {
  const s = initialState();
  return { ...s, swarms, unsealed, history: swarmsPaying(jelly, swarms), hive: generateHive(s.seed, swarms, hiveUnsealed, SATURN_JELLY) };
};

describe('arcStanding: the arc named, and what the next needs', () => {
  it('names Nigredo in a new game, and that Albedo comes with the first swarm', () => {
    expect(arcStanding(initialState())).toEqual({ arc: 'Nigredo', entered: false, next: { arc: 'Albedo', needs: 'the first swarm' } });
  });

  it('marks Albedo as entered in the first hive the first swarm founded, and only there', () => {
    expect(arcStanding(after(1, ['Mercury', 'Venus']))).toMatchObject({ arc: 'Albedo', entered: true, next: { arc: 'Citrinitas', needs: '♄ unsealed' } });
    expect(arcStanding(after(2, ['Mercury', 'Venus'])).entered).toBe(false);
  });

  it('marks Citrinitas as entered in the hive ♄ fell in, not in a hive founded in Citrinitas', () => {
    const fell = after(2, ALL, ALL.slice(0, 4), TUNING.saturnJelly);
    expect(arcStanding(fell)).toMatchObject({ arc: 'Citrinitas', entered: true, next: { arc: 'Rubedo', needs: 'the Abyss crossed' } });
    const s = initialState();
    const founded: GameState = { ...s, swarms: 3, unsealed: ALL, history: swarmsPaying(TUNING.abyssJelly, 3), hive: generateHive(s.seed, 3, ALL, ABYSS_JELLY) };
    expect(arcStanding(founded).entered).toBe(false);
  });

  it('marks Rubedo as entered in the hive the Abyss fell in, with no arc after it', () => {
    const crossed = { ...after(3, ALL, ALL, TUNING.abyssJelly), abyssCrossed: true };
    expect(arcStanding(crossed)).toEqual({ arc: 'Rubedo', entered: true, next: null });
    const s = initialState();
    const rubedo: GameState = { ...s, swarms: 4, unsealed: ALL, abyssCrossed: true, history: swarmsPaying(TUNING.abyssJelly, 4), hive: generateHive(s.seed, 4, ALL, ABYSS_JELLY, true) };
    expect(arcStanding(rubedo).entered).toBe(false);
  });
});
