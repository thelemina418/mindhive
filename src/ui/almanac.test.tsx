// @vitest-environment happy-dom
/** The Almanac against spec 03 and the Settings beside its save controls (#241), drawn through the App. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

const MIN = 60_000;

/** A game past its Opening and its first session (no habit, one minute), back in tending: the Almanac is disclosed. */
const played = (): GameState =>
  acted(
    advanceTo(initialState(5), 0),
    { type: 'seeOpening', at: 0 },
    { type: 'beginFocus', habit: null, minutes: null, at: 0 },
    { type: 'endFocus', at: MIN },
    { type: 'dismiss', at: MIN },
  );

/** The App on the Almanac view over a live state, every action applied to it at the time `now` gives. */
function almanacOf(start: GameState) {
  const state: Signal<GameState> = signal(start);
  let t = start.clock ?? 0;
  const now = () => t;
  const dispatch = (a: Action) => void (state.value = apply(state.value, a));
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(
      <App state={state} dispatch={dispatch} now={now} view={signal<View>('almanac')} selected={signal(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  redraw();
  return {
    root,
    state,
    redraw,
    /** Brings the state up to `ms` later, as the host would. */
    pass(ms: number) {
      t += ms;
      state.value = advanceTo(state.value, t);
      redraw();
    },
    click(el: Element | null | undefined) {
      if (!el) throw new Error('no such control');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      redraw();
    },
  };
}

const button = (root: Element, text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text));

afterEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.sheet;
});

/** `played` with Writing ☽ (h1), 40 minutes of it today and an intention of 60. */
const writing = (): GameState => {
  const s = acted(advanceTo(played(), MIN), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: MIN }, { type: 'setIntention', habit: 'h1', minutes: 60, at: MIN });
  return acted(advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 40, at: MIN }), 41 * MIN), { type: 'endFocus', at: 41 * MIN }, { type: 'dismiss', at: 41 * MIN });
};

const habitRow = (root: Element, name: string) => [...root.querySelectorAll('li.habit')].find((li) => li.querySelector('.habit-head')?.textContent?.startsWith(`${name} ·`));

describe('the Almanac per habit (spec 03, Almanac)', () => {
  it('reads the intention as `Writing · 40 / 60 min today`', () => {
    const { root } = almanacOf(writing());
    expect(habitRow(root, 'Writing')?.querySelector('.habit-head')?.textContent).toBe('Writing · 40 / 60 min today');
  });

  it('reads today’s time alone while no intention is set', () => {
    const { root } = almanacOf(acted(writing(), { type: 'setIntention', habit: 'h1', minutes: null, at: 41 * MIN }));
    expect(habitRow(root, 'Writing')?.querySelector('.habit-head')?.textContent).toBe('Writing · 40 min today');
  });

  it('shows its planet and total credited time, the planet’s symbol as the row’s mark', () => {
    const row = habitRow(almanacOf(writing()).root, 'Writing')!;
    expect(row.querySelector('.span')?.textContent).toBe('Moon · 40 min in all');
    expect(row.querySelector('.habit-mark')?.textContent).toBe('☽');
  });

  it('draws today against the intention as a bar in the planet’s hue, its end marked once the intention is met', () => {
    const a = almanacOf(writing());
    const bar = () => habitRow(a.root, 'Writing')!.querySelector('.focus-bar');
    expect(bar()?.querySelector<HTMLElement>('.fill')?.dataset.planet).toBe('Moon');
    expect(bar()?.querySelector<HTMLElement>('.fill')?.style.width).toBe('66.7%');
    expect(bar()?.hasAttribute('data-over')).toBe(false);
    a.state.value = acted(a.state.value, { type: 'setIntention', habit: 'h1', minutes: 30, at: 41 * MIN });
    a.redraw();
    expect(bar()?.hasAttribute('data-over')).toBe(true);
    a.state.value = acted(a.state.value, { type: 'setIntention', habit: 'h1', minutes: null, at: 41 * MIN });
    a.redraw();
    expect(bar()).toBeNull();
  });

  it('draws its 30 days as a small bar strip from its first session, today at the left, the 29 days to come empty (#412)', () => {
    const { root } = almanacOf(writing());
    const strip = habitRow(root, 'Writing')!.querySelector('.strip')!;
    const bars = [...strip.querySelectorAll('i')];
    expect(bars).toHaveLength(30);
    expect(bars.map((b) => b.className)).toEqual(['week', ...Array(29).fill('to-come')]);
    expect(strip.getAttribute('aria-label')).toBe('Writing, its first day, today: 40 min');
  });

  it('offers a new habit no planet freed by archiving, and none holding a habit', () => {
    const a = almanacOf(acted(writing(), { type: 'archiveHabit', habit: 'h1', at: 41 * MIN }));
    const planets = [...a.root.querySelectorAll('select[aria-label="New habit planet"] option')].map((o) => o.getAttribute('value'));
    expect(planets).not.toContain('Moon');
    expect(planets).toContain('Sun');
  });
});

/** The history's rows as `day | habit | minutes`. */
const historyRows = (root: Element) => [...root.querySelectorAll('table.history tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent).join(' | '));

describe('the Almanac’s history (spec 03, Almanac)', () => {
  it('lists sessions and breathers, each with its date, habit and minutes', () => {
    const banked = writing();
    const s = acted(advanceTo(acted(banked, { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const { root } = almanacOf(s);
    const rows = historyRows(root);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatch(/ \| Writing \| 40 min$/);
    expect(rows[2]).toMatch(/ \| Breather \| 8 min$/);
  });

  it('writes a day once over its rows, marks a session by its planet with a bar of its time, and a breather by a cup', () => {
    const s = acted(advanceTo(acted(writing(), { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const trs = [...almanacOf(s).root.querySelectorAll('table.history tbody tr')];
    expect(trs.map((tr) => [tr.classList.contains('day-start'), tr.querySelector('td')!.classList.contains('again')])).toEqual([
      [true, false],
      [false, true],
      [false, true],
    ]);
    // No habit's words write its ☉ already: its mark's place is kept, empty.
    expect(trs.map((tr) => (tr.querySelector('.cup') ? 'cup' : tr.querySelector('.row-mark')?.getAttribute('data-symbol')))).toEqual([null, '☽', 'cup']);
    // Each session's bar is its share of the longest's 3rem (the first credited none); a breather has none.
    expect(trs.map((tr) => tr.querySelector<HTMLElement>('.time-bar')?.style.width ?? null)).toEqual(['0rem', '3rem', null]);
  });

  it('draws a session’s bar in its planet’s hue, the Sun’s for no habit', () => {
    const s = acted(advanceTo(acted(writing(), { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const bars = [...almanacOf(s).root.querySelectorAll('table.history .time-bar')];
    expect(bars.map((b) => b.getAttribute('data-planet'))).toEqual(['Sun', 'Moon']);
  });

  it('hides and shows the breathers’ rows with `Breathers`, and remembers it in this browser', () => {
    const s = acted(advanceTo(acted(writing(), { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const a = almanacOf(s);
    const toggle = () => a.root.querySelector('.breathers-toggle')!;
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(historyRows(a.root)).toHaveLength(3);
    a.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(historyRows(a.root).some((r) => r.includes('Breather'))).toBe(false);
    expect(historyRows(a.root)).toHaveLength(2);
    expect(localStorage.getItem('mindhive:history-breathers')).toBe('hidden');
    a.click(toggle());
    expect(historyRows(a.root)).toHaveLength(3);
    expect(localStorage.getItem('mindhive:history-breathers')).toBe('shown');
  });

  it('offers no `Breathers` where the history has none', () => {
    expect(almanacOf(writing()).root.querySelector('.breathers-toggle')).toBeNull();
  });
});

describe('an imported save of the game as built (ADR 0017)', () => {
  /** The fixture as the store imports it, its Opening seen. */
  const imported = (): GameState => acted(importBuilt(JSON.parse(BUILT_V30)), { type: 'seeOpening', at: 0 }, { type: 'seeCarried', at: 0 });

  it('shows its habits with the totals the game as built showed, and its intention', () => {
    const { root } = almanacOf(imported());
    const heads = [...root.querySelectorAll('li.habit')].map((li) => [li.querySelector('.habit-head')?.textContent, li.querySelector('.span')?.textContent]);
    expect(heads).toEqual([
      ['Reading · 75 / 60 min today', 'Moon · 2h 30m in all'],
      ['Writing · 75 min today', 'Sun · 2h 30m in all'],
      ['Study · 75 min today', 'Saturn · 2h 30m in all'],
    ]);
    expect(root.querySelector('.stat-grid')?.textContent).toContain('All time10h');
  });

  it('shows its whole history, sessions and breathers alike', () => {
    const rows = historyRows(almanacOf(imported()).root);
    expect(rows).toHaveLength(24);
    expect(rows[0]).toMatch(/ \| Reading \| 25 min$/);
    expect(rows[1]).toMatch(/ \| Breather \| 7 min$/);
    expect(rows[23]).toMatch(/ \| Breather \| 20 min$/);
  });
});

describe('nothing in the Almanac or Settings changes the hive', () => {
  it('leaves the map, the hive’s life, honey and the clock as they were through every control', () => {
    const a = almanacOf(writing());
    const hive = () => ({ map: a.state.value.map, life: a.state.value.hive, honey: a.state.value.honey, clock: a.state.value.clock, session: a.state.value.session });
    const before = hive();
    a.click(button(a.root, 'Overrun'));
    a.click(button(a.root, 'Chime'));
    a.click(button(a.root.querySelector('.settings [role="group"]')!, 'dark'));
    const name = a.root.querySelector<HTMLInputElement>('input[aria-label="New habit name"]')!;
    name.value = 'Reading';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    a.redraw();
    a.click(button(a.root, 'Create'));
    const intention = a.root.querySelector<HTMLInputElement>('input[aria-label="Reading intention, minutes a day"]')!;
    intention.value = '30';
    intention.dispatchEvent(new Event('input', { bubbles: true }));
    a.click(button(a.root, 'Archive'));
    expect(a.state.value.habits.map((h) => [h.name, h.archived])).toEqual([
      ['Writing', true],
      ['Reading', false],
    ]);
    expect(a.state.value.intentions).toMatchObject({ h2: 30 });
    expect(hive()).toEqual(before);
  });
});

describe('Settings (spec 03, Settings and saves)', () => {
  it('sits beside the save controls, holding Overrun (on by default) and the chime', () => {
    const { root } = almanacOf(played());
    const settings = root.querySelector('.almanac section[aria-label="Settings"]')!;
    expect(settings).not.toBeNull();
    expect(settings.previousElementSibling?.matches('details.save')).toBe(true);
    expect(button(settings, 'Overrun')?.textContent).toBe('Overrun · on');
    expect(button(settings, 'Chime')?.textContent).toBe('Chime · on');
  });

  it('turns the chime off and on', () => {
    const a = almanacOf(played());
    a.click(button(a.root, 'Chime'));
    expect(a.state.value.mute).toBe(true);
    expect(button(a.root, 'Chime')?.textContent).toBe('Chime · off');
    a.click(button(a.root, 'Chime'));
    expect(a.state.value.mute).toBe(false);
  });

  it('turns the hive screen’s single keys off and on (#524)', () => {
    const a = almanacOf(played());
    expect(button(a.root, 'Single keys')?.textContent).toBe('Single keys · on');
    a.click(button(a.root, 'Single keys'));
    expect(a.state.value.keys).toBe(false);
    a.click(button(a.root, 'Single keys'));
    expect(a.state.value.keys).toBe(true);
  });

  it('holds the sheet beside them: the system’s by default, light or dark as picked, the one chosen pressed', () => {
    const a = almanacOf(played());
    const sheet = () => a.root.querySelector('.settings [role="group"]')!;
    expect(a.root.querySelector(`#${sheet().getAttribute('aria-labelledby')}`)?.textContent?.trim()).toBe('Sheet');
    const pressed = () => [...sheet().querySelectorAll('button')].map((b) => [b.textContent?.trim(), b.getAttribute('aria-pressed')]);
    expect(pressed()).toEqual([['system', 'true'], ['light', 'false'], ['dark', 'false']]);
    a.click(button(sheet(), 'dark'));
    expect(a.state.value.sheet).toBe('dark');
    expect(pressed()).toEqual([['system', 'false'], ['light', 'false'], ['dark', 'true']]);
    a.click(button(sheet(), 'light'));
    expect(a.state.value.sheet).toBe('light');
    a.click(button(sheet(), 'system'));
    expect(a.state.value.sheet).toBe('system');
  });

  it('draws the page on the sheet picked, and leaves the system’s setting to decide when none is', async () => {
    const root = document.documentElement;
    const a = almanacOf(played());
    const sheet = () => a.root.querySelector('.settings [role="group"]')!;
    expect(root.dataset.sheet).toBeUndefined();
    a.click(button(sheet(), 'dark'));
    await vi.waitFor(() => expect(root.dataset.sheet).toBe('dark'));
    a.click(button(sheet(), 'light'));
    await vi.waitFor(() => expect(root.dataset.sheet).toBe('light'));
    a.click(button(sheet(), 'system'));
    await vi.waitFor(() => expect(root.dataset.sheet).toBeUndefined());
  });

  it('draws a loaded game on the sheet its save holds, from the first screen', async () => {
    almanacOf({ ...played(), sheet: 'dark' });
    await vi.waitFor(() => expect(document.documentElement.dataset.sheet).toBe('dark'));
  });

  it('ends a planned session at its length with Overrun off, and runs it on with Overrun on', () => {
    const a = almanacOf(played());
    a.click(button(a.root, 'Overrun'));
    expect(button(a.root, 'Overrun')?.textContent).toBe('Overrun · off');
    a.state.value = acted(a.state.value, { type: 'beginFocus', habit: null, minutes: 25, at: a.state.value.clock! });
    a.pass(26 * MIN);
    expect(a.state.value.session.mode).toBe('tending');
    a.state.value = acted(a.state.value, { type: 'dismiss', at: a.state.value.clock! });
    a.click(button(a.root, 'Overrun'));
    expect(a.state.value.overrun).toBe(true);
    a.state.value = acted(a.state.value, { type: 'beginFocus', habit: null, minutes: 25, at: a.state.value.clock! });
    a.pass(26 * MIN);
    expect(a.state.value.session.mode).toBe('focus');
  });
});
