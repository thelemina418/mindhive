// @vitest-environment happy-dom
/** The Almanac against spec 03 and the Settings beside its save controls (#241), drawn through the App. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, apply, initialState, PLANET_SYMBOL, type Action, type GameState, type Planet } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

const MIN = 60_000;

/** A game past its Opening and its first session (no habit, one minute), back in tending: the Almanac is disclosed. */
const played = (): GameState =>
  acted(
    advanceTo(initialState(5), 0),
    { type: 'seeOpening', at: 0 },
    { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 },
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
  const s = acted(advanceTo(played(), MIN), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: MIN }, { type: 'setIntention', planet: 'Moon', minutes: 60, at: MIN });
  return acted(advanceTo(acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 40, at: MIN }), 41 * MIN), { type: 'endFocus', at: 41 * MIN }, { type: 'dismiss', at: 41 * MIN });
};

/** `planet`'s row, folded or not. */
const planetRow = (root: Element, planet: string) => [...root.querySelectorAll('li.almanac-planet')].find((li) => li.querySelector('.planet-label')?.textContent?.startsWith(`${PLANET_SYMBOL[planet as Planet]} ${planet}`))!;
const summary = (root: Element, planet: string) => [...planetRow(root, planet).querySelectorAll('summary .planet-label, summary .value, summary .today')].map((e) => e.textContent);
const habitLines = (root: Element, planet: string) => [...planetRow(root, planet).querySelectorAll('.habits li')].map((li) => [li.querySelector('.habit-name')?.textContent, li.querySelector('.habit-time')?.textContent]);
const field = (root: Element, name: string) => root.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
const type = (el: HTMLInputElement, value: string, event = 'input') => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};

describe('the Almanac by planet (spec 10, part 1)', () => {
  it('lists the seven in Tree order, each its focus time, and today against its intention', () => {
    const { root } = almanacOf(writing());
    expect([...root.querySelectorAll('.planet-label')].map((l) => l.textContent)).toEqual(['♄ Saturn level 0', '♃ Jupiter level 0', '♂ Mars level 0', '☉ Sun level 1', '♀ Venus level 0', '☿ Mercury level 0', '☽ Moon level 1']);
    expect(summary(root, 'Moon')).toEqual(['☽ Moon level 1', '40 min', '40 / 60 min today']);
    expect(summary(root, 'Mars')).toEqual(['♂ Mars level 0', '–']);
  });

  it('reads today’s time alone while no intention is set', () => {
    const { root } = almanacOf(acted(writing(), { type: 'setIntention', planet: 'Moon', minutes: null, at: 41 * MIN }));
    expect(summary(root, 'Moon')[2]).toBe('40 min today');
  });

  it('draws today against the intention as a bar in the planet’s hue, its end marked once the intention is met', () => {
    const a = almanacOf(writing());
    const bar = () => planetRow(a.root, 'Moon').querySelector('.today + .focus-bar');
    expect(bar()?.querySelector<HTMLElement>('.fill')?.dataset.planet).toBe('Moon');
    expect(bar()?.querySelector<HTMLElement>('.fill')?.style.width).toBe('66.7%');
    expect(bar()?.hasAttribute('data-over')).toBe(false);
    type(field(a.root, 'Moon intention, minutes a day'), '30');
    a.redraw();
    expect(bar()?.hasAttribute('data-over')).toBe(true);
    type(field(a.root, 'Moon intention, minutes a day'), '');
    a.redraw();
    expect(a.state.value.intentions).toEqual({});
    expect(bar()).toBeNull();
  });

  it('draws its 30 days as a small bar strip from its first session, today at the left, the 29 days to come empty (#412)', () => {
    const strip = planetRow(almanacOf(writing()).root, 'Moon').querySelector('.strip')!;
    const bars = [...strip.querySelectorAll('i')];
    expect(bars).toHaveLength(30);
    expect(bars.map((b) => b.className)).toEqual(['week', ...Array(29).fill('to-come')]);
    expect(strip.getAttribute('aria-label')).toBe('Moon, its first day, today: 40 min');
  });

  it('breaks its time down by habit, and takes a new one under it', () => {
    const a = almanacOf(writing());
    expect(habitLines(a.root, 'Moon')).toEqual([['Writing', '40 min']]);
    expect(habitLines(a.root, 'Sun')).toEqual([['No habit', '0 min']]);
    type(field(a.root, 'New habit under Moon'), ' writing ');
    a.redraw();
    expect(planetRow(a.root, 'Moon').querySelector('.refusal')?.textContent).toBe('A habit already has that name');
    type(field(a.root, 'New habit under Moon'), 'Dreams');
    a.redraw();
    a.click(button(planetRow(a.root, 'Moon'), 'Create'));
    expect(habitLines(a.root, 'Moon')).toEqual([['Writing', '40 min'], ['Dreams', '0 min']]);
  });

  it('moves a habit to another planet from its menu, at once, its past time staying where it was', () => {
    const a = almanacOf(writing());
    const planetTime = a.state.value.planetTime;
    type(field(a.root, 'Writing planet'), 'Mercury', 'change');
    a.redraw();
    expect(a.state.value.habits[0]!.planet).toBe('Mercury');
    expect(habitLines(a.root, 'Moon')).toEqual([['Writing', '40 min']]);
    expect(habitLines(a.root, 'Mercury')).toEqual([['Writing', '0 min']]);
    // Its menu is under the planet it is on now, and only there.
    expect([planetRow(a.root, 'Moon'), planetRow(a.root, 'Mercury')].map((r) => r.querySelector('.row-menu') !== null)).toEqual([false, true]);
    expect(a.state.value.planetTime).toBe(planetTime);
  });

  it('folds the archived habits away, each with Restore', () => {
    const a = almanacOf(writing());
    a.click(button(a.root, 'Archive'));
    expect([...a.root.querySelectorAll('.archived li span')].map((e) => e.textContent)).toEqual(['Writing · ☽ Moon']);
    a.click(field(a.root, 'Restore Writing'));
    expect(a.state.value.habits[0]!.archived).toBe(false);
    expect(a.root.querySelector('.archived')).toBeNull();
  });
});

/** The history's rows as `day | planet and habit | minutes`. */
const historyRows = (root: Element) => [...root.querySelectorAll('table.history tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent).join(' | '));

describe('the Almanac’s history (spec 03, Almanac)', () => {
  it('lists sessions and breathers, each with its date, planet, habit and minutes', () => {
    const banked = writing();
    const s = acted(advanceTo(acted(banked, { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const { root } = almanacOf(s);
    const rows = historyRows(root);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatch(/ \| MoonWriting \| 40 min$/);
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
    expect(trs.map((tr) => (tr.querySelector('.cup') ? 'cup' : tr.querySelector('.row-mark')?.getAttribute('data-symbol')))).toEqual(['☉', '☽', 'cup']);
    // Each session's bar is its share of the longest's 3rem (the first credited none); a breather has none.
    expect(trs.map((tr) => tr.querySelector<HTMLElement>('.time-bar')?.style.width ?? null)).toEqual(['0rem', '3rem', null]);
  });

  it('draws a session’s bar in its planet’s hue', () => {
    const s = acted(advanceTo(acted(writing(), { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });
    const bars = [...almanacOf(s).root.querySelectorAll('table.history .time-bar')];
    expect(bars.map((b) => b.getAttribute('data-planet'))).toEqual(['Sun', 'Moon']);
  });

  it('sets, changes and clears a past session’s habit in its place, offering the planet’s own', () => {
    const a = almanacOf(acted(writing(), { type: 'createHabit', name: 'Dreams', planet: 'Moon', at: 41 * MIN }));
    const cell = () => a.root.querySelectorAll('table.history tbody tr')[1]!.querySelectorAll('td')[1]!;
    // ☉ has no habit to offer: its session takes none.
    expect(a.root.querySelectorAll('table.history tbody tr')[0]!.querySelector('button')).toBeNull();
    const choose = (value: string) => {
      a.click(cell().querySelector('button'));
      expect([...cell().querySelectorAll('option')].map((o) => o.textContent?.trim())).toEqual(['No habit', 'Writing', 'Dreams']);
      type(cell().querySelector('select') as unknown as HTMLInputElement, value, 'change');
      a.redraw();
    };
    choose('h2');
    expect([cell().textContent, a.state.value.history[1]]).toEqual(['MoonDreams', expect.objectContaining({ planet: 'Moon', habit: 'h2', credited: 2400 })]);
    choose('');
    expect([cell().textContent, a.state.value.history[1]]).toEqual(['MoonAdd habit', expect.objectContaining({ planet: 'Moon', habit: null })]);
    choose('h1');
    expect(cell().textContent).toBe('MoonWriting');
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

  it('shows its planets with the totals the game as built showed for their habits, and the intention', () => {
    const { root } = almanacOf(imported());
    expect(['Moon', 'Sun', 'Saturn'].map((p) => summary(root, p).slice(1))).toEqual([
      ['2h 30m', '75 / 60 min today'],
      ['5h', '150 min today'],
      ['2h 30m', '75 min today'],
    ]);
    expect(habitLines(root, 'Sun')).toEqual([['Writing', '2h 30m'], ['No habit', '2h 30m']]);
    expect(root.querySelector('.stat-grid')?.textContent).toContain('All time10h');
  });

  it('shows its whole history, sessions and breathers alike', () => {
    const rows = historyRows(almanacOf(imported()).root);
    expect(rows).toHaveLength(24);
    expect(rows[0]).toMatch(/ \| MoonReading \| 25 min$/);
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
    const name = a.root.querySelector<HTMLInputElement>('input[aria-label="New habit under Moon"]')!;
    name.value = 'Reading';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    a.redraw();
    a.click(button(planetRow(a.root, 'Moon'), 'Create'));
    const intention = a.root.querySelector<HTMLInputElement>('input[aria-label="Venus intention, minutes a day"]')!;
    intention.value = '30';
    intention.dispatchEvent(new Event('input', { bubbles: true }));
    a.click(button(a.root, 'Archive'));
    expect(a.state.value.habits.map((h) => [h.name, h.archived])).toEqual([
      ['Writing', true],
      ['Reading', false],
    ]);
    expect(a.state.value.intentions).toMatchObject({ Venus: 30 });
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

  it('holds the way numbers are written, scientific by default, and the strip follows the one picked (#613)', () => {
    const rich = played();
    const a = almanacOf({ ...rich, honey: rich.honey.mul(0).add(12.5e6), hive: { ...rich.hive, brood: 2_500_000 } });
    const figures = () => [...a.root.querySelectorAll('.top .ledger .figure')].slice(0, 2).map((f) => f.textContent);
    const [scientific] = figures();
    expect(scientific).toBe('1.25e7');
    const letters = button(a.root, '12.12M');
    expect(letters?.getAttribute('aria-pressed')).toBe('false');
    a.click(letters);
    expect(a.state.value.numbers).toBe('letters');
    expect(figures()).toEqual(['12.50M', '2.50M']);
    expect(a.root.querySelector('.top [data-slot="bees"]')?.hasAttribute('data-long')).toBe(true);
    a.click(button(a.root, '1.21e7'));
    expect(figures()).toEqual(['1.25e7', '2.50e6']);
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
    a.state.value = acted(a.state.value, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: a.state.value.clock! });
    a.pass(26 * MIN);
    expect(a.state.value.session.mode).toBe('tending');
    a.state.value = acted(a.state.value, { type: 'dismiss', at: a.state.value.clock! });
    a.click(button(a.root, 'Overrun'));
    expect(a.state.value.overrun).toBe(true);
    a.state.value = acted(a.state.value, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: a.state.value.clock! });
    a.pass(26 * MIN);
    expect(a.state.value.session.mode).toBe('focus');
  });
});
