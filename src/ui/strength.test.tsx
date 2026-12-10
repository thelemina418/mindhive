// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, hiveFront, initialState, strikes, type Action } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/**
 * The App drawn through a host on a fake clock, on the first screen with a
 * Writing habit (h1) and nothing placed, so the honey a session makes is
 * saved for strength.
 */
function play() {
  let t = 0;
  const steps: Action[] = [
    { type: 'seeOpening', at: 0 },
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
  ];
  const host = createHost(steps.reduce(apply, advanceTo(initialState(0, 'lilith'), 0)), t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={view}
        selected={selected}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  draw();
  return {
    host,
    root,
    selected,
    view,
    /** A focus session of `minutes` played, ended and its report closed: back in tending. */
    session(minutes: number) {
      host.dispatch({ type: 'beginFocus', habit: 'h1', minutes, at: t });
      this.pass(minutes * MIN);
      host.dispatch({ type: 'endFocus', at: t });
      host.dispatch({ type: 'dismiss', at: t });
      this.pass(16);
    },
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const panel = (root: Element) => root.querySelector('[aria-label="Strength"]');
const rows = (root: Element) => [...(panel(root)?.querySelectorAll('.strength-readout') ?? [])].map((r) => text(r));
const buttons = (root: Element) => [...(panel(root)?.querySelectorAll('button') ?? [])].map((b) => [text(b), (b as HTMLButtonElement).disabled] as const);
const button = (root: Element, name: string) => panel(root)!.querySelector<HTMLButtonElement>(`button[aria-label^="${name},"]`)!;
const grimoireTitles = (root: Element) => [...root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
const honey = (root: Element) => text(root.querySelector('.ledger'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the strength panel (spec 05, UI)', () => {
  it('appears once the first level can be afforded', () => {
    const app = play();
    app.session(70);
    // Seventy minutes save about 7 880 honey, eighty more than 10 000: the first stingers level costs 10 000.
    expect(panel(app.root)).toBeNull();
    app.session(10);
    expect(panel(app.root)).not.toBeNull();
    expect(rows(app.root)).toEqual(['Brood · 0 · hatching ×1.5 · 1.2 → 1.9/min', 'Stingers · 0 · strike ×1.7 · 169 → 287.3/s', 'Wax · 0 · recovery ×1.5 · 4.5 → 6.7/s']);
    // Brood's and wax's first levels cost 30 000: drawn disabled.
    expect(buttons(app.root)).toEqual([
      ['30 000 honey', true],
      ['10 000 honey', false],
      ['30 000 honey', true],
    ]);
  });

  it('buys a level with a click: the level and readout rise, and the ledger’s honey falls by the price', () => {
    const app = play();
    app.session(80);
    expect(honey(app.root)).toMatch(/^Honey · 10 245 /);
    button(app.root, 'Stingers').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.stingers).toBe(1);
    expect(rows(app.root)[1]).toBe('Stingers · 1 · strike ×1.7 · 287.3 → 488.4/s');
    expect(honey(app.root)).toMatch(/^Honey · 245 /);
    // The next level costs 30 000, as do brood's and wax's first: drawn disabled, the panel kept.
    expect(buttons(app.root)).toEqual([
      ['30 000 honey', true],
      ['30 000 honey', true],
      ['30 000 honey', true],
    ]);
  });

  it('draws every button disabled in focus', () => {
    const app = play();
    app.session(80);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 80 * MIN + 16 });
    app.pass(16);
    expect(buttons(app.root).map(([, disabled]) => disabled)).toEqual([true, true, true]);
  });

  it('strikes with the stingers in the Inspector’s strike line', () => {
    const app = play();
    app.session(80);
    button(app.root, 'Stingers').click();
    app.pass(16);
    const [key, strike] = Object.entries(strikes(app.host.state.value)).sort((a, b) => b[1] - a[1])[0]!;
    // The lead cell takes 0.6 of the strike with three cells struck: 169 × 1.7 × 0.6.
    expect(strike).toBeCloseTo(172.38, 9);
    app.selected.value = key;
    app.pass(16);
    expect(inspectorText(app.root)?.join(' | ')).toContain('Strike · 172.3/s');
  });

  it('buys a brood level with a click: its level and hatching rise', () => {
    const app = play();
    app.session(150);
    button(app.root, 'Brood').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.brood).toBe(1);
    expect(rows(app.root)[0]).toBe('Brood · 1 · hatching ×1.5 · 2.3 → 3.5/min');
    expect(honey(app.root)).toMatch(/^Honey · 310 /);
  });

  it('buys a wax level with a click: its level and recovery rise, and the Inspector’s hold line shows the wax', () => {
    const app = play();
    app.session(150);
    const key = hiveFront(app.host.state.value)[0]!;
    app.selected.value = key;
    app.pass(16);
    expect(text(app.root.querySelector('.inspector'))).not.toContain('wax');
    button(app.root, 'Wax').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.wax).toBe(1);
    expect(rows(app.root)[2]).toBe('Wax · 1 · recovery ×1.5 · 4.8 → 7.2/s');
    expect(text(app.root.querySelector('.inspector'))).toMatch(/recovers [\d.]+\/s · wax ×1\.5/);
    expect(app.root.querySelectorAll('.inspector .row').length).toBeLessThanOrEqual(5);
  });

  it('lists Brood and Wax in the Grimoire once the panel appears', () => {
    const app = play();
    app.session(70);
    app.view.value = 'grimoire';
    app.pass(16);
    expect(grimoireTitles(app.root)).not.toContain('Wax');
    app.session(10);
    app.view.value = 'grimoire';
    app.pass(16);
    expect(grimoireTitles(app.root)).toEqual(expect.arrayContaining(['Strength', 'Brood', 'Stingers', 'Wax']));
  });
});

const plan = (root: Element) => root.querySelector('[aria-label="Buildings"]');
const allowanceLine = (root: Element) => text(plan(root)?.querySelector('.allowance .name')?.parentElement);
const pointButton = (root: Element) => plan(root)?.querySelector<HTMLButtonElement>('button[aria-label^="Allowance point,"]') ?? null;

describe('the allowance point (spec 05, UI)', () => {
  it('sits beside the allowance readout once strength shows, its price on its button', () => {
    const app = play();
    app.session(10);
    // About 380 honey: the buildings panel shows, strength doesn't, and nor does the point.
    expect(plan(app.root)).not.toBeNull();
    expect(pointButton(app.root)).toBeNull();
    // A session is at most 180 minutes: 180 more, then 35, save about 61 440.
    app.session(180);
    app.session(35);
    const button = pointButton(app.root)!;
    expect(text(button)).toBe('60 000 honey');
    expect(button.getAttribute('aria-label')).toBe('Allowance point, 60\u2009000 honey');
    expect(button.disabled).toBe(false);
  });

  it('raises the allowance from 3 to 4 when clicked, and is disabled in focus', () => {
    const app = play();
    // A session is at most 180 minutes: 180, then 45, save about 61 440.
    app.session(180);
    app.session(45);
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 3/);
    pointButton(app.root)!.click();
    app.pass(16);
    expect(app.host.state.value.strength.points).toBe(1);
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 4/);
    expect(text(pointButton(app.root))).toBe('180 000 honey');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 225 * MIN + 32 });
    app.pass(16);
    expect(pointButton(app.root)!.disabled).toBe(true);
  });
});
