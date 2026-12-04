/**
 * The Ledger holds still (spec 14), its numbers against their labels (spec 16):
 * each value at its own width, the spare width reserved at the end of its entry,
 * so a value growing moves nothing beside it and leaves no gap inside the entry.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { Ledger } from './Ledger';
import { WIDEST } from './LedgerValue';
import { cssRules } from './css.test-helper';
import { D, fmt, type Num } from '../engine/num';
import { apply, initialState, keyOf, type GameState, type Hex } from '../engine/engine';

const SHOWS = { spirit: true, jelly: true, goal: true, target: true, swarm: true };

const ledger = (s: GameState): string => render(<Ledger state={s} spirit={D(0)} honeyRate={{ perSecond: D(0), mode: 'focus' }} shows={SHOWS} onSwarm={() => {}} />);

/** The Ledger over `s` with `honey`, as markup, every value's own text cut out. */
const shape = (s: GameState, honey: Num): string => ledger({ ...s, honey }).replace(/<span class="value">[^<]*<\/span>/g, '<span class="value"></span>');

/** Honey from one digit to past the float's range. */
const LADDER = [D(9), D(99), D(999_999), D(1_000_000), D('1.23e45'), D('1.79e308'), D('1e1000')];

const targeted = (): GameState => apply(initialState(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });

/** `state` with `cells` conquered in this hive and `honey` made by it. */
const conquered = (state: GameState, cells: readonly Hex[], honey: number): GameState => ({
  ...state,
  hiveHoney: D(honey),
  hive: { ...state.hive, conquered: [...state.hive.conquered, ...cells.map(keyOf)] },
});

const FIVE: readonly Hex[] = [
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

const rule = (sel: string) => cssRules().find((r) => r.sel === sel && !r.media)?.body ?? '';

describe('the Ledger holds still (spec 14)', () => {
  it('sets each value in its own span, so only the span changes as honey grows from 9 to e-notation', () => {
    const s = targeted();
    expect(new Set(LADDER.map((h) => shape(s, h))).size).toBe(1);
    const html = ledger({ ...s, honey: D(1234) });
    // Honey, royal jelly, Spirit, the conquest's resistance left and Swarm's jelly are each a value.
    expect(html).toContain(`<span class="value">${fmt(D(1234))}</span>`);
    expect(html.match(/class="value"/g)?.length).toBeGreaterThanOrEqual(5);
  });

  it('fits fmt’s longest output within the widest value it reserves', () => {
    for (const h of LADDER) expect(fmt(h).length).toBeLessThanOrEqual(WIDEST.length);
  });
});

describe('numbers sit against their labels (spec 16)', () => {
  it('gives a value no width of its own, only tabular figures', () => {
    const body = rule('.ledger .value');
    expect(body).not.toMatch(/(?:^|[^-])width:/);
    expect(body).not.toMatch(/text-align/);
    expect(rule('.ledger')).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it('sets each number straight after its label: `Royal jelly · 142`, `Swarm · 89 jelly`', () => {
    const html = ledger({ ...targeted(), royalJelly: D(142) });
    expect(html).toMatch(/<span class="name">Royal jelly<\/span> · <span class="number steady"[^>]*><span><span class="value">142<\/span><\/span><\/span>/);
    expect(html).toMatch(/class="swarm-button"[^>]*>Swarm · <span class="number steady"[^>]*><span><span class="value">[^<]*<\/span> jelly<\/span><\/span>/);
  });

  it('reserves the spare width at the end of each number: its widest form, laid unseen under it', () => {
    const html = ledger({ ...targeted(), royalJelly: D(142) });
    expect(html).toContain(`data-widest="${WIDEST}"`);
    expect(html).toContain(`data-widest="${WIDEST} jelly"`);
    expect(html).toContain(`data-widest="${WIDEST}/s in focus"`);
    expect(html).toContain(`data-widest="${WIDEST} qi/s at the Heart"`);
    expect(html).toMatch(new RegExp(`data-widest="[^"]*${WIDEST.replace(/\./g, '\\.')} left"`));
    expect(rule('.ledger .steady')).toMatch(/display:\s*inline-grid/);
    const ghost = rule('.ledger .steady::after');
    expect(ghost).toMatch(/content:\s*attr\(data-widest\)/);
    expect(ghost).toMatch(/visibility:\s*hidden/);
    expect(ghost).toMatch(/grid-area:\s*1\s*\/\s*1/);
    expect(rule('.ledger .steady > span')).toMatch(/grid-area:\s*1\s*\/\s*1/);
  });

  it('gives the Swarm button a minimum width', () => {
    expect(rule('.ledger .swarm-button')).toMatch(/min-width:\s*[\d.]+(ch|rem)/);
  });
});

describe('progress to the next jelly (spec 16)', () => {
  /** The fill's share under Swarm, from its inline width. */
  const fill = (s: GameState): number => Number(/class="next-jelly"[^>]*>\s*<span style="width:\s*([\d.]+)%/.exec(ledger(s))?.[1]);

  it('is empty with no conquests', () => {
    expect(fill(conquered(initialState(), [], 1e9))).toBe(0);
  });

  it('fills the fractional part of the jelly sum: five conquests with 10³ honey are 6.5, half full', () => {
    expect(fill(conquered(initialState(), FIVE, 1e3))).toBeCloseTo(50, 6);
  });

  it('is drawn in the outline grammar, as line and never as a filled shape: a muted hairline under Swarm, the progress along it at full strength and a heavier stroke', () => {
    expect(rule('.ledger .next-jelly::before')).toMatch(/border-top:\s*1px solid var\(--gold\)/);
    expect(rule('.ledger .next-jelly::before')).toMatch(/opacity:\s*0\.45/);
    expect(rule('.ledger .next-jelly > span')).toMatch(/border-top:\s*2px solid var\(--gold\)/);
    for (const part of ['.ledger .next-jelly', '.ledger .next-jelly::before', '.ledger .next-jelly > span']) expect(rule(part)).not.toMatch(/background|(^|[^-])border:/);
  });
});
