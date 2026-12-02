/** Dignity in the UI (spec 14): the honey breakdown, the standing modifiers, the planet Inspector and the Swarm dialog. */
import { describe, expect, it } from 'vitest';
import { honeyLines, inspectPlanet, inspectQueenLevels } from './inspectReadouts';
import { dignityPips } from './format';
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

  it('the planet’s Inspector shows its Dignity in full: factor, hours, the next ◆ and that a swarm clears it', () => {
    expect(inspectPlanet('Moon', dignified())).toContain('Dignity ×1.2 · 3.0 h this hive · next ◆ at 3 h · cleared by a swarm');
  });

  it('the next ◆ is where the planet row’s next pip fills: past 1, 3, 7 or 15 h, and none once all five are', () => {
    const at = (h: number) => inspectPlanet('Moon', { ...initialState(), dignity: { Moon: h * 3600 } }).find((l) => l.startsWith('Dignity'))!;
    expect(at(0.5)).toContain('· next ◆ at 1 h ·');
    expect(at(1.5)).toContain('· next ◆ at 3 h ·');
    expect(at(2.4)).toContain('2.4 h this hive · next ◆ at 3 h ·');
    expect(at(5)).toContain('· next ◆ at 7 h ·');
    expect(at(14)).toContain('· next ◆ at 15 h ·');
    for (const h of [0.5, 1.5, 2.4, 5, 14]) {
      const next = Number(/next ◆ at (\d+) h/.exec(at(h))![1]);
      expect(dignityPips(next + 0.01), String(h)).toBe(dignityPips(h * 1) + 1);
    }
    expect(at(20)).not.toContain('next ◆');
    expect(at(20)).toMatch(/ · cleared by a swarm$/);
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
    expect(inspectPlanet('Sun', { ...s, dignity: { Sun: 3 * 3600 } })).toContain('Dignity ×1.2 · 3.0 h this hive · next ◆ at 3 h · cleared by a swarm');
    expect(inspectPlanet('Saturn', s)).toContain('Dignity none · no habit');
  });

  it('the Swarm dialog’s Resets list includes Dignity', () => {
    expect(SWARM.resets.map((i) => i.label)).toContain('Dignity');
  });
});
