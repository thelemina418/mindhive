// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import type { GameState } from '../engine/engine';
import { broodOf, trained } from '../engine/ground.test-helper';
import { opened, playing, type Playing } from './panel-play.test-helper';

/** The Bees group of the tending panel, the mix, and the aim over the map (spec 04, Orders; ADR 0025, #383). */

/** A new game with 12 bees: a builder of its lodge and 4 soldiers of its armoury, and 7 workers. */
const state = (): GameState => trained({ ...opened(), hive: { ...opened().hive, ...broodOf(12) } }, { builders: 1, soldiers: 4 });

const aim = (app: Playing) => app.root.querySelector<HTMLSelectElement>('.watch .aim select');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Bees group and the aim (spec 04, Orders; ADR 0025, #383, #556)', () => {
  it('heads Bees with one mix bar: every bee by caste, each segment its planet’s symbol, the mark of the building that trains it, and its count', () => {
    const { root } = playing(state());
    const mix = root.querySelector('[aria-label="Bees"] .mix')!;
    expect(mix.getAttribute('aria-label')).toBe('Bees · 12 · soldiers 4, workers 7, builders 1');
    expect([...mix.querySelectorAll('.mix-seg')].map((seg) => [seg.getAttribute('data-caste'), seg.textContent, seg.querySelector('[data-sign]')?.getAttribute('data-sign'), (seg as HTMLElement).style.flexGrow])).toEqual([
      ['soldiers', '4', 'armoury', '4'],
      ['workers', '7', 'heart', '7'],
      ['builders', '1', 'lodge', '1'],
    ]);
    // Drawn, never read out: the bar's name says the castes.
    for (const mark of root.querySelectorAll('.panel :is(.caste-mark, .sign-mark)')) expect(mark.closest('[aria-hidden="true"], [role="img"]')).not.toBeNull();
    // Each caste's own row is its building's.
    expect(root.querySelectorAll('[aria-label="Bees"] .mark-row')).toHaveLength(0);
  });

  it('reads the aim over the map, its four words in one control, beeline’s waiting for one', () => {
    const app = playing(state());
    expect(aim(app)!.getAttribute('aria-label')).toBe('Aim · striking depth 2');
    expect(aim(app)!.value).toBe('wide');
    expect([...aim(app)!.options].map((o) => [o.value, o.disabled])).toEqual([['wide', false], ['deposits', false], ['heart', false], ['beeline', true]]);
  });

  it('changes the aim in tending', () => {
    const app = playing(state());
    aim(app)!.value = 'heart';
    aim(app)!.dispatchEvent(new Event('change', { bubbles: true }));
    app.pass(16);
    expect(app.host.state.value.orders.aim).toBe('heart');
    expect(aim(app)!.value).toBe('heart');
  });

  it('draws no control of an order in focus: the rows stay, their bars live and what was chosen read in its place, and the orders wait for tending (ADR 0025, #386)', () => {
    const app = playing(state());
    const rows = () => [...app.root.querySelectorAll('.column .panel .mark-row')].map((r) => r.getAttribute('data-row') ?? r.className);
    const tending = rows();
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    app.pass(1000);
    expect(app.host.state.value.session.mode).toBe('focus');
    expect(app.root.querySelectorAll('.column .panel :is(button, input, select)')).toHaveLength(0);
    // The same rows in the same order, each still read in full.
    expect(rows()).toEqual(tending);
    // The aim in effect is one word where its choice was.
    expect(aim(app)).toBeNull();
    expect(app.root.querySelector('.watch .aim b')?.textContent).toBe('wide');
    // The engine refuses an order sent in focus all the same.
    app.host.dispatch({ type: 'setAim', aim: 'heart', at: 1000 });
    expect(app.host.state.value.orders.aim).toBe('wide');
  });
});
