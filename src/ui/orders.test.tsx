// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import type { GameState } from '../engine/engine';
import { broodOf, trained } from '../engine/ground.test-helper';
import { rowReads } from './mark-rows.test-helper';
import { opened, playing, type Playing } from './panel-play.test-helper';

/** The Bees and Front groups of the tending panel: the mix, and the aim (spec 04, Orders; ADR 0025, #383). */

/** A new game with 12 bees: a builder of its lodge and 4 soldiers of its armoury, and 7 workers. */
const state = (): GameState => trained({ ...opened(), hive: { ...opened().hive, ...broodOf(12) } }, { builders: 1, soldiers: 4 });

const groups = (app: Playing) => [...app.root.querySelectorAll('.panel > [aria-label="Bees"], .panel > [aria-label="Front"]')];
const readouts = (app: Playing) => groups(app).flatMap((g) => rowReads(g));
const pressed = (app: Playing, name: string) => app.button(name)?.getAttribute('aria-pressed');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Bees and Front groups (spec 04, Orders; ADR 0025, #383)', () => {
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

  it('reads the aim in a row of four choices, the one in effect filled, and no sentence', () => {
    const app = playing(state());
    expect(readouts(app)).toEqual(['Aim · wide · striking depth 2']);
    expect([pressed(app, 'wide'), pressed(app, 'heart')]).toEqual(['true', 'false']);
    expect(groups(app).flatMap((g) => [...g.querySelectorAll('.order, label, input[type="checkbox"]')])).toEqual([]);
  });

  it('changes the aim in tending', () => {
    const app = playing(state());
    app.click(app.button('heart'));
    expect(app.host.state.value.orders.aim).toBe('heart');
    expect(readouts(app)).toEqual(['Aim · heart · striking depth 2']);
    expect(pressed(app, 'heart')).toBe('true');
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
    // The aim in effect is one word where its choices were.
    expect(app.root.querySelector('.panel [aria-label="Front"] .aim-row .choice')?.textContent).toBe('wide');
    expect(app.root.querySelector('.panel [aria-label="Front"] .aim-row .choice')?.getAttribute('aria-label')).toMatch(/^Aim · wide · /);
    // The engine refuses an order sent in focus all the same.
    app.host.dispatch({ type: 'setAim', aim: 'heart', at: 1000 });
    expect(app.host.state.value.orders.aim).toBe('wide');
  });
});
