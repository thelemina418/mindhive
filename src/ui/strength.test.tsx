// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, strikes, type Action } from '../engine/engine';
import { fmt, type Num } from '../engine/num';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/**
 * The App drawn through a host on a fake clock, on the first screen with a
 * Writing habit (h1) and nothing placed, so the honey a session makes is
 * saved for strength.
 */
function play(shell: 'lilith' | 'propylaia' = 'lilith') {
  let t = 0;
  const steps: Action[] = [
    { type: 'seeOpening', at: 0 },
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
  ];
  const host = createHost(steps.reduce(apply, advanceTo(initialState(0, shell), 0)), t);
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

/** The ledger's honey line for `honey` honey, as `fmt` writes it, its thin spaces read as `text` reads them. */
const honeyLine = (honey: Num) => new RegExp(`^Honey · ${fmt(honey).replace(/\s/g, ' ')} `);

describe('the strength panel (spec 05, UI)', () => {
  it('appears once the first level can be afforded', () => {
    const app = play('propylaia');
    app.session(15);
    // 160 honey at the start and 0.6/s, rising as the builders build the cells up: under the first stingers level's 1 500 (#321).
    expect(app.host.state.value.honey.toNumber()).toBeLessThan(1500);
    expect(panel(app.root)).toBeNull();
    app.session(10);
    expect(app.host.state.value.honey.toNumber()).toBeGreaterThanOrEqual(1500);
    expect(panel(app.root)).not.toBeNull();
    // Hatching 1/300 bees/s is 12 an hour, ×1.5 = 18. After 25 minutes 12 + 1 500/300 = 17 bees: 4 builders (their room),
    // and of the 13 left round(40% × 13) = 5 soldiers. 1,1 is taken; they strike 2,-1 across its two edges, 4 and 1, each
    // from a cell built to level 2 (warmth 0.93): 5 × 0.93 = 4.65/s, ×1.7 = 7.9 (#341).
    expect(rows(app.root)).toEqual(['Brood · 0 · hatching ×1.5 · 12 → 18/h', 'Stingers · 0 · strike ×1.7 · 4.6 → 7.9/s']);
    // Brood's first level costs 15 000 ÷ 1.75 on Propylaia, whose prices are Lilith's ÷ 1.75: drawn disabled.
    expect(buttons(app.root)).toEqual([
      ['8 571 honey', true],
      ['1 500 honey', false],
    ]);
  });

  it('buys a level with a click: the level and readout rise, and the ledger’s honey falls by the price', () => {
    const app = play('propylaia');
    app.session(80);
    const before = app.host.state.value.honey;
    expect(honey(app.root)).toMatch(honeyLine(before));
    button(app.root, 'Stingers').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.stingers).toBe(1);
    // After 80 minutes 28 bees: 4 builders, round(40% × 24) = 10 soldiers. The way is taken to her stout door, 4,0, which
    // has one edge: 4 strike across it from 3,0 at warmth 0.875, ×1.7 = 5.95/s, and the other 6 harry it. ×1.7 = 10.1 (#341).
    expect(rows(app.root)[1]).toBe('Stingers · 1 · strike ×1.7 · 5.9 → 10.1/s');
    expect(app.host.state.value.honey.toNumber()).toBe(before.toNumber() - 1500);
    expect(honey(app.root)).toMatch(honeyLine(app.host.state.value.honey));
    // On Propylaia the next level costs 50 000 ÷ 1.75, out of reach; brood's first, 15 000 ÷ 1.75, is affordable.
    expect(buttons(app.root)).toEqual([
      ['8 571 honey', false],
      ['28 571 honey', true],
    ]);
  });

  it('draws every button disabled in focus', () => {
    const app = play();
    app.session(80);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 80 * MIN + 16 });
    app.pass(16);
    expect(buttons(app.root).map(([, disabled]) => disabled)).toEqual([true, true]);
  });

  it('strikes with the stingers in the Inspector’s strike line', () => {
    const app = play('propylaia');
    app.session(80);
    button(app.root, 'Stingers').click();
    app.pass(16);
    const [key, strike] = Object.entries(strikes(app.host.state.value)).sort((a, b) => b[1] - a[1])[0]!;
    // Her stout door: 4 soldiers across its one edge at warmth 0.875, × 1.7 (#341).
    expect(key).toBe('4,0');
    expect(strike).toBeCloseTo(4 * 0.875037 * 1.7, 5);
    app.selected.value = key;
    app.pass(16);
    expect(inspectorText(app.root)?.join(' | ')).toContain('Strike · 5.9/s');
  });

  it('buys a brood level with a click: its level and hatching rise', () => {
    const app = play();
    app.session(150);
    const before = app.host.state.value.honey;
    button(app.root, 'Brood').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.brood).toBe(1);
    // 12 an hour × 1.5 = 18, × 1.5 = 27.
    expect(rows(app.root)[0]).toBe('Brood · 1 · hatching ×1.5 · 18 → 27/h');
    expect(app.host.state.value.honey.toNumber()).toBe(before.toNumber() - 15000);
    expect(honey(app.root)).toMatch(honeyLine(app.host.state.value.honey));
  });

  it('lists Brood and Stingers in the Grimoire once the panel appears, and no Wax', () => {
    const app = play();
    app.session(15);
    app.view.value = 'grimoire';
    app.pass(16);
    expect(grimoireTitles(app.root)).not.toContain('Strength');
    app.session(10);
    app.view.value = 'grimoire';
    app.pass(16);
    expect(grimoireTitles(app.root)).toEqual(expect.arrayContaining(['Strength', 'Brood', 'Stingers']));
    expect(grimoireTitles(app.root)).not.toContain('Wax');
  });
});

const plan = (root: Element) => root.querySelector('[aria-label="Buildings"]');
const allowanceLine = (root: Element) => text(plan(root)?.querySelector('.allowance .name')?.parentElement);
const pointButton = (root: Element) => plan(root)?.querySelector<HTMLButtonElement>('button[aria-label^="Allowance point,"]') ?? null;

describe('the allowance point (spec 05, UI)', () => {
  it('sits beside the allowance readout once strength shows, its price on its button', () => {
    const app = play();
    app.session(10);
    // Under 1 500 honey: the buildings panel shows, strength doesn't, and nor does the point.
    expect(plan(app.root)).not.toBeNull();
    expect(pointButton(app.root)).toBeNull();
    // A session is at most 180 minutes: 180 more, then 80, save over 60 000.
    app.session(180);
    app.session(80);
    expect(app.host.state.value.honey.toNumber()).toBeGreaterThanOrEqual(60000);
    const button = pointButton(app.root)!;
    expect(text(button)).toBe('60 000 honey');
    expect(button.getAttribute('aria-label')).toBe('Allowance point, 60\u2009000 honey');
    expect(button.disabled).toBe(false);
  });

  it('raises the allowance from 3 to 4 when clicked, and is disabled in focus', () => {
    const app = play();
    // A session is at most 180 minutes: 180, then 80, save over 60 000.
    app.session(180);
    app.session(80);
    expect(app.host.state.value.honey.toNumber()).toBeGreaterThanOrEqual(60000);
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 3/);
    pointButton(app.root)!.click();
    app.pass(16);
    expect(app.host.state.value.strength.points).toBe(1);
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 4/);
    expect(text(pointButton(app.root))).toBe('180 000 honey');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 260 * MIN + 32 });
    app.pass(16);
    expect(pointButton(app.root)!.disabled).toBe(true);
  });
});
