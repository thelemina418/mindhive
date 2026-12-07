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
const group = (root: Element, name: string) => root.querySelector(`.bivouac-group[aria-label="${name}"]`);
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
  tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
  b.pass(10 * MIN);
  tab.frame(b.now());
  drawn.redraw();
  await click('End');
  return { ...drawn, click, tab };
}

/** Samael on her last cell, Lilith and Gamaliel fallen, the attempt bound to Adamant: her fall holds Votum. */
const underAVow = (): GameState => {
  const s = lastCell('samael');
  return { ...s, vows: ['adamant'], ladder: { shell: 'samael', defeats: [{ shell: 'lilith', vows: [], credited: 0 }, { shell: 'gamaliel', vows: [], credited: 0 }] } };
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
    await app.click('Swarm');
    expect(group(app.root, 'Achievements')).toBeNull();
    await app.click('Grimoire');
    expect(titles(app.root)).not.toContain('Achievement');
    expect(inspectorLines(initialState(), HEART).join(' ')).not.toMatch(/Achievement/);
  });

  it('names the one earned in the return report, after the fall line', async () => {
    const app = await fallFrom(underAVow());
    const lines = reportLines(app.root);
    expect(lines[0]).toMatch(/^Samael falls/);
    expect(lines).toContain('Achievement · Votum · holding ×1.05');
  });

  it('lists those held in the bivouac under the Queen powers, with no button', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Swarm');
    const groups = [...app.root.querySelectorAll('.bivouac-group')].map((g) => g.getAttribute('aria-label'));
    expect(groups.at(-1)).toBe('Achievements');
    expect(groups.indexOf('Achievements')).toBe(groups.indexOf('Queen powers') + 1);
    const achievements = group(app.root, 'Achievements')!;
    expect([...achievements.querySelectorAll('li')].map((l) => text(l))).toEqual(['Votum · holding ×1.05']);
    expect(achievements.querySelector('button')).toBeNull();
  });

  it('names those held on the Heart’s Inspector during the attempt after', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Swarm');
    expect(inspectorLines(app.tab.state.value, HEART).join(' ')).not.toMatch(/Achievements/);
    await app.click('Take flight');
    expect(inspectorLines(app.tab.state.value, HEART)).toContain('Achievements · Votum');
  });

  it('opens the Grimoire’s Achievement entry from the first held', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Grimoire');
    expect(titles(app.root)).toContain('Achievement');
  });
});
