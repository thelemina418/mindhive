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

/** Samael on its last cell, Lilith and Gamaliel fallen, the attempt under the vow at I: its fall holds Votum. */
const underAVow = (): GameState => {
  const s = lastCell('samael');
  return { ...s, vow: 1, ladder: { shell: 'samael', defeats: [{ shell: 'lilith', vow: 0, credited: 0 }, { shell: 'gamaliel', vow: 0, credited: 0 }], completions: [], reliquaries: {} } };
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
    await app.click('Crossroads');
    expect(text(app.root.querySelector('.crossroads-page'))).not.toMatch(/Achievement/);
    // Galleria's power is Regnum, held since its first fall (#648).
    expect(text(app.root.querySelector('.crossroads-shell .power-of'))).toBe('Sphere power activeRegnum Each new hive starts with 1 extra cell.');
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

  it('reads each shell’s power beside it on the Tree, and every achievement at its foot, each with its deed (#586, #648)', async () => {
    const app = await fallFrom(underAVow());
    await app.click('Tend');
    await app.click('Crossroads');
    await app.click('The Tree choose the next shell');
    const sheet = app.root.querySelector('.the-tree')!;
    const power = async (name: string) => {
      sheet.querySelector(`.tree-cell[aria-label="${name}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await Promise.resolve();
      app.redraw();
      return text(sheet.querySelector('.power-of'));
    };
    expect(await power('Galleria')).toMatch(/^Sphere power activeRegnum Each new hive starts with 1 extra cell\./);
    expect([...sheet.querySelectorAll('.sphere-steps li')].map((l) => text(l))).toEqual(['1 1 extra cell, Galleria, active', '2 2 extra cells, 25 h', '3 3 extra cells, 50 h', '4 4 extra cells, 100 h', '5 5 extra cells, 200 h'].map((l) => l.replace(/^(\d) \d/, '$1$1')));
    // Each planet's sphere lets its building have both, by its own shell (#486).
    expect(await power('Braula')).toBe('Sphere power activeShrine may have both of its abilities.');
    expect(await power('Acherontia')).toBe('Sphere power activeDance floor may have both of its abilities.');
    expect(await power('Merops')).toBe('Sphere power once banishedNursery may have both of its abilities.');
    // Not met yet: its power is said and its name kept back; and one with none says nothing.
    expect(await power('Undiscovered, the seventh shell')).toBe('Sphere power once banishedArmoury may have both of its abilities.');
    expect(await power('Undiscovered, the ninth shell')).toBeUndefined();
    const deeds = [...sheet.querySelectorAll('[aria-label="Achievements"] .deed')].map((l) => [...l.querySelectorAll('b, span')].map((e) => text(e)));
    expect(deeds).toEqual([
      ['Votum', 'A shell banished under a vow', 'wax ×1.05', 'active'],
      ['Triplex', 'A shell banished under a vow at III or higher', 'strike ×1.05', 'not yet'],
      ['Iterum', 'A shell banished a second time', 'harvest ×1.05', 'not yet'],
      // Not met yet: the shell's name is kept back.
      ['Transitus', "The ninth shell banished", 'hatching ×1.05', 'not yet'],
      ['Corona', 'The twelfth shell banished', 'breathers ×1.05', 'not yet'],
    ]);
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
