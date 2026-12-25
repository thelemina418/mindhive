import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';
import { SAVE_VERSION } from './migrations';
import { groundOf, heartOf, HEART, initialState, layOut, mapCells, shellById, shellOf, strikePlanOf, type Cell, type GameState } from '../engine/engine';
import { rectangle } from '../engine/formation';
import { D } from '../engine/num';
import { RECTANGLES_BEFORE_304 } from '../engine/shells';
import { untimedSession, fallAndSwarm } from '../engine/climb.test-helper';
import { army, builtUp } from '../engine/ground.test-helper';

const MIN = 60_000;
const GAMALIEL = shellById('gamaliel');
/** Gamaliel as she stood before #304: 16 columns by 9 rows. */
const RECTANGLE = groundOf(GAMALIEL, Object.fromEntries(rectangle(RECTANGLES_BEFORE_304.columns[1], RECTANGLES_BEFORE_304.rows[1]).cells.map((key) => [key, {}])));

/** An attempt on Gamaliel saved before #304, mid-attempt on her rectangle (seed 5), with 400 bees. */
const onRectangle = (cells: Record<string, Partial<Cell>> = {}): GameState => {
  const s = initialState(5, 'gamaliel');
  const map = layOut(5, RECTANGLE);
  const all = { ...map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...map, cells: all }, hive: { ...s.hive, brood: 400 } };
};

/** `onRectangle` with an armoury and its soldiers, for play. */
const armed = (cells: Record<string, Partial<Cell>> = {}): GameState => army(onRectangle(cells), 8);

describe('an attempt saved on a rectangle before #304 (spec 02, Formations)', () => {
  it('loads as saved, no save re-laid: the save shape is unchanged', () => {
    const state = onRectangle();
    expect(Object.keys(state.map.cells)).toHaveLength(16 * 9);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    const loaded = createSaveStore(fakeStorage()).importText(text);
    expect(loaded).toEqual({ ok: true, state });
  });

  it('plays on from the map’s own cells, her heart the rectangle’s', () => {
    // Her holds beat 4 soldiers to an edge (#341): the cell the aim points at, struck down by hand to 0.01, is taken outright.
    const lead = strikePlanOf(armed()).lead!;
    const ordered = armed({ [lead]: { hold: D(0.01) } });
    const played = untimedSession(ordered, 0, 20 * MIN);
    expect(shellOf(played)).toBe(RECTANGLE);
    expect(heartOf(shellOf(played))).toBe('15,0');
    expect(Object.keys(played.map.cells).sort()).toEqual(mapCells(RECTANGLE).map((p) => p.key).sort());
    expect(played.hive.cellsTaken).toBeGreaterThan(0);
  });

  it('falls at the rectangle’s heart, and the next attempt lays out her formation', () => {
    const heart = heartOf(RECTANGLE);
    const last = builtUp(armed(Object.fromEntries(mapCells(RECTANGLE).map(({ key }) => [key, key === heart ? { hold: D(0.01) } : { side: 'hive' as const, yield: 1 as const }]))));
    const arrived = fallAndSwarm(last);
    expect(arrived.ladder.defeats.map((d) => d.shell)).toContain('gamaliel');
    const next = shellOf(arrived);
    expect(next.formation).toBe(shellById(next.id).formation);
    expect(Object.keys(arrived.map.cells).sort()).toEqual([...next.formation.cells].sort());
    expect(arrived.map.cells[HEART]!.side).toBe('hive');
  });
});
