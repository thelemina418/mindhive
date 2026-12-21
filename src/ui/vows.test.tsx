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
  tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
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

/** Gamaliel on her last cell after a defeat of Lilith under `vows` (the ladder a first climb leaves), fallen and swarmed from: two shells defeated. */
const afterGamaliel = (vows: Vows = {}) => treeFrom({ ...lastCell('gamaliel'), ladder: { shell: 'gamaliel', defeats: [{ shell: 'lilith', vows, credited: 0 }], completions: [], reliquaries: {} } });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the vows on the Tree (spec 06, Between shells)', () => {
  it('are not drawn after the first shell fallen', async () => {
    const app = await treeFrom(lastCell());
    expect(group(app.root, 'Shells')).not.toBeNull();
    expect(group(app.root, 'Vows')).toBeNull();
  });

  it('list each vow as name · level · bounty factor · effect · what opens its next level, between the shells and the Queen powers', async () => {
    const app = await afterGamaliel();
    expect([...app.root.querySelectorAll('.tree-group')].map((g) => g.getAttribute('aria-label'))).toEqual(['Shells', 'Vows', 'Queen powers', 'Kit', 'Habits']);
    expect(vowRows(group(app.root, 'Vows'))).toEqual([
      { readout: 'Adamant · not taken · bounty ×1.5 · shell recovery ×1.5 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
      { readout: 'Vigil · not taken · bounty ×1.5 · alarm starts at 3 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
      { readout: 'Ascesis · not taken · bounty ×1.5 · brood ×0.75 · II opens when fulfilled at I', levels: ['not taken', 'I'], chosen: 'not taken' },
    ]);
  });

  it('offers each level its vow has opened, and reads the one taken', async () => {
    const app = await afterGamaliel({ adamant: 1 });
    await app.choose('Adamant level', '2');
    expect(vowRows(group(app.root, 'Vows'))[0]).toEqual({ readout: 'Adamant · II · bounty ×2.25 · shell recovery ×2.25 · III opens when fulfilled at II', levels: ['not taken', 'I', 'II'], chosen: 'II' });
    expect(app.tab.state.value.nextVows).toEqual({ adamant: 2 });
  });

  it('taking a vow raises the shell row’s bounty, and setting it aside lowers it again', async () => {
    const app = await afterGamaliel();
    // On Samael now, A'arab Zaraq (opened by her fall) scouted; Samael's readout is selected.
    await app.tap('Samael');
    const samael = () => [...(group(app.root, 'Shells')?.querySelectorAll('.tree-readout p:not(.tree-virtue)') ?? [])].map((p) => text(p)).join(' · ');
    expect(samael()).toBe('Samael · averse to Hod · not yet defeated · bounty 32 · here now');
    await app.choose('Adamant level', '1');
    expect(samael()).toBe('Samael · averse to Hod · not yet defeated · bounty 49 · here now');
    await app.choose('Vigil level', '1');
    expect(samael()).toBe('Samael · averse to Hod · not yet defeated · bounty 73 · here now');
    expect(vowRows(group(app.root, 'Vows'))[0]?.chosen).toBe('I');
    await app.choose('Adamant level', '');
    expect(samael()).toBe('Samael · averse to Hod · not yet defeated · bounty 49 · here now');
  });

  it('shows Ascesis in Fecund’s row: the brood the attempt will start with', async () => {
    const app = await afterGamaliel();
    await app.choose('Ascesis level', '1');
    // 12 bees × Ascesis's 0.75 = 9; with Fecund's next level × 1.5 = 13.5, shown whole: 13.
    expect(rows(group(app.root, 'Queen powers'))[0]?.readout).toBe('Fecund · 0 · starting brood ×1.5 · 9 → 13 · from the next attempt');
  });

  it('binds the vows taken to the next attempt at the swarm, kept taken for the one after', async () => {
    const app = await afterGamaliel();
    await app.choose('Ascesis level', '1');
    expect(app.tab.state.value.vows).toEqual({});
    // Swarmed by hand to a fresh Samael, asked once since she stands.
    await app.click('Hive');
    await app.click('Swarm');
    await app.click('Swarm');
    expect(app.tab.state.value.vows).toEqual({ ascesis: 1 });
    await app.click('Tree');
    expect(vowRows(group(app.root, 'Vows'))[2]?.readout).toBe('Ascesis · I · bounty ×1.5 · brood ×0.75 · II opens when fulfilled at I · bound now');
  });
});
