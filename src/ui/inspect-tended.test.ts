import { describe, expect, it } from 'vitest';
import { advanceTo, heartOf, HEART, initialState, shellById, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { inspectorLines } from './inspect';

/**
 * The Inspector of the tended hive (#348): a held cell's level, warmth and
 * workers, and on the front its walls and whether they stand a husk; her
 * cells' hold, what they recover and why, and their edges; each building
 * at its level; her heart's alarm and what the next step brings.
 */

const lilith = (): GameState => advanceTo(initialState(0, 'lilith'), 0);

/** The row of `lines` labelled `label`, or undefined. */
const rowOf = (lines: readonly string[], label: string): string | undefined => lines.find((l) => l.startsWith(`${label} · `));

describe('the Inspector of the tended hive (#348)', () => {
  it('reads a held cell of the front with its level, warmth, workers and walls, which stand her next husk', () => {
    // A new game on Lilith: 1,0 beside the Heart, its 3 walls of 100 full; her first husk takes 100.
    const lines = inspectorLines(lilith(), '1,0');
    expect(lines.map((l) => l.split(' · ')[0])).toEqual(['Ground', 'Level', 'Warmth', 'Workers', 'Walls']);
    expect(rowOf(lines, 'Walls')).toBe('Walls · 3 of 3 · 300 wax · stands the next husk');
  });

  it('says a cell of the front whose wax is short of a husk falls to the next', () => {
    const s0 = lilith();
    // Its wax emptied by hand to 60: no play leaves a wall part-filled with nothing to lay it.
    const s = { ...s0, walls: { ...s0.walls, '1,0': { wax: 60, scaffolds: 1 } } };
    expect(rowOf(inspectorLines(s, '1,0'), 'Walls')).toBe('Walls · 0 of 3 · 60 wax · falls to the next husk');
  });

  it('gives no walls on Propylaia, which sends no husks, nor on the Heart, which no husk strikes', () => {
    expect(rowOf(inspectorLines(advanceTo(initialState(0), 0), '1,0'), 'Walls')).toBeUndefined();
    expect(rowOf(inspectorLines(lilith(), HEART), 'Walls')).toBeUndefined();
  });

  it('reads her heart with her alarm and what its next step brings', () => {
    // A new game: alarm 0, a husk every 240 s taking 100 wax; the next step every 240 × 0.97 = 232.8 s taking 100 × 1.063 = 106.
    const lines = inspectorLines(lilith(), heartOf(shellById('lilith')));
    expect(rowOf(lines, 'Her alarm')).toBe('Her alarm · 0 · a husk every 240 s · takes 100 wax');
    expect(rowOf(lines, 'Next step')).toBe('Next step · 1 · every 233 s · takes 106 wax');
  });

  it('gives her alarm only on her heart, and none on Propylaia', () => {
    expect(rowOf(inspectorLines(lilith(), '1,0'), 'Her alarm')).toBeUndefined();
    const propylaia = advanceTo(initialState(0), 0);
    expect(rowOf(inspectorLines(propylaia, heartOf(shellById('propylaia'))), 'Her alarm')).toBeUndefined();
  });

  it('reads each building at its level', () => {
    const s = acted(lilith(), { type: 'place', kind: 'chandlery', cell: '0,1', at: 0 });
    expect(rowOf(inspectorLines(s, '0,1'), 'Building')).toBe('Building · Chandlery · level 1 of 3 · +1 wall on every cell');
  });
});
