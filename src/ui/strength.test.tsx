// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, buildersNow, HEART, initialState, strengthReadout, strikes, type Action, type GameState } from '../engine/engine';
import { fmt, perSecond, type Num } from '../engine/num';
import { inspectorText } from './inspector.test-helper';
import { beeLine } from './Strength';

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

describe('the Strength group (spec 05, Made exact #343; #368)', () => {
  it('shows at the first tending, five kinds each with its next level, the next five and all the honey covers', () => {
    const app = play();
    expect(app.host.state.value.honey.toNumber()).toBe(160);
    // 6 workers × 0.1 honey; 2 builders × 1 work; 4 soldiers at warmth 0.7, 2.8 strike, her holds as played (#344); 1 bee in 300 s
    // is 12 an hour. A level adds 5% of each. Her starting walls stand full, so no bee lays wax yet: 5% more of nothing is nothing.
    // Each says what one bee of the caste it serves does now and with the next level (#412): a worker's honey on ground worth 1,
    // the rest at warmth 1, a nurse's share of the hatching an hour, as the Heart's line reads it.
    expect(rows(app.root)).toEqual([
      'Foragers · 0 · +5% · a worker makes 0.1 honey/s → 0.105',
      'Craft · 0 · +5% · a builder builds 1 work/s → 1.05',
      'Stingers · 0 · +5% · a soldier strikes 1 hold/s → 1.05',
      'Brood · 0 · +5% · a nurse adds 12 bees/h → 12.6',
      'Wax processing · 0 · +5% · a worker lays 0.3 wax/s → 0.315',
    ]);
    // What a level adds is the same for every kind: written once, beside the caption, and only said on each row.
    expect(text(panel(app.root)!.querySelector('.level-adds'))).toBe('+5% a level');
    expect([...panel(app.root)!.querySelectorAll('.per-bee')].map((p) => text(p))[0]).toBe('a worker makes 0.1 honey/s → 0.105');
    // On Lilith: 88 a level, written beside each row; 88 + 132 + 198 + 297 + 446 for five; 160 honey covers one.
    expect([...panel(app.root)!.querySelectorAll('.strength-price')].map((p) => text(p))).toEqual(['88 honey', '88 honey', '88 honey', '88 honey', '88 honey']);
    // Honey is drawn before each price (#384), a cell of comb, and said in words.
    expect(panel(app.root)!.querySelectorAll('.strength-price .honey-mark[aria-hidden="true"]')).toHaveLength(5);
    // One, five, and all the honey covers (#368): each button's name says its price.
    const each = [
      ['1', false],
      ['5', true],
      ['All', false],
    ] as const;
    expect(buttons(app.root)).toEqual([...each, ...each, ...each, ...each, ...each]);
  });

  it('writes one bee’s rate to three figures, or as many more as tell the next level from it', () => {
    const s = play().host.state.value;
    // 1 + 0.05 × 2000 = 101 work/s, and 101.05 with the next: three figures would write both 101.
    expect(beeLine(s, 'craft', 2000)).toBe('a builder builds 101 work/s → 101.1');
    expect(beeLine(s, 'foragers', 2)).toBe('a worker makes 0.11 honey/s → 0.115');
  });

  it('names each button for its kind, its count and its price', () => {
    const app = play();
    const labels = [...panel(app.root)!.querySelectorAll('button')].slice(0, 3).map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Foragers, next level, 88 honey', 'Foragers, next 5 levels, 1\u2009161 honey', 'Foragers, all the honey covers, 1 level, 88 honey']);
  });

  it('buys a level with a click: the level and readout rise, and the ledger’s honey falls by the price', () => {
    const app = play();
    const before = app.host.state.value.honey;
    button(app.root, 'Foragers').click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.foragers).toBe(1);
    expect(rows(app.root)[0]).toBe('Foragers · 1 · +5% · a worker makes 0.105 honey/s → 0.11');
    // The next level's price rose by half: 88 × 1.5.
    expect(text(panel(app.root)!.querySelector('.strength-price'))).toBe('132 honey');
    expect(app.host.state.value.honey.toNumber()).toBe(before.toNumber() - 88);
    expect(honey(app.root)).toMatch(honeyLine(app.host.state.value.honey));
    // 72 honey left covers no level: every button disabled, the panel kept.
    expect(buttons(app.root).every(([, disabled]) => disabled)).toBe(true);
    expect(text(panel(app.root)!.querySelector('button[aria-label^="Foragers, all"]'))).toBe('All');
  });

  it('buys five, or all the honey covers, of one kind with one click', () => {
    const app = play();
    app.session(25);
    const before = app.host.state.value.honey.toNumber();
    expect(before).toBeGreaterThanOrEqual(1161 + 88);
    panel(app.root)!.querySelector<HTMLButtonElement>('button[aria-label^="Craft, next 5"]')!.click();
    app.pass(16);
    expect(app.host.state.value.strength.levels).toMatchObject({ craft: 5, foragers: 0, stingers: 0, brood: 0 });
    expect(app.host.state.value.honey.toNumber()).toBeCloseTo(before - 1161, 6);
    panel(app.root)!.querySelector<HTMLButtonElement>('button[aria-label^="Brood, all"]')!.click();
    app.pass(16);
    expect(app.host.state.value.strength.levels.brood).toBeGreaterThanOrEqual(1);
    expect(app.host.state.value.honey.toNumber()).toBeLessThan(levelPriceNext(app.host.state.value));
  });

  it('draws every button disabled in focus', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 16 });
    app.pass(16);
    expect(buttons(app.root).map(([, disabled]) => disabled).every(Boolean)).toBe(true);
  });

  it('strikes with the stingers in the Inspector’s strike line', () => {
    // On Propylaia, where the 4 strike 1,1 (#341).
    const app = play('propylaia');
    const [key, strike] = Object.entries(strikes(app.host.state.value)).sort((a, b) => b[1] - a[1])[0]!;
    button(app.root, 'Stingers').click();
    app.pass(16);
    app.selected.value = key;
    app.pass(16);
    expect(inspectorText(app.root)?.join(' | ')).toContain(`Strike · ${perSecond(strike * 1.05)}`);
  });

  it('builds faster with craft in the Inspector’s lead', () => {
    const app = play();
    const [built] = buildersNow(app.host.state.value);
    app.selected.value = built!.key;
    app.pass(16);
    expect(inspectorText(app.root)?.join(' | ')).toContain('To level 1 · 0 / 150 · 2 builders · 2/s');
    button(app.root, 'Craft').click();
    app.pass(16);
    expect(inspectorText(app.root)?.join(' | ')).toContain('To level 1 · 0 / 150 · 2 builders · 2.1/s');
  });

  it('hatches faster with brood in the Heart’s hatching line', () => {
    const app = play();
    app.selected.value = HEART;
    app.pass(16);
    expect(inspectorText(app.root)).toContain('Hatching · 12/h');
    button(app.root, 'Brood').click();
    app.pass(16);
    expect(inspectorText(app.root)).toContain('Hatching · 12.6/h');
  });

  it('lists the five kinds in the Grimoire with the panel, Wax beside them on a shell that sends husks (#344)', () => {
    const app = play();
    // The Grimoire opens once a first session has ended.
    app.session(10);
    app.view.value = 'grimoire';
    app.pass(16);
    expect(grimoireTitles(app.root)).toEqual(expect.arrayContaining(['Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Wax processing', 'Wax']));
  });
});

/** The cheapest next level of any kind in `state`. */
const levelPriceNext = (state: GameState) => Math.min(...strengthReadout(state).kinds.map((k) => k.price));

const plan = (root: Element) => root.querySelector('[aria-label="Build"]');
const propolisLine = (root: Element) => text(plan(root)?.querySelector('.propolis-count'));
const propolisButton = (root: Element) => plan(root)?.querySelector<HTMLButtonElement>('button[aria-label^="A measure of propolis,"]') ?? null;

describe('the measure of propolis (spec 05, UI)', () => {
  it('sits beside the propolis readout from the first screen, its price on its button, waiting for the honey', () => {
    const app = play();
    // A new game's 160 honey: the point is shown, its 1 225 not covered.
    const button = propolisButton(app.root)!;
    expect(text(button)).toBe('1 225 honey');
    expect(button.getAttribute('aria-label')).toBe('A measure of propolis, 1\u2009225 honey');
    expect(button.disabled).toBe(true);
    app.session(50);
    expect(app.host.state.value.honey.toNumber()).toBeGreaterThanOrEqual(1225);
    expect(propolisButton(app.root)!.disabled).toBe(false);
  });

  it('raises the propolis from 1 to 2 when clicked, and is not drawn in focus', () => {
    const app = play();
    app.session(50);
    expect(propolisLine(app.root)).toBe('0 of 1');
    propolisButton(app.root)!.click();
    app.pass(16);
    expect(app.host.state.value.strength.propolis).toBe(1);
    expect(propolisLine(app.root)).toBe('0 of 2');
    expect(text(propolisButton(app.root))).toBe('2 695 honey');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: app.host.state.value.clock! });
    app.pass(16);
    // In focus the Build group gives its place to the session view (#370): no point to buy.
    expect(propolisButton(app.root)).toBeNull();
  });
});
