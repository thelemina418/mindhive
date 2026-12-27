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
const rows = (el: Element | null) => [...(el?.querySelectorAll('.tree-row') ?? [])].map((r) => ({ readout: text(r.querySelector('.readout')), button: text(r.querySelector('button')) }));
/** Each vow's row: its readout, the levels its control offers and the one chosen. */
const vowRows = (el: Element | null) =>
  [...(el?.querySelectorAll('.tree-row') ?? [])].map((r) => {
    const select = r.querySelector('select')!;
    return { readout: text(r.querySelector('.readout')), levels: [...select.options].map((o) => text(o)), chosen: text(select.selectedOptions[0]) };
  });

/** `start` falling in the first second of a 10-minute session on h1, the hive swarming by itself to the shell above, ended, the report closed and the Tree opened: drawn in a fake browser. */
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
  await click('Tree');
  const choose = async (name: string, level: string) => {
    const select = drawn.root.querySelector(`select[aria-label="${name}"]`) as HTMLSelectElement | null;
    if (!select) throw new Error(`no select ${name}`);
    select.value = level;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await Promise.resolve();
    drawn.redraw();
  };
  const tap = async (name: string) => {
    drawn.root.querySelector(`.tree-cell[aria-label="${name}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    drawn.redraw();
  };
  return { ...drawn, click, choose, tap, tab };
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
  it('are drawn from the first fall, as one line while the shell marked is not beaten: the first is played with none', async () => {
    const app = await treeFrom(lastCell());
    expect(group(app.root, 'Shells')).not.toBeNull();
    expect(rows(group(app.root, 'Vows'))).toEqual([]);
    expect(text(group(app.root, 'Vows')!.querySelector('.tree-note'))).toBe('Taken on a shell already banished: mark one to take it again under a vow.');
    // Lilith marked, beaten: the three rows stand in its place.
    await app.tap('Lilith');
    await app.click('Mark Lilith');
    expect(group(app.root, 'Vows')!.querySelector('.tree-note')).toBeNull();
    expect(vowRows(group(app.root, 'Vows'))).toHaveLength(3);
  });

  it('list each vow as name · level · what it pays · effect · what opens its next, between the shells and the Queen powers', async () => {
    const app = await onLilithAgain();
    expect([...app.root.querySelectorAll('.tree-group')].map((g) => g.getAttribute('aria-label'))).toEqual(['Shells', 'Heroes', 'Vows', 'Queen powers', 'Achievements']);
    expect(vowRows(group(app.root, 'Vows'))).toEqual([
      { readout: 'Adamant · not taken · pays 30 jelly · shell recovery ×1.4 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
      { readout: 'Vigil · not taken · pays 30 jelly · unrest starts at 2 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
      { readout: 'Ascesis · not taken · pays 30 jelly · brood ×0.65 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
    ]);
  });

  it('offers no Vigil on Propylaia, who sends no surges, and says why', async () => {
    const s = lastCell('propylaia');
    const app = await treeFrom({ ...s, mark: 'propylaia', ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } });
    expect(vowRows(group(app.root, 'Vows'))[1]!.readout).toBe('Vigil · not on it · Propylaia sends no surges');
    expect((app.root.querySelector('select[aria-label="Vigil level"]') as HTMLSelectElement).disabled).toBe(true);
  });

  it('offers each level its vow has opened, and reads the one taken; a level fulfilled on the shell pays nothing more', async () => {
    const app = await onLilithAgain({ adamant: 1 });
    await app.choose('Adamant level', '2');
    expect(vowRows(group(app.root, 'Vows'))[0]).toEqual({ readout: 'Adamant · II · pays 30 jelly · shell recovery ×1.96 · III opens when fulfilled at II', levels: ['not taken', 'I', 'II'], chosen: 'II' });
    expect(app.tab.state.value.nextVows).toEqual({ adamant: 2 });
    await app.choose('Adamant level', '1');
    expect(vowRows(group(app.root, 'Vows'))[0]!.readout).toBe('Adamant · I · fulfilled on Lilith, pays nothing more · shell recovery ×1.4 · III opens when fulfilled at II');
  });

  it('taking a vow raises the marked shell’s bounty to its first in full, once a level, and setting it aside lowers it again', async () => {
    const app = await treeFrom(lastCell());
    await app.tap('Lilith');
    await app.click('Mark Lilith');
    const lilith = () => text([...(group(app.root, 'Shells')?.querySelectorAll('.tree-readout p:not(.tree-virtue)') ?? [])][1]);
    // Beaten once: 30 × 0.25 is 8, rounded.
    expect(lilith()).toBe('banished 1 · bounty 8');
    await app.choose('Adamant level', '1');
    expect(lilith()).toBe('banished 1 · bounty 30');
    await app.choose('Vigil level', '1');
    expect(lilith()).toBe('banished 1 · bounty 60');
    await app.choose('Adamant level', '');
    expect(lilith()).toBe('banished 1 · bounty 30');
  });

  it('binds the vows taken to the next attempt at the swarm, and asks for them afresh after it', async () => {
    const app = await onLilithAgain();
    await app.choose('Ascesis level', '1');
    expect(app.tab.state.value.vows).toEqual({});
    // Swarmed by hand to a fresh Lilith, asked once since it stands.
    await app.click('Hive');
    await app.click('Swarm');
    await app.click('Swarm');
    expect(app.tab.state.value.vows).toEqual({ ascesis: 1 });
    await app.click('Tree');
    expect(vowRows(group(app.root, 'Vows'))[2]).toMatchObject({ readout: 'Ascesis · bound now at I · pays 30 jelly · brood ×0.65 · II opens when fulfilled at I', chosen: 'not taken' });
    // The shell attempted reads what its fall pays now, under the vow bound: its first in full, not a retake's 2.
    await app.tap('Lilith');
    expect(text(group(app.root, 'Shells')!.querySelectorAll('.tree-readout p')[0])).toContain('Lilith');
    expect(text(group(app.root, 'Shells')!.querySelector('.tree-readout'))).toContain('banished 2 · bounty 30 · here now');
  });
});
