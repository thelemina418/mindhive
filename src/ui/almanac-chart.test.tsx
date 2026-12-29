// @vitest-environment happy-dom
/** The Almanac's time charts fill from the left (#412): from the first day, the days not yet come empty at the right, until they span the last 30. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { hoursOf } from './DayView';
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
});

/** The 30-day chart's slots: `day` a day come (a button), `to-come` one not yet come. */
const slots = (root: Element) => [...root.querySelectorAll('.chart-bars > *')].map((el) => (el.tagName === 'BUTTON' ? 'day' : el.classList.contains('to-come') ? 'to-come' : '?'));
const axis = (root: Element) => [...root.querySelectorAll('.chart-axis span')].map((s) => s.textContent);
const caption = (root: Element) => root.querySelector('.chart figcaption')?.textContent;
const label = (root: Element) => root.querySelector('.chart-bars')?.getAttribute('aria-label');

/** The Moon's 30 days, in its row. */
const moonStrip = (root: Element) => [...root.querySelectorAll('.almanac-planet .strip')].find((s) => s.getAttribute('data-planet') === 'Moon');

/** The game as built's save, imported: three days of sessions, the last its today. */
const imported = (): GameState => acted(importBuilt(JSON.parse(BUILT_V30)), { type: 'seeOpening', at: 0 }, { type: 'seeCarried', at: 0 });

/** The imported save with its history moved `days` earlier and its clock at its last entry: a save one play can't reach in a test. */
const earlier = (days: number): GameState => {
  const s = imported();
  const back = days * DAY;
  const history = s.history.map((e) => (e.kind === 'session' && e.start !== undefined ? { ...e, at: e.at - back, start: e.start - back } : { ...e, at: e.at - back }));
  return { ...s, history, clock: s.history.at(-1)!.at };
};

describe('the 30-day chart fills from the left (#412)', () => {
  it('on a new player’s first day is today alone at the left, the 29 days to come empty', () => {
    const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const root = almanacOf(acted(advanceTo(begun, 10 * MIN), { type: 'endFocus', at: 10 * MIN }, { type: 'dismiss', at: 10 * MIN }));
    expect(slots(root)).toEqual(['day', ...Array(29).fill('to-come')]);
    expect(root.querySelector('.chart-bars button i')?.className).toBe('today week');
    expect([caption(root), axis(root)]).toEqual(['First day', ['first day · today']]);
    expect(label(root)).toBe('Focus per day, the first day, today. Most in a day: 10 min. Today: 10 min.');
  });

  it('runs from the first day to today, the rest of the 30 to come, every day come in the 7-day honey', () => {
    const root = almanacOf(imported());
    expect(slots(root)).toEqual(['day', 'day', 'day', ...Array(27).fill('to-come')]);
    expect([...root.querySelectorAll('.chart-bars button i')].map((i) => i.classList.contains('week'))).toEqual([true, true, true]);
    expect([caption(root), axis(root)]).toEqual(['First 3 days', ['first day → today']]);
    expect(label(root)).toMatch(/^Focus per day, the first 3 days, 2026-12-01 to today\./);
    // Each planet's strip runs from its own first session the same way.
    const strip = moonStrip(root)!;
    expect([...strip.querySelectorAll('i')].map((i) => i.className)).toEqual(['week', 'week', 'week', ...Array(27).fill('to-come')]);
    expect(strip.getAttribute('aria-label')).toBe('Moon, 3 days from its first session: 7 days · 2h 30m · 3 days · 2h 30m');
  });

  it('names the first day at the left and today under its column once they stand apart, the older days paler', () => {
    const root = almanacOf(earlier(9));
    expect(slots(root)).toEqual([...Array(12).fill('day'), ...Array(18).fill('to-come')]);
    expect([...root.querySelectorAll('.chart-bars button i')].map((i) => i.classList.contains('week'))).toEqual([...Array(5).fill(false), ...Array(7).fill(true)]);
    expect(axis(root)).toEqual(['first day', 'today']);
    expect(root.querySelector<HTMLElement>('.chart-today')?.style.left).toBe('38.3%');
  });

  it('is the last 30 days ending today once 30 have passed, as it always was', () => {
    const root = almanacOf(earlier(40));
    expect(slots(root)).toEqual(Array(30).fill('day'));
    expect([caption(root), axis(root)]).toEqual(['Last 30 days', ['30 days ago', 'today']]);
    expect(moonStrip(root)?.getAttribute('aria-label')).toBe('Moon, last 30 days: 7 days · 0 min · 30 days · 0 min');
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
    // A past day keeps its 24.
    expect(hoursOf({ ...strip(rested(13 * HOUR)).day, now: null })).toEqual({ from: 0, to: 24 });
  });

  it('draws a breather at its real length, and what runs now apart from what has ended', () => {
    const root = almanacOf(rested(9 * HOUR + 52 * MIN));
    const running = root.querySelector('.day-mark[data-kind="running"]')!;
    expect(running.getAttribute('aria-label')).toMatch(/–now · Breather · 2 min so far$/);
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
  it('draws each session’s block flat in its planet’s hue under its symbol, keyed by symbol and name, no pattern', () => {
    const root = almanacOf(imported());
    expect(root.querySelector('.day-strip pattern, .day-strip defs')).toBeNull();
    const marks = [...root.querySelectorAll<SVGElement>('.day-mark[data-planet]')];
    expect(marks.length).toBeGreaterThan(0);
    for (const m of marks) expect([m.querySelector('.day-block')?.getAttribute('fill'), m.querySelector('.day-symbol')?.textContent?.length]).toEqual([null, 1]);
    expect([...root.querySelectorAll('.day-legend li')].map((li) => [li.querySelector('svg')?.getAttribute('data-planet'), li.textContent])).toEqual([
      ['Saturn', '♄ Saturn'],
      ['Sun', '☉ Sun'],
      ['Moon', '☽ Moon'],
      [null, 'Breather'],
    ]);
  });
});
