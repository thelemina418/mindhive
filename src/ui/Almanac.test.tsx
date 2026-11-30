import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type View } from './App';
import { findAll } from './vnode.test-helper';
import { D } from '../engine/num';
import { apply, hiveRates, initialState, type Action, type GameState } from '../engine/engine';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The host's local day, here plain UTC days keyed `d<n>`. */
const localDay = (ms: number) => `d${Math.floor(ms / DAY)}`;

/** Writing ☉ and Reading ☽, a few sessions and a breather, the clock on day 5. */
const played = (): GameState => {
  const s = [
    { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 },
    { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 },
  ].reduce<GameState>((st, a) => apply(st, a as Action), initialState());
  return {
    ...s,
    honey: D(500),
    planetTime: { Sun: 7_200 },
    clock: 5 * DAY + 12 * HOUR,
    history: [
      { kind: 'session', at: 3 * DAY, habit: 'h1', credited: 50 * 60, honey: D(300) },
      { kind: 'breather', at: 4 * DAY, seconds: 300, honey: D(40), released: D(2) },
      { kind: 'session', at: 5 * DAY + HOUR, habit: 'h1', credited: 40 * 60, honey: D(160) },
    ],
  };
};

/** The App on the Almanac view over `state`, collecting what it dispatches. Saves are left out: the walk cannot enter them. */
const ui = (state: GameState) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 99, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view: signal<View>('almanac'), localDay };
  const html = () => render(<App {...props} />);
  const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
  const input = (label: string, value: string, handler = 'onChange') => {
    const hit = find((n) => n.props['aria-label'] === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props[handler] as (e: unknown) => void)({ currentTarget: { value } });
  };
  return { sent, html, find, input };
};

describe('the Almanac', () => {
  it('lists a swarm in the history with the jelly it paid', () => {
    const s = played();
    const html = ui({ ...s, history: [...s.history, { kind: 'swarm', at: 5 * DAY + 2 * HOUR, jelly: D(17), swarms: 1 }] }).html();
    expect(html).toMatch(/<td>Swarm<\/td><td>—<\/td><td>\+17 jelly<\/td>/);
  });

  it('shows each habit with its total credited time and its planet', () => {
    const html = ui(played()).html();
    expect(html).toMatch(/aria-label="Writing name" value="Writing"\/> · ☉ · 90 min in all/);
    expect(html).toMatch(/aria-label="Reading name" value="Reading"\/> · ☽ · 0 min in all/);
  });

  it('shows today’s time, against the intention once one is set', () => {
    expect(ui(played()).html()).toContain('Writing · 40 min today');
    expect(ui({ ...played(), intentions: { h1: 60 } }).html()).toContain('Writing · 40 / 60 min today');
  });

  it('draws a 7-day and a 30-day strip per habit, a bar per day', () => {
    const strips = ui(played()).find((n) => n.props.class === 'strip');
    expect(strips.map((s) => s.props['aria-label'])).toEqual(['Writing, last 7 days', 'Writing, last 30 days', 'Reading, last 7 days', 'Reading, last 30 days']);
    expect(strips.map((s) => ([] as unknown[]).concat(s.props.children).length)).toEqual([7, 30, 7, 30]);
  });

  it('sets an intention as it is typed, only a whole number from 1 to 1440, and clears it when emptied', () => {
    const u = ui(played());
    for (const text of ['0', '1441', '2.5', '-3', '1e2']) u.input('Writing intention, minutes a day', text, 'onInput');
    u.input('Writing intention, minutes a day', '60', 'onInput');
    u.input('Writing intention, minutes a day', '', 'onInput');
    expect(u.sent).toEqual([
      { type: 'setIntention', habit: 'h1', minutes: 60, at: 99 },
      { type: 'setIntention', habit: 'h1', minutes: null, at: 99 },
    ]);
  });

  it('re-attunes a habit, moving its planet but not the planet time it earned', () => {
    const u = ui(played());
    u.input('Writing planet', 'Moon');
    expect(u.sent).toEqual([{ type: 'reattune', habit: 'h1', planet: 'Moon', at: 99 }]);
    const after = apply(played(), u.sent[0]!);
    expect(after.habits[0]!.planet).toBe('Moon');
    expect(after.planetTime).toEqual(played().planetTime);
  });

  it('renames a habit inline when its name field is left, keeping its time and intention', () => {
    const u = ui({ ...played(), intentions: { h1: 60 } });
    u.input('Writing name', 'Writing', 'onBlur');
    u.input('Writing name', '  Journal ', 'onBlur');
    expect(u.sent).toEqual([{ type: 'renameHabit', habit: 'h1', name: 'Journal', at: 99 }]);
    const html = ui(apply({ ...played(), intentions: { h1: 60 } }, u.sent[0]!)).html();
    expect(html).toMatch(/aria-label="Journal name" value="Journal"\/> · ☉ · 90 min in all/);
    expect(html).toContain('Journal · 40 / 60 min today');
    expect(html).toMatch(/<td>d3<\/td><td>Journal<\/td>/);
  });

  it('saves a rename on Enter by leaving the field', () => {
    let left = false;
    const field = ui(played()).find((n) => n.props['aria-label'] === 'Writing name')[0]!;
    (field.props.onKeyDown as (e: unknown) => void)({ key: 'Enter', currentTarget: { blur: () => (left = true) } });
    expect(left).toBe(true);
  });

  it('heads the history’s columns: day, habit, time, yield', () => {
    const heads = ui(played())
      .find((n) => n.type === 'th')
      .map((n) => n.props.children);
    expect(heads).toEqual(['Day', 'Habit', 'Time', 'Yield']);
  });

  it('changes no honey, Tide, hive or rates through any of its actions', () => {
    const u = ui(played());
    u.input('Writing intention, minutes a day', '30', 'onInput');
    u.input('Writing name', 'Journal', 'onBlur');
    u.input('Reading planet', 'Sun');
    const before = played();
    const after = u.sent.reduce(apply, before);
    expect(after.honey).toEqual(before.honey);
    expect(after.tide).toEqual(before.tide);
    expect(after.hive).toBe(before.hive);
    expect(hiveRates(after)).toEqual(hiveRates(before));
  });

  it('lists the sessions and breathers in order: day, habit, credited minutes, honey', () => {
    const rows = ui(played())
      .find((n) => n.type === 'tr')
      .map((r) => findAll(r.props.children, (n) => n.type === 'td').map((c) => c.props.children))
      // The head row names the columns and holds no cells.
      .filter((cells) => cells.length > 0);
    expect(rows).toEqual([
      ['d3', 'Writing', '50 min', '+300 honey'],
      ['d4', 'Breather', '—', '+40 honey'],
      ['d5', 'Writing', '40 min', '+160 honey'],
    ]);
  });
});
