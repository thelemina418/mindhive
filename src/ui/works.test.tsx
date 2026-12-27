// @vitest-environment happy-dom
/** Ordering a Work from a cell's card, and the Works on the map (spec 09, Works; #536), drawn through the App. */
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
const sheet = (app: Playing) => app.root.querySelector('.works');
const inSheet = (app: Playing, name: string) => [...sheet(app)!.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? textOf(b)) === name) ?? null;

describe('ordering a Work', () => {
  it('is offered on a held cell’s card once the Lodge allows one, never on the Heart’s', () => {
    const early = playing(hive(2));
    pick(early, '1,0');
    expect(card(early, 'Build a Work')).toBeNull();
    const app = playing(hive(3));
    pick(app, '1,0');
    expect(card(app, 'Build a Work')).not.toBeNull();
    pick(app, '0,0');
    expect(card(app, 'Build a Work')).toBeNull();
  });

  it('lists each with what it does, and orders the one pressed', () => {
    const app = playing(hive(3));
    pick(app, '1,0');
    app.click(card(app, 'Build a Work'));
    expect(textOf(sheet(app)!.querySelector('h2'))).toBe('Works 0 of 1 · one more at Lodge level 6');
    expect(textOf(sheet(app)!.querySelector('.works-cell'))).toMatch(/^Cell · the hive’s · depth 1 · asks 600 work · about \d+ min$/);
    expect([...sheet(app)!.querySelectorAll('.works-name')].map(textOf)).toEqual(['Granary', 'Yard', 'Gatehouse', 'Rampart', 'Trench']);
    app.click(inSheet(app, 'Build · Granary'));
    expect(sheet(app)).toBeNull();
    expect(workOn(app.host.state.value, '1,0')).toEqual({ kind: 'granary', work: 0, stands: false });
    const lines = inspectorText(app.root)!;
    expect(textOf(app.root.querySelector('.inspector-ground'))).toMatch(/^Granary · being built · about \d+ min$/);
    expect(lines[1]).toMatch(/^Granary built · 0 \/ 600 · 2 builders/);
  });

  it('opens with w, and orders nothing past what the Lodge allows', async () => {
    const app = playing(has(hive(3), '0,1', 'yard', true));
    pick(app, '1,0');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true, cancelable: true }));
    app.pass(16);
    expect(inSheet(app, 'Build · Granary')!.disabled).toBe(true);
  });

  it('takes one down', () => {
    const app = playing(has(hive(3), '1,0', 'gatehouse', true));
    pick(app, '1,0');
    app.click(card(app, 'Works'));
    expect(textOf(sheet(app)!.querySelector('[data-here] .works-built'))).toBe('stands');
    app.click(inSheet(app, 'Take down · Gatehouse'));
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

  it('is counted on the Lodge’s row', () => {
    const app = playing(has(hive(6), '1,0', 'granary', true));
    expect(textOf(app.root.querySelector('[data-building="lodge"] .makes'))).toMatch(/ · Works 1\/2$/);
  });
});
