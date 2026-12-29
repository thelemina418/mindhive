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
    await app.click('Plan');
    expect(group(app.root, 'Shells')).not.toBeNull();
    expect(text(group(app.root, 'Sphere powers'))).toBe('Sphere powers 1 of 6 active');
    await app.click('Grimoire');
    expect(titles(app.root)).not.toContain('Achievement');
    expect(inspectorLines(initialState(), HEART).join(' ')).not.toMatch(/Achievement/);
  });

  it('names the one earned in the return report, after the fall line', async () => {
    const app = await fallFrom(underAVow());
    const lines = reportLines(app.root);
    expect(lines[0]).toMatch(/^Acherontia banished/);
    expect(lines).toContain('Achievement · Votum · wax ×1.05');
  });

  it('says under the Tree how many are active, and lists all there are on the sheet, each with its deed (#586, #589)', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Plan');
    expect(app.root.querySelector('.tree-left')!.contains(group(app.root, 'Sphere powers'))).toBe(true);
    await app.click('Sphere powers 4 of 13 active');
    const sheet = app.root.querySelector('.spheres-sheet')!;
    expect([...sheet.querySelectorAll('.sphere-steps li')].map((l) => text(l))).toEqual(['1 1 extra cell, Galleria, active', '2 2 extra cells, 25 h', '3 3 extra cells, 50 h', '4 4 extra cells, 100 h', '5 5 extra cells, 200 h'].map((l) => l.replace(/^(\d) \d/, '$1$1')));
    const deeds = [...sheet.querySelectorAll('[aria-label="Achievements"] .deed')].map((l) => [...l.querySelectorAll('b, span')].map((e) => text(e)));
    expect(deeds).toEqual([
      ['Votum', 'A shell banished under a vow', 'wax ×1.05', 'active'],
      ['Triplex', 'A shell banished under all three vows at once', 'strike ×1.05', 'not yet'],
      ['Iterum', 'A shell banished a second time', 'harvest ×1.05', 'not yet'],
      // Not met yet: the shell's name is kept back.
      ['Transitus', "The ninth shell banished", 'hatching ×1.05', 'not yet'],
      ['Corona', 'The twelfth shell banished', 'breathers ×1.05', 'not yet'],
    ]);
    // Each planet's sphere over its building, by its own shell (#486).
    expect([...sheet.querySelectorAll('[aria-label="Abilities"] .deed')].map((l) => [...l.querySelectorAll('b, span')].map((e) => text(e)))).toEqual([
      ['Shrine', 'Braula banished', 'both abilities', 'active'],
      ['Dance floor', 'Acherontia banished', 'both abilities', 'active'],
      ['Nursery', 'Merops banished', 'both abilities', 'not yet'],
      ['Heart', 'Aethina banished', 'both abilities', 'not yet'],
      ['Armoury', 'The seventh shell banished', 'both abilities', 'not yet'],
      ['Lodge', 'The eighth shell banished', 'both abilities', 'not yet'],
      ['Chandlery', 'The tenth shell banished', 'both abilities', 'not yet'],
    ]);
    // Nothing on it is bought: it only closes.
    expect([...sheet.querySelectorAll('button')].map((b) => text(b))).toEqual(['Close']);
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
