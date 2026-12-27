// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, type GameState } from '../engine/engine';
import { cellsOf, rowsOn, type Row } from './pointing';
import { opened } from './panel-play.test-helper';
import { busy, ROWS } from './pointing.test-helper';

/**
 * The panel and the map point at each other (#369; ADR 0024; `DESIGN.md`,
 * the hive screen): a row pointed at or focused rings its cells on the map,
 * a selected cell rings the rows that act on it, the ring is the pencil's
 * and never the focus ring or the selected outline, and the map is walked
 * and acted on by keyboard.
 */
function draw(state: GameState = busy(true)) {
  const host = createHost(advanceTo(state, 0), 0);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const again = () => render(<App state={host.state} dispatch={host.dispatch} now={() => 0} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  again();
  // The builders' settings opened: their priority's row is in them.
  root.querySelector<HTMLButtonElement>('.panel button.staff[data-row="builders"]')?.click();
  again();
  return { root, selected, host };
}

const css = (name: string) => readFileSync(join(import.meta.dirname, name), 'utf8');
const settle = () => new Promise((r) => setTimeout(r, 0));
const row = (root: Element, name: Row) => root.querySelector<HTMLElement>(`.panel [data-row="${name}"]`)!;
const cell = (root: Element, key: string) => root.querySelector<SVGGElement>(`svg.map [data-cell="${key}"]`)!;
/** The cells ringed for a row, by key. */
const linked = (root: Element) => [...root.querySelectorAll('svg.map .linked [data-linked]')].map((g) => g.getAttribute('data-linked')).sort();
/** The rows drawn ringed. */
const ringed = (root: Element) => [...root.querySelectorAll('.panel [data-ringed]')].map((el) => el.getAttribute('data-row'));

async function over(el: Element, pointerType = 'mouse') {
  el.dispatchEvent(new PointerEvent('pointerover', { pointerType, bubbles: true }));
  await settle();
}
async function leave(el: Element) {
  el.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', bubbles: false }));
  await settle();
}
async function press(el: Element, key: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a row rings its cells (#369)', () => {
  it('names every row that acts on cells, once', () => {
    const { root } = draw();
    for (const name of ROWS) expect(root.querySelectorAll(`.panel [data-row="${name}"]`).length, name).toBe(1);
    // No row is in the tab order for it: its own controls are.
    expect(root.querySelector('.panel [data-row][tabindex]')).toBeNull();
  });

  it('pointed at with a mouse: each row’s cells take the pencil ring, and leaving the panel clears them', async () => {
    const { root, host } = draw();
    expect(linked(root)).toEqual([]);
    for (const name of ROWS) {
      await over(row(root, name));
      expect(linked(root), name).toEqual(cellsOf(host.state.value, name));
      expect(linked(root).length, name).toBeGreaterThan(0);
      // The row takes the ring too, so the mark has two ends.
      expect(row(root, name).hasAttribute('data-ringed'), name).toBe(true);
    }
    await leave(root.querySelector('.panel')!);
    expect(linked(root)).toEqual([]);
    expect(ringed(root)).toEqual([]);
  });

  it('pointed at inside the row counts: on its name, or on one of its controls', async () => {
    const { root, host } = draw();
    await over(row(root, 'builders').querySelector('.count')!);
    expect(linked(root)).toEqual(cellsOf(host.state.value, 'builders'));
    await over(row(root, 'priority').querySelector('.name')!);
    expect(linked(root)).toEqual(cellsOf(host.state.value, 'priority'));
    // A row that acts on no cell clears it.
    await over(root.querySelector('.panel [aria-label="Bees"] .section-head')!);
    expect(linked(root)).toEqual([]);
  });

  it('an aim’s word pointed at rings the cells that word would rank first', async () => {
    const { root, host } = draw(busy());
    for (const aim of ['wide', 'deposits', 'heart', 'beeline'] as const) {
      await over(row(root, `aim:${aim}`));
      expect(linked(root), aim).toEqual(cellsOf(host.state.value, `aim:${aim}`));
    }
  });

  it('a touch never points', async () => {
    const { root } = draw();
    await over(row(root, 'builders'), 'touch');
    expect(linked(root)).toEqual([]);
  });

  it('by keyboard too: focus on a row’s control does what pointing does, and leaving it clears', async () => {
    const { root, host } = draw();
    const control = row(root, 'builders');
    control.focus();
    await settle();
    expect(linked(root)).toEqual(cellsOf(host.state.value, 'builders'));
    expect(row(root, 'builders').hasAttribute('data-ringed')).toBe(true);
    control.blur();
    await settle();
    expect(linked(root)).toEqual([]);
    // A building's own controls ring the cell it stands on.
    const queue = row(root, 'building:nursery').querySelector<HTMLButtonElement>('button.lever-price')!;
    queue.focus();
    await settle();
    expect(linked(root)).toEqual(cellsOf(host.state.value, 'building:nursery'));
    queue.blur();
    await settle();
    expect(linked(root)).toEqual([]);
  });

  it('a row with no cells rings nothing, itself included', async () => {
    // No lodge raised: its entry is there, and rings no cell.
    const { root, host } = draw(opened());
    expect(cellsOf(host.state.value, 'building:lodge')).toEqual([]);
    await over(row(root, 'building:lodge'));
    expect(linked(root)).toEqual([]);
    expect(ringed(root)).toEqual([]);
  });

  it('in focus the rows that show still ring their cells', async () => {
    const { root, host } = draw();
    host.dispatch({ type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: host.state.value.habits[0]!.id, minutes: 50, at: 0 });
    await settle();
    const shown = ROWS.filter((name) => root.querySelector(`.panel [data-row="${name}"]`) !== null);
    for (const name of shown) {
      await over(row(root, name));
      expect(linked(root), name).toEqual(cellsOf(host.state.value, name));
    }
  });
});

describe('a selected cell rings its rows (#369)', () => {
  it('rings the rows that act on it, and none once it is cleared', async () => {
    const { root, selected, host } = draw();
    expect(ringed(root)).toEqual([]);
    for (const key of ['1,0', '1,-1', '0,1', host.state.value.orders.beeline!.cells[0]!]) {
      selected.value = key;
      await settle();
      expect(ringed(root).sort(), key).toEqual([...rowsOn(host.state.value, key)].sort());
      expect(ringed(root).length, key).toBeGreaterThan(0);
    }
    selected.value = null;
    await settle();
    expect(ringed(root)).toEqual([]);
  });

  it('by a click on the map, while the Inspector says what the cell is', async () => {
    const { root, host } = draw();
    cell(root, '0,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle();
    expect(ringed(root).sort()).toEqual([...rowsOn(host.state.value, '0,0')].sort());
    expect(root.querySelector('.inspector')!.textContent).toContain('Heart');
  });

  it('a planet selected in the planet row rings none', async () => {
    const { root, selected } = draw();
    selected.value = 'Moon';
    await settle();
    expect(ringed(root)).toEqual([]);
  });
});

describe('the ring is one mark (#369)', () => {
  it('on the map it is the pencil’s, never the selected outline or the focus ring', async () => {
    const { root, selected } = draw();
    selected.value = '1,0';
    await over(row(root, 'building:nursery'));
    const rings = [...root.querySelectorAll('svg.map .linked [data-linked]')];
    expect(rings.length).toBe(1);
    for (const g of rings) {
      expect(g.querySelector('.pencil ellipse.line')).not.toBeNull();
      // As the row's own loop: no tail.
      expect(g.querySelector('.tail')).toBeNull();
      expect(g.querySelector('.picked, .focus-ring')).toBeNull();
    }
    // The selected cell keeps its outline, a different mark, and selection alone draws no pencil.
    expect(cell(root, '1,0').querySelector('.picked')).not.toBeNull();
    await leave(root.querySelector('.panel')!);
    expect(root.querySelector('svg.map .linked')).toBeNull();
    expect(cell(root, '1,0').querySelector('.picked')).not.toBeNull();
  });

  it('in the stylesheets: a row’s ring, a control’s and a cell’s are the pencil’s line, the focus ring ink, and each is drawn on in under 200 ms', () => {
    const rule = (sheet: string, selector: string) => sheet.slice(sheet.indexOf(selector)).match(/\{([^}]*)\}/)![1]!;
    const rowRing = rule(css('panels.css'), '.panel [data-ringed]::after');
    const control = rule(css('controls.css'), 'button:not(:disabled):hover::after');
    expect(rowRing).toContain('border: 1.4px solid var(--pencil)');
    expect(control).toContain('border: 1.4px solid var(--pencil)');
    expect(rule(css('map.css'), '.pencil .line')).toContain('stroke: var(--pencil)');
    const focus = rule(css('controls.css'), '\n:focus-visible');
    expect(focus).toContain('var(--ink)');
    expect(focus).not.toContain('--pencil');
    expect(rule(css('map.css'), '.map .focus-ring .line')).toContain('stroke: var(--ink)');
    // Drawn on: each in under 200 ms, and at once with reduced motion.
    for (const [sheet, selector] of [['panels.css', '.panel [data-ringed]::after'], ['controls.css', 'button:not(:disabled):hover::after'], ['map-motion.css', '.map :is(.pointed, .linked) .pencil ellipse']] as const) {
      const ms = Number(rule(css(sheet), selector).match(/animation: [\w-]+ (\d+)ms/)![1]);
      expect(ms, selector).toBeLessThan(200);
      expect(css(sheet).slice(css(sheet).lastIndexOf('prefers-reduced-motion')), selector).toContain('animation: none');
    }
  });

  it('each stylesheet’s drawing-on has its own name, so neither undoes the other', () => {
    const names = (sheet: string) => [...sheet.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]!);
    expect(names(css('controls.css')).filter((n) => names(css('map-motion.css')).includes(n))).toEqual([]);
  });
});

describe('the map by keyboard (#369)', () => {
  const stops = (root: Element) => [...root.querySelectorAll('svg.map [data-cell][tabindex="0"]')].map((g) => g.getAttribute('data-cell'));

  it('is one stop in the tab order: the Heart, or the selected cell', async () => {
    const { root, selected } = draw();
    expect(stops(root)).toEqual(['0,0']);
    expect(root.querySelectorAll('svg.map [data-cell][tabindex="-1"]').length).toBe(root.querySelectorAll('svg.map [data-cell]').length - 1);
    selected.value = '1,0';
    await settle();
    expect(stops(root)).toEqual(['1,0']);
  });

  it('focus on a cell does what pointing does: the Inspector previews it, and the focus ring is drawn, never the pencil ring', async () => {
    const { root, selected } = draw();
    cell(root, '0,0').focus();
    await settle();
    expect(root.querySelector('.inspector')!.textContent).toContain('Heart');
    expect(selected.value).toBeNull();
    expect(root.querySelector('svg.map .focused')!.getAttribute('data-focused')).toBe('0,0');
    expect(root.querySelector('svg.map .focused .focus-ring')).not.toBeNull();
    expect(root.querySelector('svg.map .pointed')).toBeNull();
    cell(root, '0,0').blur();
    await settle();
    expect(root.querySelector('svg.map .focused')).toBeNull();
    expect(root.querySelector('.inspector')!.hasAttribute('data-empty')).toBe(true);
  });

  it('the arrows walk the cells, and Enter or Space selects the one focus is on', async () => {
    const { root, selected } = draw();
    cell(root, '0,0').focus();
    await press(cell(root, '0,0'), 'ArrowRight');
    expect(document.activeElement?.getAttribute('data-cell')).toBe('1,0');
    // The stop follows the walk, so Tab comes back to where it left.
    expect(stops(root)).toEqual(['1,0']);
    await press(cell(root, '1,0'), 'Enter');
    expect(selected.value).toBe('1,0');
    await press(cell(root, '1,0'), 'ArrowLeft');
    expect(document.activeElement?.getAttribute('data-cell')).toBe('0,0');
    await press(cell(root, '0,0'), ' ');
    expect(selected.value).toBe('0,0');
    // A second press on the selected cell clears it, as a second click does.
    await press(cell(root, '0,0'), ' ');
    expect(selected.value).toBeNull();
  });
});

describe('the last of the mouse and the keyboard used points (#524)', () => {
  const read = (root: Element) => root.querySelector('.inspector')?.textContent;
  const move = async (el: Element, type: string, x: number) => {
    el.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', bubbles: true, clientX: x, clientY: 10 }));
    await settle();
  };

  it('a cell walked to is read over a mouse lying on the map, though the map glides under it, until the mouse moves', async () => {
    const { root } = draw();
    await move(cell(root, '1,0'), 'pointermove', 10);
    await move(cell(root, '1,0'), 'pointerenter', 10);
    const byMouse = read(root);
    cell(root, '0,0').focus();
    await settle();
    const byKeys = read(root);
    expect(byKeys).not.toBe(byMouse);
    await move(cell(root, '2,0'), 'pointerenter', 10);
    expect(read(root)).toBe(byKeys);
    await move(cell(root, '1,0'), 'pointermove', 14);
    expect(read(root)).toBe(byMouse);
  });
});
