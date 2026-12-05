/** The focus panel's per-sign counts (spec 10, #82). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type Inspected, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { D } from '../engine/num';
import { advanceTo, apply, initialState, reveal, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { inAlbedo } from '../engine/scenario.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);
const HOUR = 3600;
const A: Hex = { q: 1, r: 0 };

/** The App over `state`, as a walkable tree. */
const ui = (state: GameState) => {
  const tree = App({
    state: signal(state),
    dispatch: (_: Action) => {},
    now: () => 1234,
    picked: signal<Picked | null>(null),
    drag: signal<Picked | null>(null),
    inspected: signal<Inspected | null>(null),
    begin: signal(null),
  });
  return { all: (match: (n: Node) => boolean) => findAll(tree, match) };
};
/** Sol on A, in Albedo where the signs open (#207). */
const withSolOnA = () => apply(inAlbedo(initialState()), { type: 'place', variety: 'Sol', cell: A, at: 0 });

describe('the focus panel', () => {
  /** Sol on A, focus begun at 0, with `honey`. */
  const focusing = (honey: number): GameState => ({ ...startFocus(withSolOnA(), 0), honey: D(honey) });
  const panel = (s: GameState) => ui(s).all(hasClass(s.session.mode === 'focus' ? 'focus-panel' : 'breather'))[0]!;
  const rows = (s: GameState) => findAll(panel(s), (n) => n.type === 'tr' && n.props['data-sign'] !== undefined);
  const rowText = (s: GameState, sign: string) => render(rows(s).find((r) => r.props['data-sign'] === sign)!).replace(/<[^>]+>/g, '');

  it('shows the Zodiac with its prices, each sign followed by the levels the honey buys now and its gain: ♌ Leo · 0 · 50 · ×2 · ±0/s', () => {
    // 130 honey: ♌ 50 + 80, ♋ 80.
    expect(rows(focusing(130))).toHaveLength(12);
    // A sign adds nothing until it acts by its modality (#207).
    expect(rowText(focusing(130), 'Leo')).toBe('♌\uFE0E Leo · 0 · 50 · ×2 · ±0/s');
    expect(rowText(focusing(130), 'Cancer')).toBe('♋\uFE0E Cancer · 0 · 80 · ×1 · ±0/s');
  });

  it('shows no count on a sign it can’t afford a level of, and a sealed sign’s dim glyph alone', () => {
    expect(rowText(focusing(79), 'Cancer')).toBe('♋\uFE0E Cancer · 0 · 80 · ±0/s');
    expect(rowText(focusing(1e9), 'Gemini')).toBe('♊\uFE0E');
  });

  it('shows each revealed decan by its ruler and level only, its price and count in the Inspector (spec 16)', () => {
    const s: GameState = { ...startFocus(reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] }), 0), honey: D(1.8e7), revealedDecans: ['Aries I', 'Aries II'] };
    // Aries I: 6e6 then 1.08e7 (×1.8); Aries II: 1.2e7.
    const aries = rows(s)[0]!;
    expect(findAll(aries, (n) => n.type === 'td').map((td) => render(td).replace(/<[^>]+>/g, ''))).toEqual(['♂ 0', '☉ 0', '']);
  });

  it('can’t be acted on: every sign in it is disabled, however much honey there is', () => {
    const signs = findAll(panel(focusing(1e6)), (n) => n.type === 'button' && n.props['data-sign'] !== undefined);
    expect(signs).toHaveLength(12);
    expect(signs.every((b) => b.props['aria-disabled'] === true)).toBe(true);
  });

  it('has no level bar and no Ready to tend line', () => {
    const html = render(panel({ ...focusing(130), planetTime: { Sun: 1.1 * HOUR } }));
    expect(html).not.toContain('Lv');
    expect(html).not.toContain('Ready to tend');
  });

  it('shows the counts beneath the calm line in a breather', () => {
    // Sol on A, 50 visible minutes of focus, dismissed: a breather taken, 19 s in, with 130 honey.
    let b = advanceTo(advanceTo(startFocus(withSolOnA(), 0, 50), 0), 3_000_000);
    b = apply(apply(apply(b, { type: 'endFocus', at: 3_000_000 }), { type: 'dismiss', at: 3_000_000 }), { type: 'takeBreather', at: 3_000_000 });
    const breather = { ...advanceTo(b, 3_019_000), honey: D(130) };
    const html = render(ui(breather).all(hasClass('side'))[0]!);
    expect(html.indexOf('Step away. The hive is working.')).toBeGreaterThan(-1);
    expect(html.indexOf('Step away.')).toBeLessThan(html.indexOf('Leo · 0 · 50 · ×2'));
  });
});
