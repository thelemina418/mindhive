// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, HEART, initialState, type GameState } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

/**
 * The App drawn through a host on a fake clock, on Lilith (seed 5) with a
 * Running habit (h1) on ♂, and `planetTime` already credited: hours of play
 * are slow to reach, so they are spread over the state.
 */
function play(planetTime: GameState['planetTime']) {
  const t = 0;
  const seen = apply(apply(advanceTo(initialState(5, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });
  const host = createHost({ ...seen, planetTime }, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return { host, root, draw };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const talismanButton = (root: Element, planet: string) => root.querySelector<HTMLButtonElement>(`[aria-label="Planets"] button.talisman[data-planet="${planet}"]`);
const cell = (root: Element, key: string) => root.querySelector<SVGGElement>(`svg.map [data-cell="${key}"]`)!;
const drawn = (root: Element, key: string) => [...cell(root, key).querySelectorAll('.talisman')].map((t) => t.getAttribute('data-planet'));
const button = (root: Element, label: string) => [...root.querySelectorAll<HTMLButtonElement>('.inspector-actions button')].find((b) => text(b) === label);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('talismans on the screen (spec 07, Talismans)', () => {
  it('are armed in the planet row and placed by a click on a held cell, drawn there with the planet’s symbol', () => {
    // ♂ at level 5 (8h): two points.
    const app = play({ Mars: 8 * 3600 });
    const arm = talismanButton(app.root, 'Mars')!;
    expect(text(arm)).toBe('◇ 2');
    expect(talismanButton(app.root, 'Venus')).toBeNull();
    arm.click();
    app.draw();
    expect(talismanButton(app.root, 'Mars')!.getAttribute('aria-pressed')).toBe('true');
    cell(app.root, HEART).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.draw();
    expect(app.host.state.value.talismans).toEqual([{ planet: 'Mars', cell: HEART, points: 1 }]);
    expect(drawn(app.root, HEART)).toEqual(['Mars']);
    expect(text(talismanButton(app.root, 'Mars'))).toBe('◇ 1');
    // With none left in hand the button goes, so the row keeps its one line at 1280×800.
    app.host.dispatch({ type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    app.draw();
    expect(talismanButton(app.root, 'Mars')).toBeNull();
  });

  it('are read in the Inspector, with what each does, and moved or lifted from it', () => {
    const app = play({ Mars: 8 * 3600 });
    app.host.dispatch({ type: 'placeTalisman', planet: 'Mars', cell: '1,0', at: 0 });
    app.draw();
    cell(app.root, '1,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.draw();
    expect(inspectorText(app.root)).toContain('Talismans · ♂ strike ×1.1');
    // Its area ringed while it is selected: the cells beside it.
    expect(app.root.querySelectorAll('svg.map .related [data-related]').length).toBeGreaterThan(0);
    button(app.root, 'Move ♂')!.click();
    app.draw();
    cell(app.root, HEART).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.draw();
    expect(app.host.state.value.talismans).toEqual([{ planet: 'Mars', cell: HEART, points: 1 }]);
    button(app.root, 'Lift ♂')!.click();
    app.draw();
    expect(app.host.state.value.talismans).toEqual([]);
  });

  it('the planet’s card names its talismans: placed of its points, the next point’s level, and what one does', () => {
    const app = play({ Mars: 8 * 3600 });
    app.host.dispatch({ type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    app.draw();
    app.root.querySelector<HTMLButtonElement>('[aria-label="Planets"] button.planet[aria-label^="Mars"]')!.click();
    app.draw();
    expect(inspectorText(app.root)).toContain('Talismans · 1 of 2 placed · next at level 8 · each strike ×1.1 on its cell and beside it');
  });

  it('a 2-point or 3-point talisman is armed from its planet’s card, drawn with its mark, read and moved by its points', () => {
    // ♂ at level 8 (23h): three points.
    const app = play({ Mars: 23 * 3600 });
    app.root.querySelector<HTMLButtonElement>('[aria-label="Planets"] button.planet[aria-label^="Mars"]')!.click();
    app.draw();
    expect(inspectorText(app.root)).toContain('Rules · 2 points: soldiers strike two away · 3 points: no cap across its edges');
    button(app.root, 'Place ♂²')!.click();
    app.draw();
    expect(button(app.root, 'Place ♂²')!.getAttribute('aria-pressed')).toBe('true');
    cell(app.root, '1,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.draw();
    expect(app.host.state.value.talismans).toEqual([{ planet: 'Mars', cell: '1,0', points: 2 }]);
    expect(cell(app.root, '1,0').querySelector('.talisman')!.getAttribute('data-points')).toBe('2');
    expect(inspectorText(app.root)).toContain('Talismans · ♂² soldiers strike two away');
    button(app.root, 'Move ♂²')!.click();
    app.draw();
    cell(app.root, HEART).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.draw();
    expect(app.host.state.value.talismans).toEqual([{ planet: 'Mars', cell: HEART, points: 2 }]);
    // One point left: no 3-point to arm.
    app.root.querySelector<HTMLButtonElement>('[aria-label="Planets"] button.planet[aria-label^="Mars"]')!.click();
    app.draw();
    expect(button(app.root, 'Place ♂³')!.disabled).toBe(true);
  });
});
