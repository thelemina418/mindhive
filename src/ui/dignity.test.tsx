/** Dignity in the UI (spec 14): the honey breakdown, the standing modifiers, the planet Inspector and the Swarm dialog. */
import { describe, expect, it } from 'vitest';
import { honeyLines, inspectPlanet, inspectQueenLevels } from './inspectReadouts';
import { apply, hiveRates, initialState, SWARM, type Action, type GameState, type Hex } from '../engine/engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
/** The first hive, Sol on B behind Luna on A, with 3 hours of ☽ Dignity: log₂ 4 = 2, so ×(1 + 2k). */
const dignified = (): GameState => ({ ...[place('Sol', B), place('Luna', A)].reduce(apply, initialState()), dignity: { Moon: 3 * 3600 } });

describe('Dignity in the UI', () => {
  it('the honey breakdown shows ☽’s Dignity factor on the route through its glyph', () => {
    const s = dignified();
    expect(honeyLines(s, hiveRates(s))).toContain('☽ Dignity · ×1.2 · 1/1 routes');
  });

  it('the breakdown shows no Dignity line in a hive without it', () => {
    const s = { ...dignified(), dignity: {} };
    expect(honeyLines(s, hiveRates(s)).some((l) => l.includes('Dignity'))).toBe(false);
  });

  it('the standing modifiers list each planet’s Dignity, its factor and hours this hive', () => {
    expect(inspectQueenLevels({ ...initialState(), dignity: { Moon: 3 * 3600, Mars: 1800 } })).toEqual(
      expect.arrayContaining(['☽ Dignity ×1.2 · 3.0h this hive', '♂ Dignity ×1.05 · 0.5h this hive']),
    );
    expect(inspectQueenLevels(initialState()).some((l) => l.includes('Dignity'))).toBe(false);
  });

  it('the planet’s Inspector shows its Dignity once it has any', () => {
    expect(inspectPlanet('Moon', dignified())).toContain('Dignity ×1.2 · 3.0h this hive · cleared by a swarm');
    expect(inspectPlanet('Moon', initialState()).some((l) => l.includes('Dignity'))).toBe(false);
  });

  it('the Swarm dialog’s Resets list includes Dignity', () => {
    expect(SWARM.resets.map((i) => i.label)).toContain('Dignity');
  });
});
