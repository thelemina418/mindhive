import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { render } from 'preact-render-to-string';
import { App } from './App';
import { inspect } from './Inspector';
import { findAll } from './vnode.test-helper';
import { hiveRates, reveal, type GameState } from '../engine/engine';
import { fmtRate } from '../engine/num';
import { FOUR, laid, THREE } from '../engine/spirit.test-helper';

const noop = () => {};
const HEART = { q: 0, r: 0 };
const tree = (state: GameState) =>
  App({ state: signal(state), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });

describe('Spirit in the UI', () => {
  it('draws the route leaving a meeting in Spirit’s hue', () => {
    const dots = findAll(tree(focusing(laid(FOUR))), (n) => String(n.props.class).split(' ').includes('qi'));
    const spirit = dots.filter((n) => n.props['data-tint'] === 'Spirit');
    expect(spirit.length).toBeGreaterThan(0);
    expect(spirit.every((n) => n.props.class === 'qi spirit' && n.props['data-source'] === '3,0')).toBe(true);
  });

  it('says on a meeting glyph’s route line that it makes Spirit, and on no other glyph', () => {
    const s = laid(FOUR);
    const rates = hiveRates(s);
    expect(inspect({ q: 2, r: 0 }, s, rates)[2]).toMatch(/ · makes 🜀 Spirit$/);
    for (const cell of [{ q: 1, r: 0 }, { q: 2, r: 1 }, { q: 2, r: -1 }]) expect(inspect(cell, s, rates).join('\n')).not.toContain('makes 🜀');
    const three = laid(THREE);
    expect(inspect({ q: 2, r: 0 }, three, hiveRates(three)).join('\n')).not.toContain('makes 🜀');
  });

  it('shows the Spirit rate on the Heart once any arrives, and no Spirit line before', () => {
    const s = laid(FOUR);
    const rates = hiveRates(s);
    expect(inspect(HEART, s, rates)).toEqual(['Heart', expect.stringMatching(/^Honey /), `🜀 Spirit · ${fmtRate(rates.spirit)} qi/s`]);
    const three = laid(THREE);
    expect(inspect(HEART, three, hiveRates(three))).toHaveLength(2);
  });

  it('shows a Spirit readout beside honey once Spirit has formed, and keeps it', () => {
    const readouts = (s: GameState) => findAll(tree(s), (n) => n.props.class === 'entry').map((n) => render(n).replace(/<[^>]+>/g, ''));
    expect(readouts(reveal(laid(THREE))).some((r) => r.startsWith('Spirit'))).toBe(false);
    const met = reveal(laid(FOUR));
    expect(readouts(met)).toContain(`Spirit · ${fmtRate(hiveRates(met).spirit)} qi/s at the Heart`);
    const apart = reveal({ ...met, hive: laid(THREE).hive });
    expect(readouts(apart)).toContain('Spirit · 0.0 qi/s at the Heart');
  });
});
