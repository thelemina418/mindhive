// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HEART, type BuildingKind, type GameState } from '../engine/engine';
import { raised } from '../engine/ground.test-helper';
import { inspectorLines } from './inspect';
import { opened, playing, type Playing } from './panel-play.test-helper';

/** Moving a building from the Inspector (spec 09, Buildings: movable free in tending; the Heart never moves). */

/** A new game on Lilith with a lodge standing on 1,-1 and a nursery on 0,1; 1,0 is held and free. */
const tended = (): GameState => {
  const s = raised(opened('lilith'), { lodge: 1, nursery: 1 });
  return { ...s, buildings: { ...s.buildings, lodge: { level: 1, cell: '1,-1' }, nursery: { level: 1, cell: '0,1' } } };
};

const cell = (app: Playing, key: string) => app.root.querySelector(`svg.map [data-cell="${key}"]`);
const inspector = (app: Playing) => app.root.querySelector('[aria-label="Inspector"]');
const actions = (app: Playing) => [...(inspector(app)?.querySelectorAll('.inspector-actions button') ?? [])].map((b) => b.textContent?.trim());
const move = (app: Playing) => [...(inspector(app)?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === 'Move') ?? null;
const armed = (app: Playing) => move(app)?.getAttribute('aria-pressed');
const stands = (app: Playing, kind: BuildingKind) => app.host.state.value.buildings[kind].cell;
const mark = (app: Playing, kind: BuildingKind) => app.root.querySelector(`svg.map [data-building="${kind}"]`)?.closest('[data-cell]')?.getAttribute('data-cell');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('moving a building from the Inspector', () => {
  it('offers Move on a building’s cell in tending, and not on a cell without one nor on the Heart', () => {
    const app = playing(tended());
    app.click(cell(app, '0,1'));
    expect(actions(app)).toEqual(['Beeline', 'Move']);
    // A card: its heading, its lead, at most four facts, its second line.
    expect(inspectorLines(app.host.state.value, '0,1').length).toBeLessThanOrEqual(7);
    app.click(cell(app, '1,0'));
    expect(actions(app)).toEqual(['Beeline']);
    app.click(cell(app, HEART));
    expect(move(app)).toBeNull();
  });

  it('moves the building with Move, then a click on a free held cell, and pays nothing', () => {
    const app = playing(tended());
    const { honey } = app.host.state.value;
    app.click(cell(app, '1,-1'));
    app.click(move(app));
    expect(armed(app)).toBe('true');
    app.click(cell(app, '1,0'));
    expect([stands(app, 'lodge'), stands(app, 'nursery')]).toEqual(['1,0', '0,1']);
    expect([mark(app, 'lodge'), mark(app, 'nursery')]).toEqual(['1,0', '0,1']);
    expect(app.host.state.value.buildings.lodge.level).toBe(1);
    expect(app.host.state.value.honey).toEqual(honey);
    // The Inspector follows the building to its new cell, the pick spent.
    expect(app.selected.value).toBe('1,0');
    expect(armed(app)).toBe('false');
    app.click(cell(app, '1,-1'));
    expect(stands(app, 'lodge')).toBe('1,0');
  });

  it('cancels the pick on a click anywhere else, and on Esc', async () => {
    const app = playing(tended());
    app.click(cell(app, '1,-1'));
    app.click(move(app));
    // A cell with a building: no move, the pick cancelled, that cell inspected.
    app.click(cell(app, '0,1'));
    expect(stands(app, 'lodge')).toBe('1,-1');
    expect(app.selected.value).toBe('0,1');
    app.click(cell(app, '1,0'));
    expect(stands(app, 'lodge')).toBe('1,-1');
    // Off the map: the pick cancelled too, listened for once the frame's effects have run.
    app.click(cell(app, '1,-1'));
    app.click(move(app));
    await vi.waitFor(() => {
      app.click(inspector(app));
      expect(armed(app)).toBe('false');
    });
    app.click(cell(app, '1,0'));
    expect(stands(app, 'lodge')).toBe('1,-1');
    app.click(cell(app, '1,-1'));
    app.click(move(app));
    expect(armed(app)).toBe('true');
    await vi.waitFor(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      app.pass(16);
      expect(armed(app)).toBe('false');
    });
  });

  it('draws Move disabled with no free held cell to move to', () => {
    // An armoury on the last of the three cells held beside the Heart.
    const s = raised(tended(), { armoury: 1 });
    const app = playing(s);
    expect(stands(app, 'armoury')).toBe('1,0');
    app.click(cell(app, '0,1'));
    expect(move(app)?.hasAttribute('disabled')).toBe(true);
  });

  it('offers no Move in focus', () => {
    const app = playing(tended());
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(1000);
    app.click(cell(app, '0,1'));
    expect(inspector(app)).not.toBeNull();
    expect(actions(app)).toEqual([]);
  });
});

describe('the Inspector’s slot (DESIGN.md, The No-Shift Rule)', () => {
  it('is on the hive screen with nothing selected, empty, and a second click on the cell inspected clears it', () => {
    const app = playing(tended());
    expect(inspector(app)?.getAttribute('data-empty')).toBe('true');
    expect(inspector(app)?.childElementCount).toBe(0);
    app.click(cell(app, HEART));
    expect(app.selected.value).toBe(HEART);
    expect(inspector(app)?.hasAttribute('data-empty')).toBe(false);
    app.click(cell(app, HEART));
    expect(app.selected.value).toBeNull();
    expect(inspector(app)?.getAttribute('data-empty')).toBe('true');
  });

  it('keeps a move armed from clearing it: a click on the building’s own cell spends the pick and keeps it inspected', () => {
    const app = playing(tended());
    app.click(cell(app, '1,-1'));
    app.click(move(app));
    app.click(cell(app, '1,-1'));
    expect(app.selected.value).toBe('1,-1');
    expect(armed(app)).toBe('false');
  });

  it('puts a building’s own mark on the Inspector’s plate and behind the card, dashed on her side once she has stopped it, and the side’s symbol on any other cell (#497)', () => {
    const app = playing(tended());
    const marks = () => [...app.root.querySelectorAll('.inspector :is(.plate, .ghost)')].map((e) => [e.querySelector('[data-sign]')?.getAttribute('data-sign') ?? null, e.querySelector('svg.stopped') !== null]);
    app.click(cell(app, '1,-1'));
    expect(marks()).toEqual([['lodge', false], ['lodge', false]]);
    app.click(cell(app, '1,0'));
    expect(marks()).toEqual([[null, false], [null, false]]);
    const s = tended();
    const lost = playing({ ...s, map: { ...s.map, cells: { ...s.map.cells, '1,-1': { ...s.map.cells['1,-1']!, side: 'shell' } } } });
    lost.click(cell(lost, '1,-1'));
    expect(lost.root.querySelector('.inspector')?.getAttribute('data-side')).toBe('shell');
    expect(lost.root.querySelector('.inspector .plate svg.stopped [data-sign="lodge"]')).not.toBeNull();
  });
});
