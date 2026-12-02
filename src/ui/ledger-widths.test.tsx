/** The Ledger holds still (spec 14): each value in a fixed width, so a value growing moves nothing beside it. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { Ledger } from './Ledger';
import { cssRules } from './css.test-helper';
import { D, fmt, type Num } from '../engine/num';
import { apply, initialState, type GameState } from '../engine/engine';

const SHOWS = { spirit: false, jelly: true, goal: true, target: true, swarm: true };

/** The Ledger over `s` with `honey`, as markup, every value's own text cut out. */
const shape = (s: GameState, honey: Num): string =>
  render(<Ledger state={{ ...s, honey }} spirit={D(0)} shows={SHOWS} acting onSwarm={() => {}} />).replace(/<span class="value">[^<]*<\/span>/g, '<span class="value"></span>');

/** Honey from one digit to past the float's range. */
const LADDER = [D(9), D(99), D(999_999), D(1_000_000), D('1.23e45'), D('1.79e308'), D('1e1000')];

describe('the Ledger holds still (spec 14)', () => {
  it('sets each value in its own span, so only the span changes as honey grows from 9 to e-notation', () => {
    const s = apply(initialState(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    const shapes = new Set(LADDER.map((h) => shape(s, h)));
    expect(shapes.size).toBe(1);
    const html = render(<Ledger state={{ ...s, honey: D(1234) }} spirit={D(0)} shows={SHOWS} acting onSwarm={() => {}} />);
    // Honey, royal jelly and the conquest's resistance left are each a value.
    expect(html).toContain(`<span class="value">${fmt(D(1234))}</span>`);
    expect(html.match(/class="value"/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('sets the jelly a swarm would give in a value too, so Swarm holds still as it grows', () => {
    const html = render(<Ledger state={initialState()} spirit={D(0)} shows={SHOWS} acting onSwarm={() => {}} />);
    expect(html).toMatch(/class="swarm-button"[^>]*>Swarm · <span class="value">[^<]*<\/span> jelly<\/button>/);
  });

  it('gives a value a fixed width, right-aligned in tabular figures, wide enough for fmt’s longest output', () => {
    const rule = cssRules().find((r) => r.sel === '.ledger .value' && !r.media);
    expect(rule).toBeDefined();
    const body = rule!.body;
    expect(body).toMatch(/display:\s*inline-block/);
    expect(body).toMatch(/text-align:\s*(right|end)/);
    expect(body).toMatch(/font-variant-numeric:\s*tabular-nums/);
    const width = Number(/(?:^|[^-])width:\s*([\d.]+)ch/.exec(body)?.[1]);
    for (const h of LADDER) expect(fmt(h).length).toBeLessThanOrEqual(width);
  });
});
