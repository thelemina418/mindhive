import { describe, expect, it } from 'vitest';
import { advanceTo, heartOf, HEART, initialState, shellById, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { inspection, inspectorLines } from './inspect';

/**
 * The Inspector's card for the tended hive (#348; a card since #382): a held
 * cell leads with the work toward its next level, then its warmth, workers,
 * honey and, on the front, its walls; whether its wax stands her next husk is
 * under its heading; a building is its cell's heading, with what it gives;
 * her heart has her alarm.
 */

const lilith = (): GameState => advanceTo(initialState(0, 'lilith'), 0);

/** The line of `lines` labelled `label`, or undefined. */
const rowOf = (lines: readonly string[], label: string): string | undefined => lines.find((l) => l.startsWith(`${label} · `));

describe('the Inspector of the tended hive (#348, #382)', () => {
  it('reads a held cell of the front: its level in its heading, the work to the next as its lead, then warmth, workers, honey and walls', () => {
    // A new game on Lilith: 1,0 beside the Heart, its 3 walls of 100 full; her first husk takes 100, so they stand.
    const lines = inspectorLines(lilith(), '1,0');
    expect(lines[0]).toBe('Cell · level 0 · the hive’s · depth 1 · on the front');
    expect(lines.slice(1).map((l) => l.split(' · ')[0])).toEqual(['To level 1', 'Warmth', 'Workers', 'Honey', 'Walls']);
    expect(rowOf(lines, 'Walls')).toBe('Walls · 3/3');
  });

  it('never writes ground or her name as a kind of cell, on any cell of a new game', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).title, key).toMatch(/^(Cell|Heart|Lilith’s heart|Deposit ×\d+|(Stout|Close|Mending) elite)$/);
  });

  it('says under its heading that a cell of the front whose wax is short of a husk falls to the next', () => {
    const s0 = lilith();
    // Its wax emptied by hand to 60: no play leaves a wall part-filled with nothing to lay it.
    const s = { ...s0, walls: { ...s0.walls, '1,0': { wax: 60, scaffolds: 1 } } };
    const lines = inspectorLines(s, '1,0');
    expect(lines[0]).toBe('Cell · level 0 · the hive’s · depth 1 · on the front · falls to the next husk');
    expect(rowOf(lines, 'Walls')).toBe('Walls · 0/3');
  });

  it('gives no walls on Propylaia, which sends no husks, nor on the Heart, which no husk strikes', () => {
    expect(rowOf(inspectorLines(advanceTo(initialState(0), 0), '1,0'), 'Walls')).toBeUndefined();
    expect(rowOf(inspectorLines(lilith(), HEART), 'Walls')).toBeUndefined();
  });

  it('fills the lead’s bar with the work toward the next level, and gives none at the top level', () => {
    const s0 = lilith();
    const part = { ...s0, levels: { ...s0.levels, '1,0': { level: 1, work: 150 } } };
    expect(inspection(part, '1,0').lead).toMatchObject({ label: 'To level 2', value: '150 / 600', fill: 0.25 });
    const top = { ...s0, levels: { ...s0.levels, '1,0': { level: 3, work: 0 } } };
    expect(inspection(top, '1,0').lead).toBeNull();
    expect(inspection(top, '1,0').note).toBe('level 3');
  });

  it('leads the Heart with its hatching, the bar the part of the next bee hatched', () => {
    const s0 = lilith();
    const s = { ...s0, hive: { ...s0.hive, brood: 12.25 } };
    expect(inspection(s, HEART).lead).toMatchObject({ label: 'Hatching', fill: 0.25 });
    expect(inspection(s, HEART).facts.map((f) => f.label)).toEqual(['Workers', 'Honey']);
  });

  it('reads her heart by her name, with her alarm as its second line', () => {
    // A new game: alarm 0, a husk every 240 s taking 100 wax. What the next step brings is the panel's.
    const lines = inspectorLines(lilith(), heartOf(shellById('lilith')));
    expect(lines[0]).toBe('Lilith’s heart · depth 17');
    expect(rowOf(lines, 'Alarm')).toBe('Alarm · 0 · a husk every 240 s · takes 100 wax');
    expect(rowOf(lines, 'Next step')).toBeUndefined();
  });

  it('gives her alarm only on her heart, and none on Propylaia', () => {
    expect(rowOf(inspectorLines(lilith(), '1,0'), 'Alarm')).toBeUndefined();
    const propylaia = advanceTo(initialState(0), 0);
    expect(rowOf(inspectorLines(propylaia, heartOf(shellById('propylaia'))), 'Alarm')).toBeUndefined();
  });

  it('makes a building its cell’s heading with its level, and says what it gives', () => {
    const s = acted(lilith(), { type: 'place', kind: 'chandlery', cell: '0,1', at: 0 });
    const lines = inspectorLines(s, '0,1');
    expect(lines[0]).toBe('Chandlery · level 1 of 5 · the hive’s · depth 1 · on the front');
    expect(lines[1]).toMatch(/^Cell level 0 → 1 · \d+ \/ 150/);
    expect(rowOf(lines, 'Gives')).toBe('Gives · +1 wall on every cell');
  });

  it('says which need of the map a building’s next level lacks (spec 04, Late buildings)', () => {
    const s = acted(lilith(), { type: 'place', kind: 'chandlery', cell: '0,1', at: 0 });
    const three = { ...s, buildingLevels: { '0,1': { level: 3, work: 0 } } };
    expect(rowOf(inspectorLines(three, '0,1'), 'Level 4')).toBe('Level 4 · needs its cell at level 3');
    const four = { ...three, levels: { '0,1': { level: 3, work: 0 } }, buildingLevels: { '0,1': { level: 4, work: 0 } } };
    expect(rowOf(inspectorLines(four, '0,1'), 'Level 4')).toBeUndefined();
    expect(rowOf(inspectorLines(four, '0,1'), 'Level 5')).toBe('Level 5 · needs a building of another kind at level 3 beside it');
    expect(rowOf(inspectorLines(s, '0,1'), 'Level 2')).toBeUndefined();
  });

  it('makes a site its cell’s heading with the propolis it holds: a further copy’s, dearer', () => {
    const s = acted({ ...lilith(), strength: { ...lilith().strength, propolis: 3 } }, ...['1,0', '0,1', '3,2'].map((cell) => ({ type: 'place' as const, kind: 'armoury' as const, cell, at: 0 })));
    expect(inspectorLines(s, '3,2')[0]).toMatch(/^Armoury site · 2 propolis · /);
  });

  it('makes a site its cell’s heading with its points, and says what it waits for', () => {
    const s = acted(lilith(), { type: 'place', kind: 'armoury', cell: '3,2', at: 0 });
    expect(inspectorLines(s, '3,2')[0]).toMatch(/^Armoury site · 1 propolis · Lilith’s · depth \d+ · waits for its ground$/);
  });

  it('shows at most four facts on any cell of a new game, struck or not', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).facts.length, key).toBeLessThanOrEqual(4);
  });
});
