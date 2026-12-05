/** Dignity in the UI (spec 14): the honey breakdown, the standing modifiers, the planet Inspector and the Swarm dialog. */
import { describe, expect, it } from 'vitest';
import { heartReadout, inspectPlanet, jellyReadout } from './inspectReadouts';
import { acted, scenario, withDignity } from '../engine/scenario.test-helper';
import { hiveRates, initialState, SWARM, type Action, type GameState, type Hex } from '../engine/engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
/** The first hive, Sol on B behind Luna on A. */
const laidOut = acted(place('Sol', B), place('Luna', A));
/** That hive with 3 hours of ☽ Dignity: log₂ 4 = 2, so ×(1 + 2k). */
const dignified = (): GameState => scenario(laidOut, withDignity({ Moon: 3 * 3600 }));

describe('Dignity in the UI', () => {
  it('the honey breakdown shows ☽’s Dignity factor on the route through its glyph', () => {
    const s = dignified();
    expect(heartReadout(s, hiveRates(s)).routes.find((r) => r.planet === '☽')?.dignity).toBe('×1.2');
  });

  it('the breakdown shows no Dignity line in a hive without it', () => {
    const s = scenario(laidOut);
    expect(heartReadout(s, hiveRates(s)).routes.every((r) => r.dignity === '—')).toBe(true);
  });

  it('the standing modifiers list every planet’s Dignity on one line, its factor and hours this hive', () => {
    expect(jellyReadout(scenario(withDignity({ Moon: 3 * 3600, Mars: 1800 }))).standing).toContain('Dignity · ♂ ×1.05 · 0.5h · ☽ ×1.2 · 3.0h this hive');
    expect(jellyReadout(initialState()).standing.some((l) => l.includes('Dignity'))).toBe(false);
  });

  it('the planet’s Inspector shows its Dignity in full: factor, hours, the next step and the time to it, and that a swarm clears it', () => {
    expect(inspectPlanet('Moon', dignified())).toContain('Dignity ×1.2 · 3.0 h this hive · next ×1.3 in 4.0 h · cleared by a swarm');
  });

  it('names the next tenth of the multiplier and the hours left to it, rounded up', () => {
    const at = (h: number) => inspectPlanet('Moon', scenario(withDignity({ Moon: h * 3600 }))).find((l) => l.startsWith('Dignity'))!;
    expect(at(0.5)).toBe('Dignity ×1.05 · 0.5 h this hive · next ×1.1 in 0.5 h · cleared by a swarm');
    expect(at(2.41)).toContain('2.4 h this hive · next ×1.2 in 0.6 h ·');
    expect(at(5)).toContain('· next ×1.3 in 2.0 h ·');
    expect(at(14)).toContain('· next ×1.4 in 1.0 h ·');
    expect(at(20)).toContain('· next ×1.5 in 11.0 h ·');
  });

  it('a planet with no Dignity says so, and what builds it: focus on its habit, or no habit', () => {
    const s = initialState();
    expect(inspectPlanet('Moon', s)).toContain('Dignity none · no habit');
    const withHabit: GameState = { ...s, habits: [{ id: 'h1', name: 'Reading', planet: 'Moon', archived: false }] };
    expect(inspectPlanet('Moon', withHabit)).toContain('Dignity none · built by focus on Reading');
    const archived: GameState = { ...s, habits: [{ id: 'h1', name: 'Reading', planet: 'Moon', archived: true }] };
    expect(inspectPlanet('Moon', archived)).toContain('Dignity none · no habit');
  });

  it('every planet shows a Dignity line, sealed ones and ☉ included (ADR 0013)', () => {
    const s = initialState();
    for (const p of ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Sun'] as const) {
      expect(inspectPlanet(p, s).some((l) => l.startsWith('Dignity')), p).toBe(true);
    }
    expect(inspectPlanet('Sun', scenario(withDignity({ Sun: 3 * 3600 })))).toContain('Dignity ×1.2 · 3.0 h this hive · next ×1.3 in 4.0 h · cleared by a swarm');
    expect(inspectPlanet('Saturn', s)).toContain('Dignity none · no habit');
  });

  it('the Swarm dialog’s Resets list includes Dignity', () => {
    expect(SWARM.resets.map((i) => i.label)).toContain('Dignity');
  });
});
