import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type View } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { D } from '../engine/num';
import { apply, initialState, type Action, type GameState } from '../engine/engine';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** The host's local day, here plain UTC days keyed `d<n>`. */
const localDay = (ms: number) => `d${Math.floor(ms / DAY)}`;

/** Writing ☿ and Reading ☽ (☿ and ♃ unsealed): on day 5 (today) two sessions and a breather, on day 3 one session. */
const played = (): GameState => {
  const s = [
    { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 },
    { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 },
  ].reduce<GameState>((st, a) => apply(st, a as Action), { ...initialState(), unsealed: ['Mercury', 'Jupiter'] });
  return {
    ...s,
    clock: 5 * DAY + 18 * HOUR,
    history: [
      { kind: 'session', at: 3 * DAY + 7 * HOUR, start: 3 * DAY + 6 * HOUR, habit: 'h2', hour: 'Moon', credited: 3600, honey: D(1) },
      { kind: 'session', at: 5 * DAY + 9 * HOUR, start: 5 * DAY + 8 * HOUR + 30 * MIN, habit: 'h1', hour: 'Mercury', credited: 1800, honey: D(1) },
      { kind: 'breather', at: 5 * DAY + 9 * HOUR + 5 * MIN, seconds: 300, honey: D(1), released: D(0) },
      { kind: 'session', at: 5 * DAY + 12 * HOUR, start: 5 * DAY + 11 * HOUR, habit: 'h1', hour: 'Jupiter', credited: 3600, honey: D(1) },
    ],
  };
};

/** The App on the Almanac view over `state`, collecting what it dispatches. */
const ui = (state: GameState) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 99, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view: signal<View>('almanac'), localDay };
  const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
  const dayView = () => {
    const v = find((n) => n.type === 'section' && n.props.class === 'day-view');
    expect(v).toHaveLength(1);
    return v[0]!;
  };
  /** The marks on the strip, by the kind each is. */
  const marks = (kind: string) => findAll(dayView(), (n) => n.props['data-kind'] === kind);
  const click = (label: string) => {
    const hit = find((n) => n.type === 'button' && n.props['aria-label'] === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onClick as () => void)();
  };
  return { sent, find, dayView, marks, click };
};

describe('the day view', () => {
  it('opens on today, each session a block at the time it ran', () => {
    const u = ui(played());
    expect(textContent(u.dayView())).toContain('d5 · today');
    expect(u.marks('session').map((n) => n.props['aria-label'])).toEqual(['08:30–09:00 · Writing ☿ · Hour ☿ · 30 min', '11:00–12:00 · Writing ☿ · Hour ♃ · 60 min']);
  });

  it('writes no Hour for a session that had none, never ☉', () => {
    const s = played();
    const old = { ...s, history: [...s.history, { kind: 'session' as const, at: 5 * DAY + 15 * HOUR, start: 5 * DAY + 14 * HOUR, habit: null, hour: null, credited: 3600, honey: D(1) }] };
    expect(ui(old).marks('session').map((n) => n.props['aria-label']).at(-1)).toBe('14:00–15:00 · No habit · ☉ · 60 min');
  });

  it('keys the Hour glyph with its planet', () => {
    const legend = textContent(ui(played()).find((n) => n.type === 'ul' && n.props.class === 'day-legend')[0]!);
    expect(legend).toContain('Hour ♃, where it differs from the habit’s planet');
  });

  it('opens a day’s strip when that day is clicked in the 30-day chart', () => {
    const u = ui(played());
    u.click('d3, 60 min');
    expect(textContent(u.dayView())).toContain('d3');
    expect(textContent(u.dayView())).not.toContain('today');
    expect(u.marks('session').map((n) => n.props['aria-label'])).toEqual(['06:00–07:00 · Reading ☽ · Hour ☽ · 60 min']);
    expect(u.find((n) => n.type === 'button' && n.props.class !== undefined && String(n.props.class).startsWith('chart-day') && n.props['aria-pressed'] === true).map((n) => n.props['aria-label'])).toEqual(['d3, 60 min']);
    u.click('d5, 90 min');
    expect(textContent(u.dayView())).toContain('d5 · today');
  });

  it('engraves each block in its habit’s planet’s hatching, in gold, under that planet’s glyph', () => {
    const blocks = ui(played()).marks('session');
    expect(blocks.map((b) => findAll(b, (n) => n.type === 'rect')[0]!.props.fill)).toEqual(['url(#day-hatch-Mercury)', 'url(#day-hatch-Mercury)']);
    expect(blocks.map((b) => textContent(findAll(b, (n) => n.props.class === 'day-glyph')))).toEqual(['☿', '☿']);
    // No hue: the patterns are line work in the one gold.
    const patterns = ui(played()).find((n) => n.type === 'pattern');
    expect(patterns).toHaveLength(7);
    expect(JSON.stringify(patterns.map((p) => findAll(p.props.children, () => true).map((n) => [n.props.stroke, n.props.fill])))).not.toMatch(/#|var\(--(fire|water|air|earth|spirit)\)/);
  });

  it('adds a small Hour glyph only to a block whose Hour differs from its habit’s planet', () => {
    const hours = ui(played()).marks('session').map((b) => textContent(findAll(b, (n) => n.props.class === 'day-hour')));
    expect(hours).toEqual(['', '♃']);
  });

  it('draws a breather as a thin tick, and held away time hollow until it is answered', () => {
    const begun = 5 * DAY + 14 * HOUR;
    const owing: GameState = {
      ...played(),
      honesty: { awaySeconds: 1200, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) },
      report: { kind: 'session', at: begun + 50 * MIN, start: begun, habit: 'h2', hour: 'Moon', planet: 'Moon', credited: 1800, honey: D(1), stone: 0, breather: null, conquest: null },
    };
    const u = ui(owing);
    const tick = u.marks('breather');
    expect(tick.map((n) => n.props['aria-label'])).toEqual(['09:00–09:05 · Breather · 5 min']);
    expect(findAll(tick[0], (n) => n.type === 'line' && n.props.class === 'day-breather')).toHaveLength(1);
    const held = u.marks('held');
    expect(held.map((n) => n.props['aria-label'])).toEqual(['14:30–14:50 · Away, not yet answered · 20 min']);
    expect(findAll(held[0], (n) => n.type === 'rect').map((n) => [n.props.class, n.props.fill])).toEqual([['day-held', undefined]]);
    expect(u.marks('session').map((n) => n.props['aria-label']).at(-1)).toBe('14:00–14:30 · Reading ☽ · Hour ☽ · 30 min');
  });

  it('reads a clicked mark’s line beneath the strip, and changes nothing in the game', () => {
    const u = ui(played());
    u.click('d3, 60 min');
    u.click('d5, 90 min');
    const block = u.marks('session')[1]!;
    (block.props.onClick as () => void)();
    expect(textContent(u.find((n) => n.props.class === 'readout day-readout'))).toBe('11:00–12:00 · Writing ☿ · Hour ♃ · 60 min');
    expect(u.sent).toEqual([]);
  });
});
