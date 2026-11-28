/**
 * Motion (spec 09): only where something is changing. Qi along its routes, the
 * bar's progress line, a 150ms fade when a cell or tab changes state, and the
 * Inspector fading its contents in. Reduced motion keeps the progress line only.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { advance, apply, initialState, type GameState } from '../engine/engine';
import { startFlow } from '../engine/flow.test-helper';
import { cssRules } from './css.test-helper';
import { findAll } from './vnode.test-helper';
import type { Inspected } from './Inspector';

const rules = cssRules();
const plain = rules.filter((r) => !r.media);
/** The rules outside any at-rule whose selector list includes exactly `sel`. */
const rulesFor = (sel: string) => plain.filter((r) => r.sel.split(',').map((s) => s.trim()).includes(sel));
const fades = (sel: string) => rulesFor(sel).some((r) => /transition\s*:[^;]*\b150ms\b/.test(r.body));

const props = (s: GameState, extra: Record<string, unknown> = {}) => ({
  state: signal(s),
  dispatch: () => {},
  now: () => 0,
  picked: signal(null),
  drag: signal(null),
  inspected: signal<Inspected | null>(null),
  begin: signal(null),
  ...extra,
});
const flowing = () => {
  const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  return advance(startFlow(s, 0, 50), 60, 'flow');
};

describe('a change of state', () => {
  it('fades over 150ms on a map cell’s outline and marks', () => {
    for (const sel of ['.cell .outline', '.cell text']) expect(fades(sel), sel).toBe(true);
  });

  it('fades over 150ms on a tab, a glyph tile and a Zodiac cell', () => {
    for (const sel of ['.tabs button', '.allowance button', '.zodiac button']) expect(fades(sel), sel).toBe(true);
  });

  it('never takes longer than 150ms, and nothing moves by transform (no bounce, no entrance choreography)', () => {
    const timed = rules.flatMap((r) => [...r.body.matchAll(/(?:transition|animation)\s*:([^;]+)/g)].map((m) => m[1]!));
    const durations = timed.flatMap((t) => [...t.matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)].map(([, n, u]) => Number(n) * (u === 's' ? 1000 : 1)));
    expect(durations.filter((d) => d > 150)).toEqual([]);
    expect(timed.filter((t) => /transform|\btop\b|\bleft\b|margin/.test(t))).toEqual([]);
  });
});

describe('the tab panel', () => {
  it('fades its contents in when the open tab changes, keyed by that tab', () => {
    const panel = findAll(App(props(initialState())), (n) => n.props.id === 'tab-panel')[0]!;
    expect(panel.key).toBe('glyphs');
    expect(rulesFor('.tab-panel').some((r) => /animation\s*:[^;]*150ms/.test(r.body))).toBe(true);
  });
});

describe('the Inspector', () => {
  it('fades its contents in when what it reads changes, one face per selection', () => {
    const asides = (s: GameState, inspected: Inspected | null) =>
      findAll(App(props(s, { inspected: signal(inspected) })), (n) => n.type === 'aside' && n.props.class === 'inspector');
    const heart = asides(initialState(), null)[0]!;
    const other = asides(initialState(), { q: 1, r: 0 })[0]!;
    expect(heart.key).toBeTruthy();
    expect(other.key).not.toBe(heart.key);
    expect(asides(initialState(), { q: 0, r: 0 })[0]!.key).toBe(heart.key);
    expect(rulesFor('.inspector').some((r) => /animation\s*:[^;]*150ms/.test(r.body))).toBe(true);
  });
});

describe('reduced motion', () => {
  const reduced = rules.filter((r) => r.media?.includes('prefers-reduced-motion: reduce'));

  it('stops every transition and animation of the page', () => {
    const all = reduced.find((r) => r.sel.split(',').map((s) => s.trim()).includes('*'));
    expect(all?.body).toMatch(/transition\s*:\s*none/);
    expect(all?.body).toMatch(/animation\s*:\s*none/);
  });

  it('holds the qi still on its routes, where it otherwise moves', () => {
    const moving = render(<App {...props(flowing())} />);
    expect(moving).toContain('<animateMotion');
    const still = render(<App {...props(flowing(), { still: signal(true) })} />);
    expect(still).not.toContain('<animateMotion');
    expect(still.match(/<circle class="qi[^"]*"[^>]*>/g)!.length).toBe(moving.match(/<circle class="qi[^"]*"[^>]*>/g)!.length);
    expect(still).toMatch(/<circle class="qi[^"]*"[^>]*\bcx="[-\d.]+"/);
  });

  it('keeps the progress line, which follows the clock frame by frame rather than by a transition', () => {
    const bar = render(<App {...props(flowing(), { still: signal(true) })} />);
    expect(bar).toMatch(/class="progress"[^>]*style="transform: ?scaleX\(0\.0[0-9]+\)/);
  });
});
