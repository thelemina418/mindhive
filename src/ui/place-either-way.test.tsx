// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, type GameState } from '../engine/engine';
import { busy } from './pointing.test-helper';

/**
 * A building is placed from either side (#369; `DESIGN.md`, the hive
 * screen): the kind and then the cell, or the cell and then the kind, from
 * the Build group or the Inspector, by pointer and by keyboard.
 */
function draw(state: GameState = busy()) {
  const host = createHost(advanceTo(state, 0), 0);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  render(<App state={host.state} dispatch={host.dispatch} now={() => 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  return { root, selected, host };
}

const settle = () => new Promise((r) => setTimeout(r, 0));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const cell = (root: Element, key: string) => root.querySelector<SVGGElement>(`svg.map [data-cell="${key}"]`)!;
const kind = (root: Element, name: string) => root.querySelector<HTMLButtonElement>(`.panel [data-row="kind:${name}"]`)!;
const armed = (root: Element) => [...root.querySelectorAll('.building-kind[aria-pressed="true"]')].map((b) => b.getAttribute('data-row'));
const offered = (root: Element) => [...root.querySelectorAll('.inspector-place button')].map((b) => text(b));
const offer = (root: Element, name: string) => [...root.querySelectorAll<HTMLButtonElement>('.inspector-place button')].find((b) => text(b) === name)!;
async function click(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  await settle();
}
/** A press of Enter on a cell of the map. */
async function enter(el: Element) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await settle();
}
/** A button pressed by keyboard: the browser's click for Enter or Space, which carries no count of clicks. */
async function keyed(el: HTMLElement) {
  el.focus();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
  await settle();
}

afterEach(() => {
  document.body.innerHTML = '';
});

// `busy()` has one measure of propolis free; 2,0 is held and open, 9,0 is hers under a site, 3,-1 is hers and open.
describe('the kind and then the cell (#369)', () => {
  it('by pointer, as before: the kind is armed, and the cell clicked takes it', async () => {
    const { root, host } = draw();
    await click(kind(root, 'lodge'));
    expect(armed(root)).toEqual(['kind:lodge']);
    expect(host.state.value.buildings['2,0']).toBeUndefined();
    await click(cell(root, '2,0'));
    expect(host.state.value.buildings['2,0']).toBe('lodge');
  });

  it('by keyboard: the kind’s button pressed, the map walked to, Enter on the cell', async () => {
    const { root, host } = draw();
    await keyed(kind(root, 'lodge'));
    expect(armed(root)).toEqual(['kind:lodge']);
    cell(root, '2,0').focus();
    await enter(cell(root, '2,0'));
    expect(host.state.value.buildings['2,0']).toBe('lodge');
  });
});

describe('the cell and then the kind (#369)', () => {
  it('from the Build group: with a cell selected that would take it, a kind says so and places it there at once', async () => {
    const { root, host } = draw();
    expect(text(kind(root, 'lodge'))).toBe('lodge · 1 propolis');
    await click(cell(root, '2,0'));
    expect(text(kind(root, 'lodge'))).toBe('lodge · here · 1 propolis');
    expect(kind(root, 'lodge').getAttribute('aria-label')).toBe('Place a lodge here, 1 propolis');
    await click(kind(root, 'lodge'));
    expect(host.state.value.buildings['2,0']).toBe('lodge');
    // Placed, not armed; and the cell is taken, so the kinds read as they did.
    expect(armed(root)).toEqual([]);
    expect(text(kind(root, 'armoury'))).toBe('armoury · 1 propolis');
    // A third nursery is a further copy, dearer (spec 04, Late buildings).
    expect(text(kind(root, 'nursery'))).toBe('nursery · 2 propolis');
  });

  it('from the Build group, on her ground: the kind is marked as a site', async () => {
    const { root, host } = draw();
    await click(cell(root, '3,-1'));
    await click(kind(root, 'lodge'));
    expect(host.state.value.sites['3,-1']).toBe('lodge');
  });

  it('from the Inspector: `Place` and a button for each kind the cell would take', async () => {
    const { root, host } = draw();
    expect(root.querySelector('.inspector-place')).toBeNull();
    await click(cell(root, '2,0'));
    expect(root.querySelector('.inspector-place')!.getAttribute('aria-label')).toBe('Place a building here');
    // Not a third nursery: its copy costs 2, and one measure is free (spec 04, Late buildings).
    expect(offered(root)).toEqual(['lodge', 'armoury', 'chandlery']);
    await click(offer(root, 'chandlery'));
    expect(host.state.value.buildings['2,0']).toBe('chandlery');
    // The cell is taken and the last point spent: nothing more is offered there.
    expect(root.querySelector('.inspector-place')).toBeNull();
  });

  it('by keyboard: Enter on the cell, then the kind’s button, and focus goes back to the cell', async () => {
    const { root, host, selected } = draw();
    cell(root, '2,0').focus();
    await enter(cell(root, '2,0'));
    expect(selected.value).toBe('2,0');
    await keyed(offer(root, 'lodge'));
    expect(host.state.value.buildings['2,0']).toBe('lodge');
    expect(document.activeElement).toBe(cell(root, '2,0'));
  });

  it('by keyboard from the Build group: Enter on the cell, then the kind’s button', async () => {
    const { root, host } = draw();
    cell(root, '2,0').focus();
    await enter(cell(root, '2,0'));
    await keyed(kind(root, 'armoury'));
    expect(host.state.value.buildings['2,0']).toBe('armoury');
  });

  it('offers nothing on a cell that would take none: the Heart, a cell built on, or with no point free', async () => {
    const { root, host } = draw();
    for (const key of ['0,0', '1,0', '9,0']) {
      await click(cell(root, key));
      expect(root.querySelector('.inspector-place'), key).toBeNull();
      expect(root.querySelector('.building-kind[data-here]'), key).toBeNull();
    }
    // There, a kind's button arms it, as with no cell selected.
    await click(kind(root, 'lodge'));
    expect(armed(root)).toEqual(['kind:lodge']);
    await click(kind(root, 'lodge'));
    await click(cell(root, '2,0'));
    await click(offer(root, 'armoury'));
    expect(host.state.value.buildings['2,0']).toBe('armoury');
    await click(cell(root, '2,-1'));
    expect(root.querySelector('.inspector-place')).toBeNull();
  });

  it('with a kind armed the kinds keep to the kind first: another kind’s button arms that one', async () => {
    const { root, host, selected } = draw();
    await click(kind(root, 'lodge'));
    selected.value = '2,0';
    await settle();
    expect(root.querySelector('.building-kind[data-here]')).toBeNull();
    await click(kind(root, 'nursery'));
    expect(armed(root)).toEqual(['kind:nursery']);
    expect(host.state.value.buildings['2,0']).toBeUndefined();
  });

  it('waits for tending, as placing does: in focus neither side offers it', async () => {
    const { root, host, selected } = draw();
    host.dispatch({ type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    host.dispatch({ type: 'beginFocus', habit: host.state.value.habits[0]!.id, minutes: 50, at: 0 });
    selected.value = '2,0';
    await settle();
    expect(root.querySelector('.inspector-place')).toBeNull();
    expect(root.querySelector('.building-kind[data-here]')).toBeNull();
  });
});
