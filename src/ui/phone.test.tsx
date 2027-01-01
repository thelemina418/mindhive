// @vitest-environment happy-dom
/** A phone's screen (#640): the bar at its foot, the hive screen's two halves and a session's own screen, drawn through the App. What the sheets hide is theirs; here is what the halves are marked as. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, apply, HEART, initialState, type Action, type GameState } from '../engine/engine';
import { phone, sideways } from './phone';
import { raised } from '../engine/ground.test-helper';
import { closeTo, FIT, viewRect } from './viewport';

const MIN = 60_000;
const first = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
/** After a first session, its report closed. */
const after = (): GameState => {
  let s = acted(first(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
  s = acted(advanceTo(s, 25 * MIN), { type: 'endFocus', at: 25 * MIN });
  return acted(s, { type: 'dismiss', at: 25 * MIN });
};

async function playing(start: GameState) {
  const state: Signal<GameState> = signal(start);
  const selected = signal<string | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  const settle = () => new Promise((done) => setTimeout(done, 0));
  render(<App state={state} dispatch={(a: Action) => void (state.value = apply(state.value, a))} now={() => state.value.clock ?? 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  await settle();
  const press = async (el: Element | null | undefined) => {
    if (!el) throw new Error('no such control');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle();
  };
  const screen = () => root.querySelector<HTMLElement>('.screen')!.dataset;
  const tabs = () => [...root.querySelectorAll('.phone-bar button')];
  return { root, state, selected, screen, press, settle, tabs, tab: (name: string) => press(tabs().find((b) => b.textContent === name)), names: () => tabs().map((b) => b.textContent), on: () => tabs().filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent) };
}

beforeEach(() => void (phone.value = true));
afterEach(() => {
  phone.value = false;
  document.body.innerHTML = '';
});

describe('a phone’s screen (#640)', () => {
  it('has its bar from the start, the later screens as they come, and a wider window has none', async () => {
    expect((await playing(first())).names()).toEqual(['Map', 'Hive']);
    const app = await playing(after());
    expect(app.names()).toEqual(['Map', 'Hive', 'Almanac', 'Grimoire']);
    phone.value = false;
    await app.settle();
    expect([app.names(), app.screen().half, app.screen().calm]).toEqual([[], undefined, undefined]);
  });

  it('goes between the hive’s two halves and the other screens, and comes back to the half asked for', async () => {
    const app = await playing(after());
    expect([app.on(), app.screen().half]).toEqual([['Map'], 'map']);
    await app.tab('Hive');
    expect([app.on(), app.screen().half]).toEqual([['Hive'], 'hive']);
    await app.tab('Almanac');
    expect([app.on(), app.root.querySelector('main.almanac') !== null]).toEqual([['Almanac'], true]);
    await app.tab('Map');
    expect([app.on(), app.screen().half]).toEqual([['Map'], 'map']);
  });

  it('makes the hive’s half what the page is about, for a screen reader', async () => {
    const app = await playing(after());
    const column = () => app.root.querySelector('.column')!;
    expect([column().getAttribute('role'), column().getAttribute('aria-label')]).toEqual(['main', 'Hive']);
    phone.value = false;
    await app.settle();
    expect(column().getAttribute('role')).toBeNull();
  });

  it('shows a cell’s card for a cell selected, and lets it be put away', async () => {
    const app = await playing(acted(after(), { type: 'raise', building: 'armoury', at: 25 * MIN }));
    app.selected.value = HEART;
    await app.settle();
    const foot = () => app.root.querySelector<HTMLElement>('.map-foot')!;
    expect(foot().dataset.rest).toBeUndefined();
    await app.press(foot().querySelector('.sheet-close'));
    expect([app.selected.value, foot().querySelector('.sheet-close')]).toEqual([null, null]);
  });

  it('held on its side is the wide window’s screen, and a cell’s card is put away by its button there too', async () => {
    phone.value = false;
    sideways.value = true;
    const app = await playing(after());
    app.selected.value = HEART;
    await app.settle();
    expect([app.names(), app.screen().half, app.root.querySelector('.column') !== null]).toEqual([[], undefined, true]);
    await app.press(app.root.querySelector('.sheet-close'));
    expect(app.selected.value).toBeNull();
    sideways.value = false;
  });

  it('on its side writes a caste’s room under its count, where a name and both would not fit one line', async () => {
    const counts = async () => [...(await playing(raised(after(), { armoury: 20 }))).root.querySelectorAll('[data-building="armoury"] .staff :is(.of, .caste-room)')].map((e) => [e.className, e.textContent!.trim()]);
    phone.value = false;
    const wide = await counts();
    expect(wide).toEqual([['of', expect.stringMatching(/^\/ [\d\u2009\u202f\s]+$/)]]);
    document.body.innerHTML = '';
    sideways.value = true;
    expect(await counts()).toEqual([['caste-room', wide[0]![1]!.replace('/', 'of')]]);
    sideways.value = false;
  });

  it('turns to the clock and the map as a session begins, wherever it is begun from, with a button to pause and one to end it', async () => {
    const app = await playing(after());
    await app.tab('Hive');
    app.selected.value = HEART;
    app.state.value = acted(app.state.value, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 25 * MIN });
    await app.settle();
    expect([app.screen().calm, app.screen().half, app.selected.value]).toEqual(['true', 'map', null]);
    const buttons = () => [...app.root.querySelectorAll('.session-bar button')].map((b) => b.textContent);
    expect(buttons()).toEqual(['Pause', 'End']);
    await app.press(app.root.querySelector('.session-bar .pause'));
    expect([app.state.value.session.paused, buttons()]).toEqual([true, ['Resume', 'End']]);
    // The rest is a tap away.
    await app.tab('Hive');
    expect(app.screen().calm).toBeUndefined();
  });

  it('opens its map near enough for a finger, never further out than fit', () => {
    const frame = { bounds: { x: 0, y: 0, width: 400, height: 200 } };
    const near = closeTo({ x: 200, y: 100 }, frame, 17, 44, 390);
    // A cell of 17 units is 44 px wide where the rectangle in view is 390 px across.
    expect((17 * 390) / viewRect(near, frame).width).toBeCloseTo(44);
    expect(closeTo({ x: 50, y: 50 }, { bounds: { x: 0, y: 0, width: 100, height: 60 } }, 17, 44, 390).zoom).toBe(FIT.zoom);
  });
});
