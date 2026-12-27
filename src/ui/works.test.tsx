// @vitest-environment happy-dom
/** Ordering a Work in the panel on the cell selected, and the Works on the map (spec 09, Works; #536), drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { workOn, type GameState, type WorkKind } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';
import { opened, playing as drawn, textOf, type Playing } from './panel-play.test-helper';

const up: Playing[] = [];
const playing = (state: GameState): Playing => {
  const app = drawn(state);
  up.push(app);
  return app;
};
afterEach(async () => {
  for (const app of up.splice(0)) render(null, app.root);
  document.body.innerHTML = '';
  await new Promise((r) => setTimeout(r, 60));
});

/** Lilith with a Lodge at `lodge` and two builders. */
const hive = (lodge: number): GameState => {
  const s = opened('lilith');
  return { ...s, buildings: { ...s.buildings, lodge: { level: lodge } }, hive: { ...s.hive, trained: { ...s.hive.trained, builders: 2 } } };
};
const has = (s: GameState, cell: string, kind: WorkKind, stands: boolean): GameState => ({ ...s, groundworks: { [cell]: { kind, work: stands ? 0 : 300, stands } } });
const card = (app: Playing, name: string) => [...app.root.querySelectorAll<HTMLButtonElement>('.inspector-actions button')].find((b) => textOf(b) === name) ?? null;
const pick = (app: Playing, cell: string) => {
  app.selected.value = cell;
  app.pass(16);
};
const works = (app: Playing) => app.root.querySelector('.panel .works');
const kind = (app: Playing, name: WorkKind) => works(app)!.querySelector<HTMLElement>(`[data-work=${name}]`)!;
const said = (app: Playing) => textOf(works(app)!.querySelector('.works-line span'));

describe('ordering a Work', () => {
  it('stands in the panel once the Lodge is raised, ghosted, and says what is wanted first', () => {
    expect(works(playing(hive(0)))).toBeNull();
    const early = playing(hive(2));
    pick(early, '1,0');
    expect(textOf(works(early)!.querySelector('.works-count'))).toBe('0 of 0 · first at Lodge 3');
    expect([...works(early)!.querySelectorAll('[data-work]')].map((b) => b.getAttribute('aria-disabled'))).toEqual(Array(5).fill('true'));
    expect(said(early)).toBe('The Lodge allows the first at level 3.');
    expect(card(early, 'Build a Work')).toBeNull();
    const app = playing(hive(3));
    expect(said(app)).toBe('Pick a held cell on the map to build one there.');
    // The Heart takes none, nor a cell of the shell's.
    for (const cell of ['0,0', '2,0']) {
      pick(app, cell);
      expect(kind(app, 'granary').getAttribute('aria-disabled'), cell).toBe('true');
    }
  });

  it('lists each with what it does, and orders the one pressed on the cell selected', () => {
    const app = playing(hive(3));
    pick(app, '1,0');
    expect(said(app)).toMatch(/^About \d+ min to build one on this cell\.$/);
    expect([...works(app)!.querySelectorAll('[data-work]')].map((b) => b.getAttribute('aria-label')!.split(' · ')[1])).toEqual(['Granary', 'Yard', 'Gatehouse', 'Rampart', 'Trench']);
    kind(app, 'yard').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    app.pass(16);
    app.click(kind(app, 'granary'));
    expect(workOn(app.host.state.value, '1,0')).toEqual({ kind: 'granary', work: 0, stands: false });
    expect(kind(app, 'granary').hasAttribute('data-here')).toBe(true);
    const lines = inspectorText(app.root)!;
    expect(textOf(app.root.querySelector('.inspector-ground'))).toMatch(/^Granary · being built · about \d+ min$/);
    expect(lines[1]).toMatch(/^Granary built · 0 \/ 600 · 2\.5\/s · in \d+ s/);
  });

  it('is gone to from the cell’s card and by w, the cell kept', async () => {
    const app = playing(hive(3));
    pick(app, '1,0');
    app.click(card(app, 'Build a Work'));
    await new Promise((r) => setTimeout(r, 40));
    expect(document.activeElement).toBe(kind(app, 'granary'));
    (document.activeElement as HTMLElement).blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true, cancelable: true }));
    await new Promise((r) => setTimeout(r, 40));
    expect(document.activeElement).toBe(kind(app, 'granary'));
    expect(app.selected.value).toBe('1,0');
  });

  it('orders nothing past what the Lodge allows', () => {
    const app = playing(has(hive(3), '0,1', 'yard', true));
    pick(app, '1,0');
    app.click(kind(app, 'granary'));
    expect(workOn(app.host.state.value, '1,0')).toBeNull();
    expect(said(app)).toBe('Select a Work on the map to change it.');
  });

  it('stands four ways: none allowed yet, one free and wanting a cell, one to press, all placed (#577)', () => {
    const stands = (app: Playing) => works(app)!.getAttribute('data-standing');
    const early = playing(hive(2));
    pick(early, '1,0');
    expect(stands(early)).toBe('none');
    const app = playing(hive(3));
    expect(stands(app)).toBe('free');
    pick(app, '1,0');
    expect(stands(app)).toBe('ready');
    expect(kind(app, 'granary').getAttribute('aria-disabled')).toBe('false');
    const full = playing(has(hive(3), '0,1', 'yard', true));
    expect(stands(full)).toBe('full');
    pick(full, '1,0');
    expect(stands(full)).toBe('full');
    expect([...works(full)!.querySelectorAll('[data-placed]')].map((b) => b.getAttribute('data-work'))).toEqual(['yard']);
    // The Work's own cell takes another in its place.
    pick(full, '0,1');
    expect(stands(full)).toBe('ready');
  });

  it('takes one down', () => {
    const app = playing(has(hive(3), '1,0', 'gatehouse', true));
    pick(app, '1,0');
    expect(said(app)).toBe('Gatehouse stands here.');
    app.click([...works(app)!.querySelectorAll('button')].find((b) => textOf(b) === 'Take down'));
    expect(app.host.state.value.groundworks).toEqual({});
  });
});

describe('a Work on the map', () => {
  it('lies in its cell’s ground, dashed until it stands, and is said with the cell', () => {
    const at = (s: GameState) => {
      const app = playing(s);
      return { mark: app.root.querySelector('svg.map .work'), said: app.root.querySelector('[data-cell="1,0"]')!.getAttribute('aria-label')! };
    };
    const half = at(has(hive(3), '1,0', 'granary', false));
    expect([half.mark?.getAttribute('data-work'), half.mark?.getAttribute('data-built'), half.mark?.classList.contains('under-way')]).toEqual(['granary', '0.50', true]);
    expect(half.said).toContain('Granary, 50% built');
    const whole = at(has(hive(3), '1,0', 'granary', true));
    expect(whole.mark?.classList.contains('under-way')).toBe(false);
    expect(whole.said).toMatch(/ · Granary( ·|$)/);
  });
});
