// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, type Action, type GameState, type Vows } from '../engine/engine';

const MIN = 60_000;

/** The App drawn for a live state and dispatch into a fresh container. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now: () => number) {
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const selected = signal<string | null>(null);
  const redraw = () =>
    render(
      <App state={state} dispatch={dispatch} now={now} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  redraw();
  return { root, redraw };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const buttonNamed = (root: Element, name: string) =>
  [...root.querySelectorAll('button')].find((b) => text(b) === name || b.getAttribute('aria-label') === name) as HTMLButtonElement | undefined;
const group = (root: Element, name: string) => root.querySelector(`.tree-group[aria-label="${name}"]`);
/** Each vow's row: its words, the level it stands at, and which of its steps may be pressed. */
const vowRows = (el: Element | null) =>
  [...(el?.querySelectorAll('.vow') ?? [])].map((r) => ({
    says: [...r.querySelectorAll('p')].map((p) => [...p.children].map((c) => text(c)).join(' ')).join(' · '),
    level: text(r.querySelector('output')),
    steps: [...r.querySelectorAll('button')].map((b) => (b.disabled ? '' : text(b))).join(''),
  }));

/** `start` falling in the first second of a 10-minute session on h1, ended, the report closed, the hive swarmed to the shell marked and the Tree opened: drawn in a fake browser. */
async function treeFrom(start: GameState) {
  const b = browser(acted(advanceTo(start, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }));
  const tab = b.open();
  const drawn = draw(tab.state, tab.dispatch, b.now);
  const click = async (name: string) => {
    const button = buttonNamed(drawn.root, name);
    if (!button) throw new Error(`no button ${name}`);
    button.click();
    await Promise.resolve();
    drawn.redraw();
  };
  tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
  b.pass(10 * MIN);
  tab.frame(b.now());
  drawn.redraw();
  await click('End');
  await click('Tend');
  tab.dispatch({ type: 'swarm', at: b.now() });
  drawn.redraw();
  await click('Plan');
  const tap = async (name: string) => {
    drawn.root.querySelector(`.tree-cell[aria-label="${name}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    drawn.redraw();
  };
  return { ...drawn, click, tap, tab };
}

/** Lilith on its last cell after a defeat of it under `vows`, fallen again with itself marked, and the hive swarmed to a fresh one of it: a shell already beaten. */
const onLilithAgain = (vows: Vows = {}) => {
  const s = lastCell();
  return treeFrom({ ...s, mark: 'lilith', ladder: { ...s.ladder, defeats: [{ shell: 'lilith', vows, credited: 0 }] } });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the vows on the Tree (spec 09, What lasts)', () => {
  it('are read from the first fall, with nothing to press while the shell marked is not banished: the first is played with none', async () => {
    const app = await treeFrom(lastCell());
    const vows = () => group(app.root, 'Vows')!;
    expect(text(vows().querySelector('.vows-wait'))).toBe('Acherontia is not banished yet. Mark a shell that is, to take it again under a vow.');
    expect(vowRows(vows())[0]).toEqual({ says: 'Adamant II needs a shell banished at I · ×1.4 shell recovery', level: 'none', steps: '' });
    // Lilith marked, beaten: they may be taken.
    await app.tap('Galleria');
    await app.click('Mark Galleria');
    expect(vows().querySelector('.vows-wait')).toBeNull();
    expect(vowRows(vows()).map((r) => r.steps)).toEqual(['+', '+', '+']);
  });

  it('say of each what it makes harder, what it pays, and what its next level needs, after the Hero', async () => {
    const app = await onLilithAgain();
    expect([...app.root.querySelectorAll('.tree-group')].map((g) => g.getAttribute('aria-label'))).toEqual(['Hero', 'Shells', 'Sphere powers', 'Vows', 'Queen']);
    expect(text(app.root.querySelector('.tree-title'))).toBe('Plan your next hive');
    expect(vowRows(group(app.root, 'Vows'))).toEqual([
      { says: 'Adamant II needs a shell banished at I · ×1.4 shell recovery · +30 royal jelly, once', level: 'none', steps: '+' },
      { says: 'Vigil II needs a shell banished at I · +2 unrest · +30 royal jelly, once', level: 'none', steps: '+' },
      { says: 'Ascesis II needs a shell banished at I · ×0.65 brood · +30 royal jelly, once', level: 'none', steps: '+' },
    ]);
  });

  it('offers no Vigil on Propylaia, who sends no surges, and says why', async () => {
    const s = lastCell('propylaia');
    const app = await treeFrom({ ...s, mark: 'propylaia', ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } });
    expect(vowRows(group(app.root, 'Vows'))[1]).toEqual({ says: 'Vigil Not on The Gate: it sends no surges', level: 'none', steps: '' });
  });

  it('go up and down a level at a time as far as is open; a level fulfilled on the shell pays nothing more', async () => {
    const app = await onLilithAgain({ adamant: 1 });
    const adamant = () => vowRows(group(app.root, 'Vows'))[0];
    await app.click('Adamant, one level more');
    expect(adamant()).toEqual({ says: 'Adamant III needs a shell banished at II · ×1.4 shell recovery · paid on Galleria', level: 'I', steps: '−+' });
    await app.click('Adamant, one level more');
    expect(adamant()).toEqual({ says: 'Adamant III needs a shell banished at II · ×1.96 shell recovery · +30 royal jelly, once', level: 'II', steps: '−' });
    expect(app.tab.state.value.nextVows).toEqual({ adamant: 2 });
    await app.click('Adamant, one level less');
    await app.click('Adamant, one level less');
    expect(app.tab.state.value.nextVows).toEqual({});
  });

  it('say when every level is open, and at the highest that it is', async () => {
    const app = await onLilithAgain({ vigil: 3 });
    const line = () => text(app.root.querySelector('[data-vow="vigil"] .vow-told span'));
    expect(line()).toBe('Every level is open');
    for (let i = 0; i < 3; i++) await app.click('Vigil, one level more');
    expect(line()).toBe('The highest level');
  });

  it('taking a vow raises the marked shell’s bounty to its first in full, once a level, and setting it aside lowers it again', async () => {
    const app = await treeFrom(lastCell());
    await app.tap('Galleria');
    await app.click('Mark Galleria');
    const lilith = () => text(group(app.root, 'Shells')!.querySelector('.tree-defeats'));
    // Beaten once: 30 × 0.25 is 8, rounded.
    expect(lilith()).toBe('banished 1 · bounty 8 royal jelly');
    await app.click('Adamant, one level more');
    expect(lilith()).toBe('banished 1 · bounty 30 royal jelly');
    await app.click('Vigil, one level more');
    expect(lilith()).toBe('banished 1 · bounty 60 royal jelly');
    await app.click('Adamant, one level less');
    expect(lilith()).toBe('banished 1 · bounty 30 royal jelly');
  });

  it('are taken in a session too, and the shell marked, while the swarm waits (#586)', async () => {
    const app = await onLilithAgain();
    app.tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: app.tab.state.value.clock! });
    app.redraw();
    await app.click('Ascesis, one level more');
    expect(app.tab.state.value.nextVows).toEqual({ ascesis: 1 });
    expect(app.tab.state.value.session.mode).toBe('focus');
    expect(text(app.root.querySelector('.next-hive .vows-bound .each'))).toBe('Ascesis I');
    // What the shell would pay under it, at the foot (#589).
    expect(text(app.root.querySelector('.next-hive .pays'))).toBe('30 royal jelly bounty');
    expect((app.root.querySelector('.swarm-foot .swarm') as HTMLButtonElement).disabled).toBe(true);
  });

  it('binds the vows taken to the next attempt at the swarm, and asks for them afresh after it', async () => {
    const app = await onLilithAgain();
    await app.click('Ascesis, one level more');
    expect(app.tab.state.value.vows).toEqual({});
    // Swarmed by hand to a fresh Lilith, confirmed on its sheet.
    await app.click('Swarm');
    await app.click('Swarm to a fresh Galleria');
    expect(app.tab.state.value.vows).toEqual({ ascesis: 1 });
    await app.click('Plan');
    expect(text(group(app.root, 'Vows')!.querySelector('.tree-head span'))).toBe('This hive: Ascesis I');
    expect(vowRows(group(app.root, 'Vows'))[2]!.level).toBe('none');
    // The shell attempted reads what its fall pays now, under the vow bound: its first in full, not a retake's 2.
    await app.tap('Galleria');
    expect(text(group(app.root, 'Shells')!.querySelectorAll('.tree-readout p')[0])).toContain('Galleria');
    expect(text(group(app.root, 'Shells')!.querySelector('.tree-readout'))).toMatch(/here now ?banished 2 · bounty 30 royal jelly/);
  });
});
