// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, affects, apply, initialState, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/** The App drawn through a host on a fake clock, on the first screen with a Writing habit (h1), its start `over` changed. */
function play(over: (s: GameState) => GameState = (s) => s) {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(0, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const host = createHost(over(seen), t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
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
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const panel = (root: Element) => root.querySelector('[aria-label="Build"]');
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind') ?? [])].map((b) => text(b));
const kindButton = (root: Element, kind: string) => [...(panel(root)?.querySelectorAll<HTMLButtonElement>('.building-kind') ?? [])].find((b) => text(b)?.startsWith(`${kind} ·`))!;
const armed = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind[aria-pressed="true"]') ?? [])].map((b) => text(b)?.split(' · ')[0]);
const propolisLine = (root: Element) => text(panel(root)?.querySelector('.propolis-count'));
const propolisButton = (root: Element) => panel(root)?.querySelector<HTMLButtonElement>('.propolis button');
const cell = (root: Element, key: string) => root.querySelector<SVGGElement>(`svg.map [data-cell="${key}"]`)!;
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-building]')).map((g) => g.getAttribute('data-cell'));
const siteMarks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-site]')).map((g) => [g.getAttribute('data-cell'), g.querySelector('[data-site]')!.getAttribute('data-site')]);
const inspector = (root: Element) => inspectorText(root) ?? [];

/** `s` with `points` propolis bought. */
const pointed = (points: number) => (s: GameState): GameState => ({ ...s, strength: { ...s.strength, propolis: points } });

/** The App in tending after a first focus session of `minutes` with nothing placed, its honey saved, its start `over` changed. */
function saved(minutes: number, over?: (s: GameState) => GameState) {
  const app = play(over);
  app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes, at: 0 });
  app.pass(minutes * MIN);
  app.host.dispatch({ type: 'endFocus', at: minutes * MIN });
  app.host.dispatch({ type: 'dismiss', at: minutes * MIN });
  app.pass(16);
  return app;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Build group (spec 04, The tended hive; #368)', () => {
  it('appears from the first screen, the propolis’s point free: one row a kind held, by its points, and the propolis with its point’s price', () => {
    const app = play();
    expect(panel(app.root)).not.toBeNull();
    expect(kinds(app.root)).toEqual(['nursery · 1 propolis', 'lodge · 1 propolis', 'armoury · 1 propolis', 'chandlery · 1 propolis']);
    expect(propolisLine(app.root)).toBe('0 of 1');
    // The point's price on its button, which the 160 honey a new game starts with doesn't cover.
    expect(text(propolisButton(app.root))).toBe('1 225 honey');
    expect(propolisButton(app.root)?.disabled).toBe(true);
    expect(kindButton(app.root, 'nursery').disabled).toBe(false);
    // In focus the group keeps its place with no control in it (ADR 0025, #386): each kind is read in its button's room, and the point's button leaves its room.
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(16);
    expect(panel(app.root)!.querySelectorAll('button')).toHaveLength(0);
    expect(kinds(app.root)).toEqual(['nursery · 1 propolis', 'lodge · 1 propolis', 'armoury · 1 propolis', 'chandlery · 1 propolis']);
    expect(propolisLine(app.root)).toBe('0 of 1');
    expect(panel(app.root)!.querySelector('.propolis .stand-in.buy-point')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('arms a kind with a click, places it on each cell clicked while armed, and disarms on a second click', () => {
    const app = saved(15, pointed(1));
    kindButton(app.root, 'nursery').click();
    app.pass(16);
    expect(armed(app.root)).toEqual(['nursery']);
    cell(app.root, '1,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    // Held ground: it stands at once, and no honey is paid.
    expect(app.host.state.value.buildings).toEqual({ '1,0': 'nursery' });
    expect(armed(app.root)).toEqual(['nursery']);
    // Still armed: the shell's ground takes a site, holding the last free point.
    cell(app.root, '9,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(app.host.state.value.sites).toEqual({ '9,0': 'nursery' });
    expect(siteMarks(app.root)).toEqual([['9,0', 'nursery']]);
    expect(propolisLine(app.root)).toBe('2 of 2');
    kindButton(app.root, 'nursery').click();
    app.pass(16);
    expect(armed(app.root)).toEqual([]);
    cell(app.root, '0,1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(Object.keys(app.host.state.value.buildings)).toEqual(['1,0']);
  });

  it('disarms on Esc, and on a click on a cell that won’t take the kind, which it inspects', async () => {
    const app = saved(15);
    kindButton(app.root, 'lodge').click();
    app.pass(16);
    // Esc is listened for once the frame's effects have run.
    await vi.waitFor(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      app.pass(16);
      expect(armed(app.root)).toEqual([]);
    });
    kindButton(app.root, 'lodge').click();
    app.pass(16);
    cell(app.root, '0,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(armed(app.root)).toEqual([]);
    expect(app.host.state.value.buildings).toEqual({});
    expect(app.selected.value).toBe('0,0');
  });

  it('previews what the armed kind would act on from the pointed cell (#302)', () => {
    const app = saved(15);
    const related = () => [...app.root.querySelectorAll('svg.map .related [data-related]')].map((g) => g.getAttribute('data-related')).sort();
    kindButton(app.root, 'armoury').click();
    app.pass(16);
    cell(app.root, '1,0').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', bubbles: false }));
    app.pass(16);
    const would = affects(app.host.state.value, 'armoury', '1,0').sort();
    expect(would).toEqual(['1,0']);
    expect(related()).toEqual(would);
    // Disarmed, the same cell marks what stands on it: nothing.
    kindButton(app.root, 'armoury').click();
    app.pass(16);
    expect(related()).toEqual([]);
  });

  it('draws a site faint and reads it in the Inspector: its kind and points, and why it waits, with Move and Take down', () => {
    const app = saved(15);
    app.host.dispatch({ type: 'place', kind: 'armoury', cell: '9,0', at: 15 * MIN });
    app.selected.value = '9,0';
    app.pass(16);
    expect(siteMarks(app.root)).toEqual([['9,0', 'armoury']]);
    expect(marks(app.root)).toEqual([]);
    expect(inspector(app.root)[0]).toMatch(/^Armoury site · 1 propolis · \S+ · depth \d+ · waits for its ground$/);
    const actions = [...app.root.querySelectorAll('[aria-label="Inspector"] button')].map((b) => text(b));
    expect(actions).toEqual(['Beeline', 'Move', 'Take down']);
  });

  it('shows each kind’s mark on its cell, a shape of its own, and its line in the Inspector with its level', () => {
    // 1,1 held by hand: a fourth free cell beside the Heart's three.
    const app = play((s) => ({ ...pointed(3)(s), map: { ...s.map, cells: { ...s.map.cells, '1,1': { ...s.map.cells['1,1']!, side: 'hive' } } } }));
    const placed = { '1,-1': 'nursery', '1,0': 'lodge', '0,1': 'armoury', '1,1': 'chandlery' } as const;
    for (const [cellKey, kind] of Object.entries(placed)) app.host.dispatch({ type: 'place', kind, cell: cellKey, at: 0 });
    app.pass(16);
    expect(marks(app.root).sort()).toEqual(Object.keys(placed).sort());
    const shape = (kind: string) => [...app.root.querySelectorAll(`[data-building="${kind}"] path`)].map((p) => p.getAttribute('d'));
    for (const kind of Object.values(placed)) {
      expect(shape(kind).length, kind).toBeGreaterThan(0);
      for (const other of Object.values(placed)) if (other !== kind) expect(shape(kind).filter((p) => shape(other).includes(p)), `${kind} ${other}`).toEqual([]);
      // Its level in bars under the mark: one at level 1.
      expect(app.root.querySelectorAll(`[data-building="${kind}"] [data-bars="1"] line`), kind).toHaveLength(1);
    }
    const line = (cellKey: string) => {
      app.selected.value = cellKey;
      app.pass(16);
      const lines = inspector(app.root);
      // Its heading is the building and its level; its second line, what it gives.
      return [lines[0]!.split(' · the hive’s')[0], lines.find((l) => l?.startsWith('Gives · '))];
    };
    expect(line('1,-1')).toEqual(['Nursery · level 1 of 5', 'Gives · room for 3 nurses']);
    expect(line('1,0')).toEqual(['Lodge · level 1 of 5', 'Gives · room for 4 builders']);
    expect(line('0,1')).toEqual(['Armoury · level 1 of 5', 'Gives · room for 1 champion']);
    expect(line('1,1')).toEqual(['Chandlery · level 1 of 5', 'Gives · +1 wall on every cell']);
  });

  it('shows a site raised as it rises on its cell', () => {
    // A nursery stands on 1,0 and is lost to the shell: a site on its cell, raised again once the hive retakes it.
    const app = play((s) => ({ ...s, sites: { '1,0': 'nursery' } }));
    expect(siteMarks(app.root)).toEqual([['1,0', 'nursery']]);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(1000);
    const mark = app.root.querySelector('[data-cell="1,0"] [data-building]')!;
    expect(mark.getAttribute('data-building')).toBe('nursery');
    expect(mark.getAttribute('data-rising')).toBe('nursery');
    // Drawn again two seconds on, it has risen and stands.
    app.pass(2000);
    expect(app.root.querySelector('[data-cell="1,0"] [data-building]')?.getAttribute('data-rising')).toBeNull();
  });
});

describe('the build-up order in the Build group (spec 04, The tended hive, Levels)', () => {
  /** Each row of the build-up order, as its name reads it. */
  const levels = (root: Element) => [...(panel(root)?.querySelectorAll('.building-levels .building-level') ?? [])].map((p) => p.getAttribute('aria-label'));
  const step = (root: Element, label: string) => panel(root)!.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;

  it('gives each standing building with levels its row, and puts a level into the order or takes one out with its + and −', () => {
    const app = play((s) => ({ ...s, buildings: { '1,0': 'nursery', '0,1': 'nectary' }, strength: { ...s.strength, propolis: 1 } }));
    // The nectary has one level: no row. The nursery's next level's price is read before any is ordered (#407).
    expect(levels(app.root)).toEqual(['nursery · level 1 of 5 · work 0/300 · 600 honey']);
    expect(step(app.root, 'Order one level fewer for the nursery at 1,0').disabled).toBe(true);
    step(app.root, 'Order a level for the nursery at 1,0').click();
    app.pass(16);
    step(app.root, 'Order a level for the nursery at 1,0').click();
    app.pass(16);
    expect(app.host.state.value.orders.buildUp).toEqual(['1,0', '1,0']);
    expect(levels(app.root)).toEqual(['nursery · level 1 of 5 · 2 ordered · work 0/300 · 600 honey · 1st']);
    // Level 4 next, and its cell is not at level 3: no more (spec 04, Late buildings).
    expect(step(app.root, 'Order a level for the nursery at 1,0').disabled).toBe(true);
    step(app.root, 'Order one level fewer for the nursery at 1,0').click();
    app.pass(16);
    expect(app.host.state.value.orders.buildUp).toEqual(['1,0']);
  });

  it('reads the builders’ work on the head entry as a session goes, and the level once it rises', () => {
    const app = play((s) => ({ ...s, honey: D(100_000), buildings: { '1,0': 'lodge' }, strength: { ...s.strength, propolis: 1 }, orders: { ...s.orders, buildUp: ['1,0'] } }));
    /** The session ended and its report dismissed: tending, the group in the panel again. */
    const tend = () => {
      const at = app.host.state.value.clock!;
      app.host.dispatch({ type: 'endFocus', at });
      app.host.dispatch({ type: 'dismiss', at });
      app.pass(16);
    };
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(60_000);
    // In the session the row stays, its work live and its −/+ gone, their room kept (ADR 0025, #386).
    const working = levels(app.root)[0]!;
    expect(working).toMatch(/^lodge · level 1 of 5 · 1 ordered · work \d+\/300 · 600 honey · 1st$/);
    expect(Number(working.match(/work (\d+)/)![1])).toBeGreaterThan(0);
    expect(panel(app.root)!.querySelectorAll('button')).toHaveLength(0);
    // The steps' place is the row's own column, so it stays with nothing in it.
    expect(panel(app.root)!.querySelector('.building-level .steps')?.childElementCount).toBe(0);
    tend();
    expect(panel(app.root)!.querySelectorAll('.building-level .steps button')).toHaveLength(2);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.host.state.value.clock! });
    for (let m = 0; m < 50 && app.host.state.value.buildingLevels['1,0']?.level !== 2; m++) app.pass(MIN);
    expect(levels(app.root)).toEqual(['lodge · level 2 of 5 · work 0/900 · 2400 honey']);
    tend();
    expect(levels(app.root)).toEqual(['lodge · level 2 of 5 · work 0/900 · 2400 honey']);
  });
});

describe('the Build group in marks and bars (ADR 0025; #384)', () => {
  const points = (root: Element) => [...panel(root)!.querySelectorAll('.propolis .points .point')].map((p) => `${p.hasAttribute('data-planet') ? 'planet' : 'point'}${p.hasAttribute('data-spent') ? ' spent' : ''}`);
  const row = (root: Element, key: string) => panel(root)!.querySelector(`[data-row="level:${key}"]`)!;
  const bars = (root: Element, key: string) => [...row(root, key).querySelectorAll('.level-bars [data-bar]')].map((b) => b.getAttribute('data-bar'));

  it('draws the propolis as a row of points, the spent ones filled and the planets’ last, as diamonds', () => {
    // One of the hive's own, one bought, one from ☉'s level 3 (five and a half hours); a nursery stands on one of them.
    const app = play((s) => ({ ...pointed(1)(s), planetTime: { Sun: 5.5 * 3600 }, buildings: { '1,0': 'nursery' } }));
    expect(propolisLine(app.root)).toBe('1 of 3 · 1 from planets');
    expect(points(app.root)).toEqual(['point spent', 'point', 'planet']);
    expect(panel(app.root)!.querySelector('.propolis .points [data-planet] path')).not.toBeNull();
    expect(panel(app.root)!.querySelector('.propolis .points :not([data-planet]) circle')).not.toBeNull();
  });

  it('gives each kind’s button its map mark, its name and the points it costs, and says them in words', () => {
    const app = play();
    const button = kindButton(app.root, 'lodge');
    // The lodge's mark as its cell would draw it, with no bars.
    expect(button.querySelector('.kind-mark .building.lodge path')?.getAttribute('d')).toBe('M-2.3 2.3V-0.5L0 -2.8L2.3 -0.5V2.3Z');
    expect(button.querySelectorAll('.kind-mark .bars line')).toHaveLength(0);
    expect(button.querySelectorAll('.cost .point[data-spent]')).toHaveLength(1);
    expect(button.querySelector('.kind-mark')?.getAttribute('aria-hidden')).toBe('true');
    expect(text(button)).toBe('lodge · 1 propolis');
  });

  it('draws a building’s level as a bar of segments, built, ordered and still to order, the next filled as far as its work has come, and its turn in the order', () => {
    const app = play((s) => ({
      ...pointed(1)(s),
      buildings: { '1,0': 'nursery', '0,1': 'lodge' },
      buildingLevels: { '0,1': { level: 2, work: 450 } },
      orders: { ...s.orders, buildUp: ['0,1', '1,0'] },
    }));
    expect(bars(app.root, '1,0')).toEqual(['built', 'ordered', 'none', 'none', 'none']);
    expect(bars(app.root, '0,1')).toEqual(['built', 'built', 'ordered', 'none', 'none']);
    // 450 of the 900 a lodge's third level takes: that level's segment half filled, its numbers beside it.
    expect(row(app.root, '0,1').querySelector<HTMLElement>('.level-bars [data-bar="ordered"] b')!.style.width).toBe('50.0%');
    expect(row(app.root, '0,1').querySelectorAll('.level-bars b')).toHaveLength(1);
    expect(text(row(app.root, '0,1').querySelector('.count'))).toBe('450 / 900');
    expect(text(row(app.root, '1,0').querySelector('.count'))).toBe('0 / 300');
    // The lodge heads the order, the nursery follows.
    expect([text(row(app.root, '0,1').querySelector('.turn')), text(row(app.root, '1,0').querySelector('.turn'))]).toEqual(['1st', '2nd']);
    expect(row(app.root, '1,0').querySelector('.kind-mark .building.nursery')).not.toBeNull();
  });

  it('gives a building out of the order its next level’s price, the builders’ work and the honey, and no turn, no segment filled past those built (#407)', () => {
    const app = play((s) => ({ ...s, buildings: { '1,0': 'armoury' } }));
    expect(bars(app.root, '1,0')).toEqual(['built', 'none', 'none', 'none', 'none']);
    expect(text(row(app.root, '1,0').querySelector('.count'))).toBe('0 / 300');
    expect(text(row(app.root, '1,0').querySelector('.level-price'))).toBe('600');
    expect(row(app.root, '1,0').querySelector('.level-price .honey-mark')).not.toBeNull();
    expect(row(app.root, '1,0').getAttribute('aria-label')).toBe('armoury · level 1 of 5 · work 0/300 · 600 honey');
    expect(row(app.root, '1,0').querySelector('.turn')).toBeNull();
    expect(row(app.root, '1,0').querySelector('.level-bars b')).toBeNull();
  });

  it('keeps a building at its top level its row, read as at its top: every segment built, `top`, no price and no −/+ (#407)', () => {
    // Set by hand: play takes a session's building to reach a top level.
    const app = play((s) => ({ ...s, buildings: { '1,0': 'nursery', '0,1': 'lodge' }, buildingLevels: { '0,1': { level: 5, work: 0 } }, strength: { ...s.strength, propolis: 1 } }));
    expect([row(app.root, '1,0'), row(app.root, '0,1')].map((r) => r.getAttribute('aria-label'))).toEqual(['nursery · level 1 of 5 · work 0/300 · 600 honey', 'lodge · level 5 of 5 · top']);
    expect(bars(app.root, '0,1')).toEqual(['built', 'built', 'built', 'built', 'built']);
    expect(text(row(app.root, '0,1').querySelector('.count'))).toBe('top');
    expect(text(row(app.root, '0,1').querySelector('.level-price'))).toBe('');
    // Its steps' place is kept, empty, so its bar ends where the others' do.
    expect(row(app.root, '0,1').querySelector('.steps')?.childElementCount).toBe(0);
    expect(row(app.root, '1,0').querySelectorAll('.steps button')).toHaveLength(2);
  });
});

describe('the champions in the Front group (spec 04, The tended hive, Orders; #368)', () => {
  const champions = (root: Element) => root.querySelector('[aria-label="Front"] .mark-row.champions');
  const train = (root: Element) => [...(champions(root)?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.getAttribute('aria-label')?.startsWith('Train a champion'))!;
  /** The toggle after the champions' name: the training in a session. */
  const training = (root: Element) => champions(root)!.querySelector<HTMLButtonElement>('button[aria-label="Train champions by themselves in a session"]')!;

  it('shows nothing of them until an armoury gives them room', () => {
    const app = play();
    expect(champions(app.root)).toBeNull();
  });

  it('reads the champions and the next one’s price, trains one with the button that carries it, and turns the training on with the toggle after their name', () => {
    // The training off: in the session the hive trains none by itself.
    const app = saved(15, (s) => ({ ...s, buildings: { '1,0': 'armoury' }, orders: { ...s.orders, train: false } }));
    app.host.replace({ ...app.host.state.value, honey: D(1000) });
    app.pass(16);
    expect(champions(app.root)?.getAttribute('aria-label')).toBe('Champions · 0 of 1 · next 250 honey');
    // The cost is on the button after honey's mark, as the propolis's next point's is, and the bar is those held against their room.
    expect([text(train(app.root)), train(app.root).getAttribute('aria-label'), text(champions(app.root)?.querySelector('.count'))]).toEqual(['250', 'Train a champion for 250 honey', '0 / 1']);
    expect(train(app.root).querySelector('.honey-mark[aria-hidden="true"]')).not.toBeNull();
    expect(training(app.root).getAttribute('aria-pressed')).toBe('false');
    train(app.root).click();
    app.pass(16);
    expect(app.host.state.value.hive.champions).toBe(1);
    expect(champions(app.root)?.getAttribute('aria-label')).toBe('Champions · 1 of 1 · next 450 honey');
    expect([text(train(app.root)), text(champions(app.root)?.querySelector('.count')), champions(app.root)?.querySelector<HTMLElement>('.bar .fill')?.style.width]).toEqual(['450', '1 / 1', '100.00%']);
    // The armoury's room is full: the button waits for more.
    expect(train(app.root).disabled).toBe(true);
    training(app.root).click();
    app.pass(16);
    expect(app.host.state.value.orders.train).toBe(true);
    expect(training(app.root).getAttribute('aria-pressed')).toBe('true');
    // In focus the row stays with no control in it (ADR 0025, #386): its bar and count live, the training on as a plain mark.
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.host.state.value.clock! });
    app.pass(16);
    expect(champions(app.root)!.querySelectorAll('button')).toHaveLength(0);
    expect(text(champions(app.root)!.querySelector('.count'))).toBe('1 / 1');
    expect(champions(app.root)!.querySelector('.tag.set[data-on]')).not.toBeNull();
    // The button's room is kept with its price in it, unseen, so a long price holds the row's places in focus as in tending (#387).
    expect(text(champions(app.root)!.querySelector('.steps .stand-in.train[aria-hidden="true"]'))).toBe('450');
  });

  it('holds its row at any price: the price grouped as the panel writes one, and the steps’ place as wide as it needs (#387)', () => {
    // Nine champions held: the tenth's price has five figures.
    const app = saved(15, (s) => ({ ...s, buildings: { '1,0': 'armoury' }, hive: { ...s.hive, champions: 9 } }));
    app.pass(16);
    expect(text(train(app.root))).toMatch(/^\d\d \d{3}$/);
    const css = readFileSync(join(import.meta.dirname, 'mark-rows.css'), 'utf8');
    expect(css.slice(css.indexOf('.mark-row.champions {')).match(/\{([^}]*)\}/)![1]).toContain('minmax(var(--steps-place), max-content)');
  });
});
