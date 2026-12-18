// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';

/**
 * Push back in plain form (spec 02, The tended hive, Push back; spec 04,
 * Orders, Walls to keep; #344): the wax section of the tending panel, her
 * alarm with what its next step brings, each cell of the front's walls on
 * the map, and a husk in flight.
 */

/** The App drawn through a host on a fake clock, from `state` (a new game on Lilith unless given), its Opening seen and a Writing habit (h1) made. */
function play(state: GameState = initialState(0, 'lilith')) {
  let t = 0;
  const steps: Action[] = [
    { type: 'seeOpening', at: 0 },
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
  ];
  const host = createHost(steps.reduce(apply, advanceTo(state, 0)), t);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  draw();
  return {
    host,
    root,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const section = (root: Element) => root.querySelector('[aria-label="Wax"]');
const lines = (root: Element) => [...(section(root)?.querySelectorAll('.order') ?? [])].map((l) => text(l));
const tick = (root: Element) => section(root)!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
const step = (root: Element, name: string) => section(root)!.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const sectionHeads = (root: Element) => [...root.querySelectorAll('.panel .section-head')].map((h) => text(h));
const mapMark = (root: Element, selector: string) => root.querySelector(`svg.map ${selector}`);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the wax section (spec 04, Orders, Walls to keep)', () => {
  it('follows the orders on Lilith: her alarm and its next step, her next husk, every wall kept, and the front’s walls', () => {
    const app = play();
    expect(sectionHeads(app.root).slice(0, 2)).toEqual(['Orders', 'Wax']);
    // A new game: alarm 0, a husk every 240 s taking 100 wax; the next step, every 240 × 0.97 = 232.8 s taking 100 × 1.063 = 106.
    // Her starting ground stands full at 3 walls of 100 each; the husk's 100 doesn't break them.
    expect(lines(app.root)).toEqual([
      'Her alarm · 0 · a husk every 240 s · takes 100 wax',
      'Next step · 1 · every 233 s · takes 106 wax',
      'Next husk · in 240 s',
      'Walls kept · every wall · 3',
      '0,1 · 3 of 3 walls · 300 wax',
      '1,-1 · 3 of 3 walls · 300 wax',
      '1,0 · 3 of 3 walls · 300 wax',
    ]);
    expect(tick(app.root).checked).toBe(true);
  });

  it('is not drawn on Propylaia, which sends no husks', () => {
    const app = play(initialState(0, 'propylaia'));
    expect(section(app.root)).toBeNull();
    expect(sectionHeads(app.root)).not.toContain('Wax');
  });

  it('keeps a number of walls once unticked, stepped by its −/+ pair, and waits for tending', () => {
    const app = play();
    tick(app.root).click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe(3);
    expect(lines(app.root)[3]).toBe('Walls kept · 3 · 3 of 3');
    step(app.root, 'Keep fewer walls').click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe(2);
    expect(lines(app.root)[3]).toBe('Walls kept · 2 · 2 of 3');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 16 });
    app.pass(16);
    expect(tick(app.root).disabled).toBe(true);
    expect(step(app.root, 'Keep more walls').disabled).toBe(true);
  });
});

describe('push back on the map (spec 02, The tended hive, Push back)', () => {
  it('writes each cell of the front’s walls, full of what it can hold', () => {
    const app = play();
    const walls = mapMark(app.root, '[data-walls="1,0"]');
    expect(text(walls)).toBe('3/3');
    expect(walls?.getAttribute('data-holds')).toBe('3');
    expect(mapMark(app.root, '[data-walls="0,0"]')).toBeNull();
  });

  it('draws a husk in flight on the cell it flies at, with the seconds it has left', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    // Her first husk leaves at 240 s; a second later it is in flight.
    app.pass(241_000);
    const husk = app.root.querySelector('svg.map [data-husk]');
    expect(husk).not.toBeNull();
    expect(app.host.state.value.husks.flying).toHaveLength(1);
    const { target, left } = app.host.state.value.husks.flying[0]!;
    expect(husk!.getAttribute('data-husk')).toBe(target);
    expect(text(husk)).toBe(`husk · ${left} s`);
    expect(lines(app.root)[2]).toMatch(/^Next husk · in \d+ s · 1 in flight$/);
  });
});
