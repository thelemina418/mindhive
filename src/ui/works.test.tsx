// @vitest-environment happy-dom
/** Picking a Work up in the panel and setting it down on a cell, and the Works on the map (spec 09, Works; #536, #579), drawn through the App. */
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
const on = (app: Playing, cell: string) => app.root.querySelector(`svg.map [data-cell="${cell}"]`)!;
/** The mouse on a cell of the map. */
const point = (app: Playing, cell: string) => {
  on(app, cell).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', clientX: 5, clientY: 5 }));
  app.pass(16);
};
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
    expect(said(playing(hive(3)))).toBe('Pick one up, then click a cell for it.');
  });

  it('is picked up, says what the cell pointed at would do, and is set down on the one clicked', () => {
    const app = playing(hive(3));
    expect([...works(app)!.querySelectorAll('[data-work]')].map((b) => b.getAttribute('aria-label')!.split(' · ')[1])).toEqual(['Granary', 'Yard', 'Gatehouse', 'Rampart', 'Trench']);
    app.click(kind(app, 'granary'));
    expect(kind(app, 'granary').getAttribute('aria-pressed')).toBe('true');
    expect(app.root.querySelector('.held-work')).not.toBeNull();
    expect(said(app)).toBe('Granary in hand. Click a cell for it.');
    expect(app.host.state.value.groundworks).toEqual({});
    // Veiled: every cell of the shell's, and the Heart, which takes none. Clicked, they take nothing and it stays in hand.
    const cells = Object.values(app.host.state.value.map.cells);
    expect(app.root.querySelectorAll('.map .veil')).toHaveLength(cells.filter((c) => c.side === 'shell').length + 1);
    for (const [cell, why] of [['0,0', 'Not on the Heart.'], ['2,0', 'Not on the shell’s ground.']] as const) {
      app.click(on(app, cell));
      point(app, cell);
      expect(said(app), cell).toBe(`Granary in hand. ${why}`);
      expect(app.root.querySelector('.held-work')!.hasAttribute('data-refused')).toBe(true);
    }
    expect(app.host.state.value.groundworks).toEqual({});
    point(app, '1,0');
    expect(said(app)).toMatch(/^Granary in hand\. About \d+ min to build it here\.$/);
    expect(app.root.querySelector('.map [data-laid-down="1,0"] .work-shape')).not.toBeNull();
    app.click(on(app, '1,0'));
    expect(workOn(app.host.state.value, '1,0')).toEqual({ kind: 'granary', work: 0, stands: false });
    expect(app.root.querySelector('.held-work, .map .placing')).toBeNull();
    // Its card is open, and its way out is under the row.
    expect(app.selected.value).toBe('1,0');
    const lines = inspectorText(app.root)!;
    expect(textOf(app.root.querySelector('.inspector-ground'))).toMatch(/^Granary · being built · about \d+ min$/);
    expect(lines[1]).toMatch(/^Granary built · 0 \/ 600 · 2\.5\/s · in \d+ s/);
  });

  it('is put back by a press on it, its button, Escape or a right click, and as a session begins', () => {
    const app = playing(hive(3));
    const back: readonly (() => void)[] = [
      () => app.click(kind(app, 'yard')),
      () => app.click([...works(app)!.querySelectorAll('button')].find((b) => textOf(b) === 'Put back')),
      () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })),
      () => document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
      () => app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() }),
    ];
    for (const [i, put] of back.entries()) {
      app.click(kind(app, 'yard'));
      expect(app.root.querySelector('.held-work'), String(i)).not.toBeNull();
      put();
      app.pass(16);
      expect(app.root.querySelector('.held-work, .works-held'), String(i)).toBeNull();
    }
    expect(app.host.state.value.groundworks).toEqual({});
  });

  it('is gone to from the cell’s card and by w, and the one pressed then goes to that cell', async () => {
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
    expect(said(app)).toMatch(/^(Granary: |Choose one for this cell: about \d+ min to build\.)/);
    app.click(kind(app, 'granary'));
    expect(workOn(app.host.state.value, '1,0')?.kind).toBe('granary');
    expect(app.root.querySelector('.held-work')).toBeNull();
  });

  it('past what the Lodge allows, goes only in another’s place', () => {
    const app = playing(has(hive(3), '0,1', 'yard', true));
    expect(said(app)).toBe('Pick one up to put it in place of another.');
    app.click(kind(app, 'granary'));
    expect([...app.root.querySelectorAll('.map [data-takes]')].map((c) => c.getAttribute('data-cell'))).toEqual(['0,1']);
    app.click(on(app, '1,0'));
    point(app, '1,0');
    expect(said(app)).toBe('Granary in hand. None is free: set it down on another Work.');
    point(app, '0,1');
    expect(said(app)).toBe('Granary in hand. It takes the place of the Yard here.');
    app.click(on(app, '0,1'));
    expect(app.host.state.value.groundworks).toEqual({ '0,1': { kind: 'granary', work: 0, stands: false } });
  });

  it('stands three ways: none allowed yet, one free to pick up, all placed (#577, #579)', () => {
    const stands = (app: Playing) => works(app)!.getAttribute('data-standing');
    expect(stands(playing(hive(2)))).toBe('none');
    const app = playing(hive(3));
    expect(stands(app)).toBe('free');
    expect(kind(app, 'granary').getAttribute('aria-disabled')).toBe('false');
    const full = playing(has(hive(3), '0,1', 'yard', true));
    expect(stands(full)).toBe('full');
    expect([...works(full)!.querySelectorAll('[data-placed]')].map((b) => b.getAttribute('data-work'))).toEqual(['yard']);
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
