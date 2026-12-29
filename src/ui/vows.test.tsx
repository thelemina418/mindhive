// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, type Action, type GameState } from '../engine/engine';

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
  await click('Crossroads');
  /** Opens the Tree where it isn't, and chooses the shell of that name on it. */
  const tap = async (name: string) => {
    if (drawn.root.querySelector('.the-tree') === null) await click('The Oak choose the next hollow');
    drawn.root.querySelector(`.tree-cell[aria-label="${name}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    drawn.redraw();
  };
  return { ...drawn, click, tap, tab };
}

/** Lilith on its last cell after a defeat of it under the vow at `vow`, fallen again with itself marked, and the hive swarmed to a fresh one of it: a shell already beaten. */
const onLilithAgain = (vow = 0) => {
  const s = lastCell();
  return treeFrom({ ...s, mark: 'lilith', ladder: { ...s.ladder, defeats: [{ shell: 'lilith', vow, credited: 0 }] } });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

/** The vow's line: its words, its button and whether it may be pressed. */
const vow = (root: Element) => {
  const el = group(root, 'Vow')!;
  const button = el.querySelector<HTMLButtonElement>('.vow-take')!;
  return { says: [...el.querySelectorAll('.vow p')].map((p) => [...p.children].map((c) => text(c)).join(' ')).join(' · '), button: text(button), may: !button.disabled };
};
/** The six levels, each its words, and whether it is kept, the next, or later. */
const levels = (root: Element) => [...group(root, 'Vow')!.querySelectorAll('.vow-levels li')].map((li) => `${li.getAttribute('data-is')}: ${text(li)}`);

describe('the vow at the crossroads (spec 09, Made exact: one vow; #623)', () => {
  it('is read from the first fall, with nothing to press while the shell marked is not banished', async () => {
    const app = await treeFrom(lastCell());
    expect(vow(app.root)).toEqual({ says: 'No vow here Acherontia is not banished yet. A vow is for a hollow already freed.', button: 'Take', may: false });
    await app.tap('Galleria');
    await app.click('Mark Galleria');
    expect(vow(app.root)).toEqual({ says: 'Vow I Galleria holds as Braula · +30 royal jelly once', button: 'Take', may: true });
  });

  it('says what each level adds and pays, after the Hero', async () => {
    const app = await onLilithAgain(1);
    expect([...app.root.querySelectorAll('.tree-group')].map((g) => g.getAttribute('aria-label'))).toEqual(['Hero', 'Hollow', 'Vow', 'Queen']);
    expect(levels(app.root)).toEqual([
      'kept: I2 more demonskept',
      'next: IIUnrest starts 4 higher+60 royal jelly',
      'later: IIIIts ground recovers ×1.5+120 royal jelly',
      'later: IV2 more, none asleep+240 royal jelly',
      'later: VGround taken has no wax+480 royal jelly',
      'later: VIFallen demons come back+960 royal jelly',
    ]);
  });

  it('says of the Gate, which sends no surges, that the second level sends them', async () => {
    const s = lastCell('propylaia');
    const app = await treeFrom({ ...s, mark: 'propylaia', ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } });
    expect(levels(app.root)[1]).toBe('later: IISends surges, unrest +4+30 royal jelly');
  });

  it('says so once every level is kept, with none to take', async () => {
    const app = await onLilithAgain(6);
    expect(vow(app.root)).toEqual({ says: 'Vow VI kept Every level is kept on Galleria', button: 'Take', may: false });
  });

  it('raises the marked shell’s bounty by what it pays while it is taken', async () => {
    const app = await treeFrom(lastCell());
    await app.tap('Galleria');
    await app.click('Mark Galleria');
    const lilith = () => text(app.root.querySelector('.tree-defeats'));
    // Beaten once: 30 × 0.25 is 8, rounded.
    expect(lilith()).toBe('banished 1 · bounty 8 royal jelly');
    await app.click('Take');
    expect(lilith()).toBe('banished 1 · bounty 38 royal jelly');
    await app.click('Set aside');
    expect(lilith()).toBe('banished 1 · bounty 8 royal jelly');
  });

  it('is taken in a session too, while the swarm waits (#586)', async () => {
    const app = await onLilithAgain();
    app.tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: app.tab.state.value.clock! });
    app.redraw();
    await app.click('Take');
    expect(app.tab.state.value.nextVow).toBe(true);
    expect(app.tab.state.value.session.mode).toBe('focus');
    expect(text(app.root.querySelector('.next-hive .vow-bound'))).toBe('I');
    // What the shell would pay under it, at the foot (#589).
    expect(text(app.root.querySelector('.next-hive .pays'))).toBe('32 royal jelly bounty');
    expect((app.root.querySelector('.swarm-foot .swarm') as HTMLButtonElement).disabled).toBe(true);
  });

  it('binds the next attempt at the swarm, and stays taken after it', async () => {
    const app = await onLilithAgain();
    await app.click('Take');
    expect(app.tab.state.value.vow).toBe(0);
    // Swarmed by hand to a fresh Lilith, confirmed on its sheet.
    await app.click('Swarm');
    await app.click('Swarm to a fresh Galleria');
    expect(app.tab.state.value.vow).toBe(1);
    await app.click('Crossroads');
    expect(text(group(app.root, 'Vow')!.querySelector('.tree-head span'))).toBe('This hive: I');
    expect(vow(app.root).button).toBe('Set aside');
    // The shell attempted reads what its fall pays now, under the vow bound: a retake's 2, and 30 for the vow.
    await app.tap('Galleria');
    expect(text(app.root.querySelector('.tree-readout'))).toMatch(/here now ?banished 2 · bounty 32 royal jelly/);
  });
});
