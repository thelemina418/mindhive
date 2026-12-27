// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HEART, initialState, type Action, type GameState } from '../engine/engine';
import { inspectorLines } from './inspect';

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
const reportLines = (root: Element) => [...root.querySelectorAll('.report-line')].map((p) => text(p));
const titles = (root: Element) => [...root.querySelectorAll('.grimoire-list button')].map((b) => b.textContent?.trim());

/** `start` falling in the first second of a 10-minute session on h1, ended: its report up, drawn in a fake browser. */
async function fallFrom(start: GameState) {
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
  return { ...drawn, click, tab };
}

/** Samael on its last cell, Lilith and Gamaliel fallen, the attempt bound to Adamant: its fall holds Votum. */
const underAVow = (): GameState => {
  const s = lastCell('samael');
  return { ...s, vows: { adamant: 1 }, ladder: { shell: 'samael', defeats: [{ shell: 'lilith', vows: {}, credited: 0 }, { shell: 'gamaliel', vows: {}, credited: 0 }], completions: [], reliquaries: {} } };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('achievements on screen (spec 08, Where achievements are shown)', () => {
  it('shows none anywhere in a fresh game, nor after a plain first fall', async () => {
    const app = await fallFrom(lastCell());
    expect(app.root.textContent).not.toMatch(/Achievement/);
    await app.click('Tend');
    await app.click('Tree');
    expect(group(app.root, 'Shells')).not.toBeNull();
    expect(group(app.root, 'Achievements')).toBeNull();
    await app.click('Grimoire');
    expect(titles(app.root)).not.toContain('Achievement');
    expect(inspectorLines(initialState(), HEART).join(' ')).not.toMatch(/Achievement/);
  });

  it('names the one earned in the return report, after the fall line', async () => {
    const app = await fallFrom(underAVow());
    const lines = reportLines(app.root);
    expect(lines[0]).toMatch(/^Samael banished/);
    expect(lines).toContain('Achievement · Votum · wax ×1.05');
  });

  it('lists those held on the Tree, last, with no button', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Tree');
    const groups = [...app.root.querySelectorAll('.tree-group')].map((g) => g.getAttribute('aria-label'));
    expect(groups.at(-1)).toBe('Achievements');
    const achievements = group(app.root, 'Achievements')!;
    expect([...achievements.querySelectorAll('li')].map((l) => text(l))).toEqual(['Votum · wax ×1.05']);
    expect(achievements.querySelector('button')).toBeNull();
  });

  it('leaves those held off the Heart’s card: they are the Tree’s and the Grimoire’s (#382)', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    expect(inspectorLines(app.tab.state.value, HEART).join(' ')).not.toMatch(/Achievement|Votum/);
  });

  it('opens the Grimoire’s Achievement entry from the first held', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Grimoire');
    expect(titles(app.root)).toContain('Achievement');
  });
});
