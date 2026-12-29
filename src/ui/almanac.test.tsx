// @vitest-environment happy-dom
/** The Almanac against spec 03, drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { options, render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { leaveAlmanac } from './almanacPlace';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

// What a press changes is drawn at once.
options.debounceRendering = (draw) => draw();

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
  leaveAlmanac();
});

/** `played` with Writing ☽ (h1), 40 minutes of it today and an intention of 60. */
const writing = (): GameState => {
  const s = acted(advanceTo(played(), MIN), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: MIN }, { type: 'setIntention', planet: 'Moon', minutes: 60, at: MIN });
  return acted(advanceTo(acted(s, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 40, at: MIN }), 41 * MIN), { type: 'endFocus', at: 41 * MIN }, { type: 'dismiss', at: 41 * MIN });
};

/** `planet`'s cell in the comb. */
const cell = (root: Element, planet: string) => root.querySelector(`.comb-cell[data-planet="${planet}"]`)!;
type Shown = ReturnType<typeof almanacOf>;
/** Opens `planet`'s page, its cell pressed, where it is not open. */
const open = (a: Shown, planet: string) => {
  if (cell(a.root, planet).getAttribute('aria-pressed') !== 'true') a.click(cell(a.root, planet));
  return a.root.querySelector('.planet-page')!;
};
const figures = (root: Element) => [...root.querySelectorAll('.planet-page .stat .value')].map((e) => e.textContent);
const habitLines = (a: Shown, planet: string) => [...open(a, planet).querySelectorAll('.habits li')].map((li) => [li.querySelector('.habit-name')?.textContent, li.querySelector('.habit-time')?.textContent]);
const field = (root: Element, name: string) => root.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
const type = (el: HTMLInputElement, value: string, event = 'input') => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};

describe('the comb of planets (spec 10, part 1; #659)', () => {
  it('has the seven, each its level and the way to the next, ☉’s from all focus', () => {
    const { root } = almanacOf(writing());
    expect([...root.querySelectorAll('.comb-cell')].map((c) => [...c.querySelectorAll('text')].map((t) => t.textContent).join(' '))).toEqual(['♄ 0 Saturn', '♃ 0 Jupiter', '♂ 0 Mars', '☉ 1 Sun', '♀ 0 Venus', '☿ 0 Mercury', '☽ 1 Moon']);
    expect(cell(root, 'Moon').getAttribute('aria-label')).toBe('Moon, level 1, 50 min to 2');
    expect(cell(root, 'Sun').getAttribute('aria-label')).toBe('Sun, level 1, 1h 20m to 2');
  });

  it('fills a cell from its foot with the way to its next level', () => {
    const way = (planet: string) => Number(cell(almanacOf(writing()).root, planet).querySelector('.way')!.getAttribute('height'));
    // 40 minutes: 10 of the 60 between the first level and the second.
    expect(way('Moon') / (68 * Math.sqrt(3))).toBeCloseTo(1 / 6, 3);
    expect(way('Mars')).toBe(0);
  });

  it('says no level before the first is reached', () => {
    const { root } = almanacOf(played());
    expect(root.querySelector('.comb-cell .level')).toBeNull();
    expect(cell(root, 'Sun').getAttribute('aria-label')).toBe('Sun');
  });

  it('opens a planet’s page in place of all focus, and closes it from its cell or its button, the keys back on the cell', () => {
    const a = almanacOf(writing());
    const head = () => a.root.querySelector('.planet-page h3')?.textContent;
    expect(head()).toBe('All focus');
    open(a, 'Moon');
    expect([head(), a.root.querySelector('.planet-page .fact')?.textContent]).toEqual(['☽ Moon', 'level 1 · 50 min to 2']);
    a.click(cell(a.root, 'Moon'));
    expect(head()).toBe('All focus');
    open(a, 'Sun');
    expect(a.root.querySelector('.planet-page .fact')?.textContent).toBe('level 1 · 1h 20m to 2 · from all focus');
    a.click(button(a.root, 'Close'));
    expect(head()).toBe('All focus');
    expect(document.activeElement).toBe(cell(a.root, 'Sun'));
  });
});

describe('all focus, split between the planets (#659)', () => {
  it('has its three figures, its sessions and the longest, and a bar split by planet', () => {
    const { root } = almanacOf(writing());
    expect(figures(root)).toEqual(['40 min', '40 min', '40 min']);
    expect(root.querySelector('.planet-page .fact')?.textContent).toBe('2 sessions · longest 40 min');
    expect(root.querySelector('.split')?.getAttribute('aria-label')).toBe('All focus by planet: Moon 100%');
  });

  it('draws today against each intention set, its end marked once it is met, and nothing with none set', () => {
    const a = almanacOf(writing());
    const line = () => a.root.querySelector('.intentions li');
    expect(line()?.textContent).toBe('☽ Moon40 / 60 min');
    expect(line()?.querySelector<HTMLElement>('.fill')?.style.width).toBe('66.7%');
    expect(line()?.querySelector('.focus-bar')?.hasAttribute('data-over')).toBe(false);
    const set = (minutes: string) => {
      open(a, 'Moon');
      type(field(a.root, 'Moon intention, minutes a day'), minutes);
      a.redraw();
      a.click(cell(a.root, 'Moon'));
    };
    set('30');
    expect(line()?.querySelector('.focus-bar')?.hasAttribute('data-over')).toBe(true);
    set('');
    expect(a.state.value.intentions).toEqual({});
    expect(a.root.querySelector('.intentions')).toBeNull();
  });
});

describe('a planet’s page (spec 10, part 1)', () => {
  it('draws its 30 days as a small bar strip from its first session, today at the left, the 29 days to come empty (#412)', () => {
    const strip = open(almanacOf(writing()), 'Moon').querySelector('.strip')!;
    const bars = [...strip.querySelectorAll('i')];
    expect(bars).toHaveLength(30);
    expect(bars.map((b) => b.className)).toEqual(['week', ...Array(29).fill('to-come')]);
    expect(strip.getAttribute('aria-label')).toBe('Moon, its first day, today: 40 min');
  });

  it('breaks its time down by habit, and takes a new one under it', () => {
    const a = almanacOf(writing());
    expect(habitLines(a, 'Sun')).toEqual([['No habit', '0 min']]);
    expect(habitLines(a, 'Moon')).toEqual([['Writing', '40 min']]);
    type(field(a.root, 'New habit under Moon'), ' writing ');
    a.redraw();
    expect(a.root.querySelector('.refusal')?.textContent).toBe('A habit already has that name');
    type(field(a.root, 'New habit under Moon'), 'Dreams');
    a.redraw();
    a.click(button(a.root, 'Create'));
    expect(habitLines(a, 'Moon')).toEqual([['Writing', '40 min'], ['Dreams', '0 min']]);
  });

  it('moves a habit to another planet from its menu, at once, its past time staying where it was', () => {
    const a = almanacOf(writing());
    const planetTime = a.state.value.planetTime;
    open(a, 'Moon');
    type(field(a.root, 'Writing planet'), 'Mercury', 'change');
    a.redraw();
    expect(a.state.value.habits[0]!.planet).toBe('Mercury');
    // Its menu is under the planet it is on now, and only there.
    expect([habitLines(a, 'Moon'), a.root.querySelector('.row-menu')]).toEqual([[['Writing', '40 min']], null]);
    expect(habitLines(a, 'Mercury')).toEqual([['Writing', '0 min']]);
    expect(a.root.querySelector('.row-menu')).not.toBeNull();
    expect(a.state.value.planetTime).toBe(planetTime);
  });

  it('folds its archived habits away, each with Restore, and no other planet’s', () => {
    const a = almanacOf(writing());
    open(a, 'Moon');
    a.click(button(a.root, 'Archive'));
    expect([...a.root.querySelectorAll('.archived li span')].map((e) => e.textContent)).toEqual(['Writing']);
    expect(open(a, 'Mercury').querySelector('.archived')).toBeNull();
    open(a, 'Moon');
    a.click(field(a.root, 'Restore Writing'));
    expect(a.state.value.habits[0]!.archived).toBe(false);
    expect(a.root.querySelector('.archived')).toBeNull();
  });
});

/** The day's rows as `began | planet and habit | minutes`. */
const historyRows = (root: Element) => [...root.querySelectorAll('table.history tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent).join(' | '));

describe('the Almanac’s day (spec 03, Almanac; #659)', () => {
  /** `writing`, then its breather taken: three entries on one day. */
  const rested = () => acted(advanceTo(acted(writing(), { type: 'takeBreather', at: 41 * MIN }), 49 * MIN), { type: 'dismiss', at: 49 * MIN });

  it('lists the day’s sessions, each when it began, its planet, habit and minutes', () => {
    const { root } = almanacOf(rested());
    expect(root.querySelector('#almanac-day')?.textContent).toBe('Today');
    expect(root.querySelector('.log .fact')?.textContent).toBe('40 min · 2 sessions');
    const rows = historyRows(root);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatch(/^\d\d:01 \| MoonWriting \| 40 min$/);
  });

  it('marks a session by its planet with a bar of its time in the planet’s hue, and a breather by a cup', () => {
    const a = almanacOf(rested());
    a.click(a.root.querySelector('.breathers-toggle'));
    const trs = [...a.root.querySelectorAll('table.history tbody tr')];
    expect(trs.map((tr) => (tr.querySelector('.cup') ? 'cup' : tr.querySelector('.row-mark')?.getAttribute('data-symbol')))).toEqual(['☉', '☽', 'cup']);
    // Each session's bar is its share of the longest's 4rem (the first credited none); a breather has none.
    expect(trs.map((tr) => tr.querySelector<HTMLElement>('.time-bar')).map((b) => (b ? [b.dataset.planet, b.style.width] : null))).toEqual([['Sun', '0rem'], ['Moon', '4rem'], null]);
    a.click(a.root.querySelector('.breathers-toggle'));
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

  it('keeps the breathers out of the list until `Breathers` is pressed, and remembers it in this browser', () => {
    const a = almanacOf(rested());
    const toggle = () => a.root.querySelector('.breathers-toggle')!;
    expect([toggle().getAttribute('aria-pressed'), historyRows(a.root).length]).toEqual(['false', 2]);
    // The strip has them all the same.
    expect(a.root.querySelectorAll('.day-breather')).toHaveLength(1);
    a.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(historyRows(a.root)[2]).toMatch(/ \| Breather \| 8 min$/);
    expect(localStorage.getItem('mindhive:history-breathers')).toBe('shown');
    a.click(toggle());
    expect(historyRows(a.root)).toHaveLength(2);
    expect(localStorage.getItem('mindhive:history-breathers')).toBe('hidden');
  });

  it('offers no `Breathers` where the history has none', () => {
    expect(almanacOf(writing()).root.querySelector('.breathers-toggle')).toBeNull();
  });
});

describe('an imported save of the game as built (ADR 0017)', () => {
  /** The fixture as the store imports it, its Opening seen. */
  const imported = (): GameState => acted(importBuilt(JSON.parse(BUILT_V30)), { type: 'seeOpening', at: 0 }, { type: 'seeCarried', at: 0 });

  it('shows its planets with the totals the game as built showed for their habits, and the intention', () => {
    const a = almanacOf(imported());
    expect(figures(a.root)[0]).toBe('10h');
    expect(a.root.querySelector('.intentions')?.textContent).toContain('75 / 60 min');
    const of = (planet: string) => (open(a, planet), [figures(a.root)[0], figures(a.root)[2]]);
    expect(['Moon', 'Sun', 'Saturn'].map(of)).toEqual([['2h 30m', '1h 15m'], ['5h', '2h 30m'], ['2h 30m', '1h 15m']]);
    expect(habitLines(a, 'Sun')).toEqual([['Writing', '2h 30m'], ['No habit', '2h 30m']]);
  });

  it('shows its whole history a day at a time, sessions and breathers alike', () => {
    const a = almanacOf(imported());
    a.click(a.root.querySelector('.breathers-toggle'));
    const days = [...a.root.querySelectorAll<HTMLElement>('button.day')].map((b) => b.dataset.day!);
    expect(days.at(-1)).toBe(days[0]!.slice(0, 8) + '03');
    const rows = days.flatMap((d) => {
      a.click(a.root.querySelector(`button.day[data-day="${d}"]`));
      return historyRows(a.root);
    });
    expect(rows).toHaveLength(24);
    expect(rows[0]).toMatch(/ \| MoonReading \| 25 min$/);
    expect(rows[1]).toMatch(/ \| Breather \| 7 min$/);
    expect(rows[23]).toMatch(/ \| Breather \| 20 min$/);
    a.click(a.root.querySelector('.breathers-toggle'));
  });
});

describe('nothing in the Almanac changes the hive', () => {
  it('leaves the map, the hive’s life, honey and the clock as they were through every control', () => {
    const a = almanacOf(writing());
    const hive = () => ({ map: a.state.value.map, life: a.state.value.hive, honey: a.state.value.honey, clock: a.state.value.clock, session: a.state.value.session });
    const before = hive();
    open(a, 'Moon');
    const name = a.root.querySelector<HTMLInputElement>('input[aria-label="New habit under Moon"]')!;
    name.value = 'Reading';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    a.redraw();
    a.click(button(a.root, 'Create'));
    a.click(button(a.root, 'Archive'));
    open(a, 'Venus');
    const intention = a.root.querySelector<HTMLInputElement>('input[aria-label="Venus intention, minutes a day"]')!;
    intention.value = '30';
    intention.dispatchEvent(new Event('input', { bubbles: true }));
    expect(a.state.value.habits.map((h) => [h.name, h.archived])).toEqual([
      ['Writing', true],
      ['Reading', false],
    ]);
    expect(a.state.value.intentions).toMatchObject({ Venus: 30 });
    expect(hive()).toEqual(before);
  });
});
