import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type View } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { D } from '../engine/num';
import { apply, hiveRates, initialState, type Action, type GameState } from '../engine/engine';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The host's local day, here plain UTC days keyed `d<n>`. */
const localDay = (ms: number) => `d${Math.floor(ms / DAY)}`;

/** Writing ☿ and Reading ☽ (☿ and ♀ unsealed), a few sessions and a breather, the clock on day 5. */
const played = (): GameState => {
  const s = [
    { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 },
    { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 },
  ].reduce<GameState>((st, a) => apply(st, a as Action), { ...initialState(), unsealed: ['Mercury', 'Venus'] });
  return {
    ...s,
    honey: D(500),
    planetTime: { Sun: 7_200 },
    clock: 5 * DAY + 12 * HOUR,
    history: [
      { kind: 'session', at: 3 * DAY, habit: 'h1', hour: null, credited: 50 * 60, honey: D(300) },
      { kind: 'breather', at: 4 * DAY, seconds: 300, honey: D(40), released: D(2) },
      { kind: 'session', at: 5 * DAY + HOUR, habit: 'h1', hour: null, credited: 40 * 60, honey: D(160) },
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

/** The row of the habit named `name` in the Almanac's list. */
const rowOf = (u: ReturnType<typeof ui>, name: string) => {
  const row = u.find((n) => n.type === 'li' && n.props.class === 'habit' && findAll(n.props.children, (c) => c.props['aria-label'] === `${name} name`).length > 0);
  expect(row, name).toHaveLength(1);
  return row[0]!;
};

describe('the Almanac', () => {
  it('lists a swarm in the history with the jelly it paid', () => {
    const s = played();
    const html = ui({ ...s, history: [...s.history, { kind: 'swarm', at: 5 * DAY + 2 * HOUR, jelly: D(17), swarms: 1 }] }).html();
    expect(html).toMatch(/<td>Swarm<\/td><td>—<\/td><td>\+17 jelly<\/td>/);
  });

  it('shows each habit on one line: its name, planet, total time and today’s time', () => {
    const html = ui(played()).html();
    expect(html).toMatch(/aria-label="Writing name" value="Writing"\/> · ☿ · 1h 30m in all · 40 min today/);
    expect(html).toMatch(/aria-label="Reading name" value="Reading"\/> · ☽ · 0 min in all · 0 min today/);
  });

  it('shows today’s time against the intention once one is set', () => {
    expect(ui({ ...played(), intentions: { h1: 60 } }).html()).toMatch(/· ☿ · 1h 30m in all · 40 \/ 60 min today/);
  });

  it('follows the line with the 7- and 30-day totals as numbers, and draws no strips', () => {
    const s = played();
    const u = ui({ ...s, history: [{ kind: 'session', at: -10 * DAY, habit: 'h1', hour: null, credited: 3 * 3600, honey: D(1) }, ...s.history] });
    expect(textContent(rowOf(u, 'Writing'))).toContain('7 days · 1h 30m · 30 days · 4h 30m');
    expect(u.find((n) => n.props.class === 'strip')).toEqual([]);
  });

  it('writes the habit’s name once, in its name field alone', () => {
    const u = ui({ ...played(), intentions: { h1: 60 } });
    for (const name of ['Writing', 'Reading']) expect(textContent(rowOf(u, name))).not.toContain(name);
  });

  it('archives a habit from its row menu', () => {
    const u = ui(played());
    const archive = findAll(rowOf(u, 'Writing'), (n) => n.type === 'button' && n.props.children === 'Archive');
    expect(archive).toHaveLength(1);
    (archive[0]!.props.onClick as () => void)();
    expect(u.sent).toEqual([{ type: 'archiveHabit', habit: 'h1', at: 99 }]);
  });

  it('moves an archived habit from the rows to a folded Archived list, restorable', () => {
    const u = ui(apply(played(), { type: 'archiveHabit', habit: 'h1', at: 0 }));
    expect(u.find((n) => n.type === 'li' && n.props.class === 'habit').map((n) => n.key)).toEqual(['h2']);
    const list = u.find((n) => n.type === 'details' && n.props.class === 'archived');
    expect(list).toHaveLength(1);
    expect(list[0]!.props.open).toBeFalsy();
    expect(textContent(list[0])).toContain('Archived');
    expect(textContent(list[0])).toContain('Writing · ☿ · 1h 30m in all');
    const restore = findAll(list[0], (n) => n.type === 'button' && n.props['aria-label'] === 'Restore Writing');
    (restore[0]!.props.onClick as () => void)();
    expect(u.sent).toEqual([{ type: 'restoreHabit', habit: 'h1', at: 99 }]);
  });

  it('shows no Archived list while no habit is archived', () => {
    expect(ui(played()).find((n) => n.props.class === 'archived')).toEqual([]);
  });

  it('heads the habits with the focus time as a whole: all time, 7 days, today, sessions, longest, per planet', () => {
    const stats = ui({ ...played(), planetTime: { Sun: 5400, Moon: 600 } }).find((n) => n.type === 'section' && n.props.class === 'stats');
    expect(stats).toHaveLength(1);
    const rows = findAll(stats[0], (n) => n.type === 'div' && n.props.class === 'stat').map((n) => textContent(n));
    expect(rows).toEqual(['All time1h 30m', '7 days1h 30m', 'Today40 min', 'Sessions2', 'Longest50 min', '☉ Sun1h 30m', '☽ Moon10 min']);
  });

  it('draws the last 30 days as one chart: a bar per day, its maximum labelled in minutes, today marked', () => {
    const u = ui(played());
    const chart = u.find((n) => n.type === 'figure' && n.props.class === 'chart')[0]!;
    const bars = findAll(chart, (n) => n.type === 'i');
    expect(bars).toHaveLength(30);
    expect(bars.map((b) => b.props.class)).toEqual([...Array<string>(27).fill('empty'), undefined, 'empty', 'today']);
    expect(bars.at(-1)!.props.style).toEqual({ height: '80%' });
    expect(textContent(chart)).toContain('50 min');
    expect(textContent(chart)).toContain('today');
    // No element hue: every bar is drawn in the one gold.
    expect(JSON.stringify(bars.map((b) => b.props.style ?? null))).not.toMatch(/var\(--(fire|water|air|earth|spirit)\)/);
  });

  it('names the chart for a screen reader, with its largest day and today', () => {
    const plot = ui(played()).find((n) => n.props.role === 'group' && n.props.class === 'chart-bars')[0]!;
    expect(plot.props['aria-label']).toBe('Focus per day, last 30 days. Most in a day: 50 min. Today: 40 min.');
  });

  it('keeps its heading for a screen reader but hides it from sight', () => {
    const h2 = ui(played()).find((n) => n.type === 'h2');
    expect(h2.map((n) => [n.props.children, n.props.class])).toEqual([['Almanac', 'visually-hidden']]);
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

  it('re-attunes a habit in the bivouac, moving its planet but not the planet time it earned', () => {
    const bivouac = { ...played(), bivouac: true };
    const u = ui(bivouac);
    u.input('Writing planet', 'Venus');
    expect(u.sent).toEqual([{ type: 'reattune', habit: 'h1', planet: 'Venus', at: 99 }]);
    const after = apply(bivouac, u.sent[0]!);
    expect(after.habits[0]!.planet).toBe('Venus');
    expect(after.planetTime).toEqual(played().planetTime);
  });

  it('renames a habit inline when its name field is left, keeping its time and intention', () => {
    const u = ui({ ...played(), intentions: { h1: 60 } });
    u.input('Writing name', 'Writing', 'onBlur');
    u.input('Writing name', '  Journal ', 'onBlur');
    expect(u.sent).toEqual([{ type: 'renameHabit', habit: 'h1', name: 'Journal', at: 99 }]);
    const html = ui(apply({ ...played(), intentions: { h1: 60 } }, u.sent[0]!)).html();
    expect(html).toMatch(/aria-label="Journal name" value="Journal"\/> · ☿ · 1h 30m in all · 40 \/ 60 min today/);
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
