import { describe, expect, it } from 'vitest';
import { advanceTo, unrestReadout, heartOf, HEART, initialState, shellById, workingNow, type GameState } from '../engine/engine';
import { army, crafted, raised, trained } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { FRONT, onFront } from '../engine/laying.test-helper';
import { inspection, inspectorLines } from './inspect';
import { sumOn } from './inspectWork';

/**
 * The Inspector's card for the tended hive (#348; a card since #382): a held
 * cell leads with the work toward its next level, then its workers, honey
 * and, on the front, its walls; whether the shell's next surge strikes it, and
 * whether a wall stands the husk, is under its heading; a building is its cell's heading, with what it gives;
 * the shell's heart has its unrest.
 */

const lilith = (): GameState => advanceTo(initialState(0, 'lilith'), 0);

/** Lilith's front held (`onFront`), each cell named with that many walls' wax. */
const walled = (walls: Record<string, number>): GameState => {
  const s = onFront();
  const { takes } = unrestReadout(s)!;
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

  it('never writes ground or the shell’s name as a kind of cell, on any cell of a new game', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).title, key).toMatch(/^(Cell|Heart|Galleria’s heart|Deposit ×\d+|Malphas|Bael|Buer)$/);
  });

  it('says under its heading that the next surge strikes a cell of the front, and that one with no whole wall falls to it', () => {
    const every = Object.fromEntries(FRONT.map((key) => [key, 3]));
    const short = inspectorLines(walled({ ...every, '3,-1': 0.6 }), '3,-1');
    expect(short[0]).toBe('Cell · level 0 · the hive’s · depth 3 · on the front · falls to the next surge');
    expect(rowOf(short, 'Walls')).toBe('Walls · 0/3');
    expect(inspectorLines(walled({ ...every, '3,-1': 1.6 }), '3,-1')[0]).toBe('Cell · level 0 · the hive’s · depth 3 · on the front · the next surge strikes it');
  });

  it('gives no walls on Propylaia, which sends no surges, nor on the Heart and the cells beside it, which none strikes', () => {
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
    expect([inspection(s, HEART).crews.map((c) => c.name), inspection(s, HEART).facts.map((f) => f.label)]).toEqual([['Workers'], ['Honey']]);
  });

  it('reads the shell’s heart by its name, with its unrest as its second line', () => {
    // A new game: unrest 0, a husk every 90 s taking 70 wax. What the next step brings is the panel's.
    const lines = inspectorLines(lilith(), heartOf(shellById('lilith')));
    expect(lines[0]).toBe('Galleria’s heart · depth 17');
    expect(rowOf(lines, 'Unrest')).toBe('Unrest · 0 · a husk every 90 s · each takes 70 wax');
    expect(rowOf(lines, 'Next step')).toBeUndefined();
  });

  it('gives the shell’s unrest only on its heart, and none on Propylaia', () => {
    expect(rowOf(inspectorLines(lilith(), '1,0'), 'Unrest')).toBeUndefined();
    const propylaia = advanceTo(initialState(0), 0);
    expect(rowOf(inspectorLines(propylaia, heartOf(shellById('propylaia'))), 'Unrest')).toBeUndefined();
  });

  it('writes a sum that adds up as read, whatever the numbers are rounded to, on every cell being worn', () => {
    const number = (t: string): number => Number(t.replace(/\s/g, '').replace('−', '-').replace('/s', ''));
    for (const [soldiers, hold] of [[40, 40], [90, 400], [150, 4000]] as const) {
      const s0 = army(crafted({}, 200), soldiers);
      const s = { ...s0, map: { ...s0.map, cells: Object.fromEntries(Object.entries(s0.map.cells).map(([k, c]) => [k, c.side === 'shell' ? { ...c, hold: D(hold) } : c])) } };
      const sums = Object.keys(s.map.cells).flatMap((key) => sumOn(s, key) ?? []);
      expect(sums.some((x) => !x.idle)).toBe(true);
      for (const { terms, net } of sums) expect(terms.reduce((n, t) => n + (t.sign === '−' ? -1 : 1) * number(t.value), 0)).toBeCloseTo(number(net), 6);
    }
  });

  it('says when a cell worn less than it recovers is whole again, and nothing of the kind of one that is', () => {
    const s = lilith();
    const [key, cell] = Object.entries(s.map.cells).find(([, c]) => c.side === 'shell')!;
    const worn = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...cell, hold: cell.hold.div(2) } } } };
    expect(inspection(s, key).lead.beside).toBeNull();
    expect(inspection(worn, key).lead.beside).toMatch(/^whole in (\d+ s|\d+:\d\d)$/);
  });

  it('gives a wall part laid its share, and when it stands while chandlers lay it', () => {
    const s = walled({ ...Object.fromEntries(FRONT.map((k) => [k, 3])), '3,-1': 1.6 });
    const bare = inspection(s, '3,-1').walls!;
    expect([bare.full, bare.holds, bare.next]).toEqual([1, 3, null]);
    expect(bare.part).toBeCloseTo(0.6, 9);
    const laid = trained(s, { chandlers: 4 });
    expect(inspection(raised(laid, { chandlery: 1 }), '3,-1').walls!.next).toMatch(/^next in /);
  });

  it('heads the Heart with its level once raised', () => {
    expect(inspection(lilith(), HEART).note).toBeNull();
    expect(inspection(raised(lilith(), { heart: 3 }), HEART).note).toBe('level 3');
    const practised = { ...raised(lilith(), { heart: 12 }), planetTime: { Sun: 3 * 3600 } };
    expect(inspection(practised, HEART).note).toBe(`level 12 + ${workingNow(practised).heart.free}`);
  });

  it('shows at most four facts on any cell of a new game, struck or not', () => {
    const s = lilith();
    for (const key of Object.keys(s.map.cells)) expect(inspection(s, key).facts.length, key).toBeLessThanOrEqual(4);
  });
});
