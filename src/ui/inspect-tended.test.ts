import { describe, expect, it } from 'vitest';
import { advance, advanceTo, alarmReadout, heartOf, HEART, initialState, shellById, workingNow, type GameState } from '../engine/engine';
import { raised, trained } from '../engine/ground.test-helper';
import { FRONT, onFront } from '../engine/laying.test-helper';
import { inspection, inspectorLines } from './inspect';

/**
 * The Inspector's card for the tended hive (#348; a card since #382): a held
 * cell leads with the work toward its next level, then its workers, honey
 * and, on the front, its walls; whether her next raid strikes it, and
 * whether a wall stands the husk, is under its heading; a building is its cell's heading, with what it gives;
 * her heart has her alarm.
 */

const lilith = (): GameState => advanceTo(initialState(0, 'lilith'), 0);

/** Lilith's front held (`onFront`), each cell named with that many walls' wax. */
const walled = (walls: Record<string, number>): GameState => {
  const s = onFront();
  const { takes } = alarmReadout(s)!;
  return { ...s, wax: Object.fromEntries(Object.entries(walls).map(([key, n]) => [key, n * takes])) };
};

/** The line of `lines` labelled `label`, or undefined. */
const rowOf = (lines: readonly string[], label: string): string | undefined => lines.find((l) => l.startsWith(`${label} · `));

describe('the Inspector of the tended hive (#348, #382)', () => {
  it('reads a held cell of the front: its level in its heading, the work to the next as its lead, then workers, honey and walls', () => {
    // Lilith's front held past the Heart's ring, 3,-1 with three walls, each the wax a husk takes.
    const lines = inspectorLines(walled({ '3,-1': 3 }), '3,-1');
    expect(lines[0]).toBe('Cell · level 0 · the hive’s · depth 3 · on the front');
    expect(lines.slice(1).map((l) => l.split(' · ')[0])).toEqual(['To level 1', 'Workers', 'Honey', 'Walls']);
    expect(rowOf(lines, 'Walls')).toBe('Walls · 3/3');
  });

  it('never writes ground or her name as a kind of cell, on any cell of a new game', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).title, key).toMatch(/^(Cell|Heart|Lilith’s heart|Deposit ×\d+|Malphas|Bael|Buer)$/);
  });

  it('says under its heading that her next raid strikes a cell of the front, and that one with no whole wall falls to it', () => {
    const every = Object.fromEntries(FRONT.map((key) => [key, 3]));
    const short = inspectorLines(walled({ ...every, '3,-1': 0.6 }), '3,-1');
    expect(short[0]).toBe('Cell · level 0 · the hive’s · depth 3 · on the front · falls to her next raid');
    expect(rowOf(short, 'Walls')).toBe('Walls · 0/3');
    expect(inspectorLines(walled({ ...every, '3,-1': 1.6 }), '3,-1')[0]).toBe('Cell · level 0 · the hive’s · depth 3 · on the front · her next raid strikes it');
  });

  it('gives no walls on Propylaia, which sends no raids, nor on the Heart and the cells beside it, which none strikes', () => {
    expect(rowOf(inspectorLines(advanceTo(initialState(0), 0), '1,0'), 'Walls')).toBeUndefined();
    for (const key of [HEART, '1,0']) expect(rowOf(inspectorLines(lilith(), key), 'Walls'), key).toBeUndefined();
  });

  it('fills the lead’s bar with the work toward the next level, of which there is always one', () => {
    const s0 = lilith();
    const part = { ...s0, levels: { ...s0.levels, '1,0': { level: 1, work: 150 } } };
    expect(inspection(part, '1,0').lead).toMatchObject({ label: 'To level 2', value: '150 / 465', fill: 150 / 465 });
    const high = { ...s0, levels: { ...s0.levels, '1,0': { level: 40, work: 0 } } };
    expect(inspection(high, '1,0').lead).toMatchObject({ label: 'To level 41', fill: 0 });
    expect(inspection(high, '1,0').note).toBe('level 40');
  });

  it('leads the Heart with its hatching, the bar the part of the next bee hatched', () => {
    const s0 = lilith();
    const s = { ...s0, hive: { ...s0.hive, brood: 12.25 } };
    expect(inspection(s, HEART).lead).toMatchObject({ label: 'Hatching', fill: 0.25 });
    expect(inspection(s, HEART).facts.map((f) => f.label)).toEqual(['Workers', 'Honey']);
  });

  it('reads her heart by her name, with her alarm as its second line', () => {
    // A new game: alarm 0, a husk every 90 s taking 52 wax. What the next step brings is the panel's.
    const lines = inspectorLines(lilith(), heartOf(shellById('lilith')));
    expect(lines[0]).toBe('Lilith’s heart · depth 17');
    expect(rowOf(lines, 'Alarm')).toBe('Alarm · 0 · a husk every 90 s · each takes 52 wax');
    expect(rowOf(lines, 'Next step')).toBeUndefined();
  });

  it('gives her alarm only on her heart, and none on Propylaia', () => {
    expect(rowOf(inspectorLines(lilith(), '1,0'), 'Alarm')).toBeUndefined();
    const propylaia = advanceTo(initialState(0), 0);
    expect(rowOf(inspectorLines(propylaia, heartOf(shellById('propylaia'))), 'Alarm')).toBeUndefined();
  });

  it('makes a building its cell’s heading with its level, and says what it trains', () => {
    const s = trained(raised(lilith(), { nursery: 2 }), { nurses: 3 });
    const { cell } = s.buildings.nursery;
    const lines = inspectorLines(s, cell!);
    expect(lines[0]).toBe('Nursery · level 2 · the hive’s · depth 1 · on the front');
    expect(lines[1]).toMatch(/^Cell level 0 → 1 · \d+ \/ 300/);
    const { room, every } = workingNow(s).nursery;
    expect(rowOf(lines, 'Trains')).toBe(`Trains · nurses · 3 of ${room} · next in 0:${Math.ceil(every)}`);
    // The clock runs with the hive, a second at a time and between steps.
    const read = (at: GameState) => rowOf(inspectorLines(at, cell!), 'Trains');
    expect(read(advance(s, 5, 'focus'))).toBe(`Trains · nurses · 3 of ${room} · next in 0:${String(Math.ceil(every) - 5).padStart(2, '0')}`);
  });

  it('writes the free levels its planet gives beside those raised', () => {
    const s = { ...raised(lilith(), { armoury: 12 }), planetTime: { Mars: 3 * 3600 } };
    expect(inspection(s, s.buildings.armoury.cell!).note).toBe(`level 12 + ${workingNow(s).armoury.free}`);
  });

  it('says a building is stopped on a cell she took', () => {
    const s = raised(lilith(), { armoury: 2 });
    const cell = s.buildings.armoury.cell!;
    const lost = { ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' as const } } } };
    expect(inspectorLines(lost, cell)[0]).toBe('Armoury · level 2 · Lilith’s · depth 1 · stopped');
    expect(rowOf(inspectorLines(lost, cell), 'Trains')).toMatch(/^Trains · soldiers · 0 of \d+ · none while stopped$/);
  });

  it('heads the Heart with its level once raised', () => {
    expect(inspection(lilith(), HEART).note).toBeNull();
    expect(inspection(raised(lilith(), { heart: 3 }), HEART).note).toBe('level 3');
  });

  it('shows at most four facts on any cell of a new game, struck or not', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).facts.length, key).toBeLessThanOrEqual(4);
  });
});
