// @vitest-environment happy-dom
/** The Almanac's calendar (#659) and the strip of the day it opens (#471). */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { leaveAlmanac } from './almanacPlace';
import { hoursOf } from './DayStrip';
import { advanceTo, apply, dayView, initialState, type Action, type GameState } from '../engine/engine';
import { importBuilt } from '../save/built-import';
import { BUILT_V30 } from '../save/store.test-helper';

const MIN = 60_000;
const DAY = 86_400_000;

/** The App drawn on the Almanac over `state`. */
function almanacOf(start: GameState): Element {
  const state = signal(start);
  const root = document.createElement('div');
  document.body.append(root);
  const dispatch = (a: Action) => void (state.value = apply(state.value, a));
  render(<App state={state} dispatch={dispatch} now={() => start.clock ?? 0} view={signal<View>('almanac')} selected={signal(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  return root;
}

afterEach(() => {
  document.body.innerHTML = '';
  leaveAlmanac();
});

/** The game as built's save, imported: three days of sessions, the last its today. */
const imported = (): GameState => acted(importBuilt(JSON.parse(BUILT_V30)), { type: 'seeOpening', at: 0 }, { type: 'seeCarried', at: 0 });

/** The imported save with its history moved `days` earlier and its clock at its last entry: a save one play can't reach in a test. */
const earlier = (days: number): GameState => {
  const s = imported();
  const back = days * DAY;
  const history = s.history.map((e) => (e.kind === 'session' && e.start !== undefined ? { ...e, at: e.at - back, start: e.start - back } : { ...e, at: e.at - back }));
  return { ...s, history, clock: s.history.at(-1)!.at };
};

describe('the calendar (#659)', () => {
  const month = (root: Element) => root.querySelector('#almanac-month')?.textContent;
  const days = (root: Element) => [...root.querySelectorAll<HTMLElement>('button.day')];
  const on = (root: Element) => days(root).find((d) => d.getAttribute('aria-pressed') === 'true')?.dataset.day;
  const press = async (el: Element | null | undefined) => {
    if (!el) throw new Error('no such control');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((done) => setTimeout(done, 0));
  };
  const turn = (root: Element, name: string) => root.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!;

  it('opens on today, its month in six weeks, the days from the first to today to be opened and no others', () => {
    const root = almanacOf(imported());
    expect([month(root), root.querySelectorAll('.day').length]).toEqual(['December 2026', 42]);
    expect(days(root).map((d) => d.dataset.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect([on(root), root.querySelector('[aria-current]')?.textContent]).toEqual(['2026-12-03', '3']);
    expect([turn(root, 'The month before').disabled, turn(root, 'The month after').disabled]).toEqual([true, true]);
  });

  it('fills each day by its focus against the month’s fullest, and by the planet’s alone with its page open', async () => {
    const root = almanacOf(imported());
    const heights = () => days(root).map((d) => d.querySelector<HTMLElement>('i')?.style.height ?? null);
    const all = heights();
    expect(all).toContain('100%');
    await press(root.querySelector('.comb-cell[data-planet="Moon"]'));
    expect(root.querySelector('.weeks')?.getAttribute('data-planet')).toBe('Moon');
    expect(root.querySelector('.weeks')?.getAttribute('aria-label')).toBe('Moon’s focus by day');
    expect(heights()).toContain('100%');
    await press(root.querySelector('.comb-cell[data-planet="Mars"]'));
    expect(heights()).toEqual([null, null, null]);
  });

  it('opens a day under it, and Today comes back', async () => {
    const root = almanacOf(imported());
    expect(root.querySelector('.to-today')).toBeNull();
    await press(days(root)[0]);
    expect([on(root), root.querySelector('#almanac-day')?.textContent]).toEqual(['2026-12-01', 'Tuesday 1 December']);
    await press(root.querySelector('.to-today'));
    expect([on(root), root.querySelector('#almanac-day')?.textContent]).toEqual(['2026-12-03', 'Today']);
  });

  it('turns back to the first day’s month and forward to today’s, the day shown staying as it is', async () => {
    const root = almanacOf(earlier(40));
    expect(month(root)).toBe('December 2026');
    await press(turn(root, 'The month before'));
    expect([month(root), turn(root, 'The month before').disabled, root.querySelector('#almanac-day')?.textContent]).toEqual(['November 2026', false, 'Today']);
    await press(turn(root, 'The month before'));
    expect([month(root), turn(root, 'The month before').disabled]).toEqual(['October 2026', true]);
    expect(days(root)[0]?.dataset.day).toBe('2026-10-22');
    await press(root.querySelector('.to-today'));
    expect(month(root)).toBe('December 2026');
  });

  it('takes one stop of the Tab key, and goes from day to day by the arrows', () => {
    const root = almanacOf(imported());
    expect(days(root).filter((d) => d.tabIndex === 0).map((d) => d.dataset.day)).toEqual(['2026-12-03']);
    days(root)[2]!.focus();
    const key = (name: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      return (document.activeElement as HTMLElement).dataset.day;
    };
    // Past the first day or today it stays.
    expect([key('ArrowLeft'), key('ArrowLeft'), key('ArrowLeft'), key('ArrowUp'), key('ArrowRight')]).toEqual(['2026-12-02', '2026-12-01', '2026-12-01', '2026-12-01', '2026-12-02']);
  });

  it('is on today and all focus again the next time the Almanac is opened', async () => {
    const root = almanacOf(imported());
    await press(days(root)[0]);
    await press(root.querySelector('.comb-cell[data-planet="Moon"]'));
    render(null, root);
    const again = almanacOf(imported());
    expect([on(again), again.querySelector('.planet-page h3')?.textContent]).toEqual(['2026-12-03', 'All focus']);
  });
});

describe('today’s strip (#471)', () => {
  const HOUR = 60 * MIN;
  /** Writing on the Moon from 9:20 to 9:45 on the first day, the breather it banked taken from 9:50, `ms` into the day. */
  const rested = (ms: number): GameState => {
    const at = 9 * HOUR + 20 * MIN;
    const s = acted(advanceTo(initialState(5), at), { type: 'seeOpening', at }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at });
    const ended = acted(advanceTo(s, at + 25 * MIN), { type: 'endFocus', at: at + 25 * MIN }, { type: 'dismiss', at: at + 25 * MIN });
    return advanceTo(acted(advanceTo(ended, at + 30 * MIN), { type: 'takeBreather', at: at + 30 * MIN }), ms);
  };
  const strip = (s: GameState) => {
    const day = dayView(s, (ms) => new Date(ms).toISOString().slice(0, 10), '1970-01-01');
    return { day, hours: hoursOf(day) };
  };

  it('runs from the hour of its first mark to the hour it has come to', () => {
    expect(strip(rested(9 * HOUR + 52 * MIN)).hours).toEqual({ from: 9, to: 10 });
    expect(strip(rested(13 * HOUR + MIN)).hours).toEqual({ from: 9, to: 14 });
    // Nothing yet: the hour now. The day's last hour ends with it.
    expect(strip(advanceTo(initialState(5), 7 * HOUR)).hours).toEqual({ from: 7, to: 8 });
    expect(strip(rested(23 * HOUR + 59 * MIN)).hours).toEqual({ from: 9, to: 24 });
    // A past day ends with its last mark; one with none keeps its 24.
    const past = { ...strip(rested(13 * HOUR)).day, now: null };
    expect(hoursOf(past)).toEqual({ from: 9, to: 10 });
    expect(hoursOf({ ...past, blocks: [] })).toEqual({ from: 0, to: 24 });
  });

  it('draws a breather at its real length, and what runs now apart from what has ended', () => {
    const root = almanacOf(rested(9 * HOUR + 52 * MIN));
    const running = root.querySelector('.day-mark[data-kind="running"]')!;
    // In the ledger too, though the breathers' rows are hidden.
    expect(root.querySelector('tr[data-kind="running"]')?.textContent).toMatch(/^\d\d:50Breather2 min so far$/);
    expect(running.querySelector('.day-edge')).not.toBeNull();
    expect(root.querySelector('.day-mark[data-kind="session"] .day-edge')).toBeNull();
    const width = (r: Element) => parseFloat(r.querySelector('.day-mark:is([data-kind="running"], [data-kind="breather"]) .day-breather')!.getAttribute('width')!);
    // Two minutes of its one hour, then the whole breather in a strip of the same length.
    expect(width(root)).toBeCloseTo((2 / 60) * 100, 5);
    const ended = rested(9 * HOUR + 59 * MIN);
    const ran = ended.history.at(-1)!;
    expect(ran.kind).toBe('breather');
    expect(width(almanacOf(ended))).toBeCloseTo((ran.kind === 'breather' ? ran.seconds / 3600 : 0) * 100, 5);
  });
});

describe('the planets in flat colours (#412)', () => {
  it('draws each session’s block flat in its planet’s hue under its symbol, no pattern', () => {
    const root = almanacOf(imported());
    expect(root.querySelector('.day-strip pattern, .day-strip defs')).toBeNull();
    const marks = [...root.querySelectorAll<SVGElement>('.day-mark[data-planet]')];
    expect(marks.length).toBeGreaterThan(0);
    for (const m of marks) expect([m.querySelector('.day-block')?.getAttribute('fill'), m.querySelector('.day-symbol')?.textContent?.length]).toEqual([null, 1]);
  });
});
