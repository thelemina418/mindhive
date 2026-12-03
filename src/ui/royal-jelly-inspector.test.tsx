/** The Royal jelly Inspector (spec 14, Disclosure; spec 16, the royal jelly readout): a head line, the Queen row bought as a grid, the standing modifiers and the next jelly. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { jellyReadout } from './inspectReadouts';
import { Inspector } from './Inspector';
import { D } from '../engine/num';
import { hiveRates, initialState, keyOf, reveal, type GameState, type Hex } from '../engine/engine';
import { swarmsPaying } from '../engine/saturn.test-helper';

/** A tending state after `swarms` swarms that paid `paid` in all, holding `held`. */
const swarmed = (swarms: number, paid: number, held: number, extra: Partial<GameState> = {}): GameState =>
  reveal({ ...initialState(), swarms, history: swarmsPaying(paid, swarms), royalJelly: D(held), ...extra });

/** `state` with `cells` conquered in this hive and `honey` made by it. */
const conquered = (state: GameState, cells: readonly Hex[], honey: number): GameState => ({
  ...state,
  hiveHoney: D(honey),
  hive: { ...state.hive, cells: { ...state.hive.cells, ...Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const])) }, conquered: cells.map(keyOf) },
});

const FIVE: readonly Hex[] = [
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

describe('the Royal jelly Inspector', () => {
  it('heads with the jelly held and the jelly paid in all', () => {
    expect(jellyReadout(swarmed(2, 410, 12)).head).toBe('Royal jelly · 12 held · 410 paid in all');
  });

  it('lays the Queen row out as item, level and effect, the bought items only', () => {
    expect(jellyReadout(swarmed(1, 4, 0, { queen: { kit: 2, multiplier: 2 } })).queen).toEqual([
      { label: 'Honey multiplier', level: 2, effect: 'honey at the Heart ×1.5' },
      { label: 'Starting kit', level: 2, effect: '2 ring-1 cells open in each new hive' },
    ]);
    expect(jellyReadout(swarmed(1, 4, 0)).queen).toEqual([]);
  });

  it('lists the swarm hardening, by the swarms behind this hive', () => {
    // 1.05^4 = 1.2155…, floored to hundredths.
    expect(jellyReadout(swarmed(4, 40, 0)).standing).toContain('Qliphoth ×1.21 harder · 4 swarms');
    expect(jellyReadout(swarmed(1, 4, 0)).standing).toContain('Qliphoth ×1.05 harder · 1 swarm');
  });

  it('does not repeat the Queen row among the standing modifiers', () => {
    const standing = jellyReadout(swarmed(1, 4, 0, { queen: { multiplier: 2, conquest: 1 } })).standing;
    expect(standing.some((l) => l.includes('Queen row'))).toBe(false);
  });

  it('lists Multiplicatio once a Stone is made, and not before', () => {
    expect(jellyReadout(swarmed(1, 4, 0)).standing.some((l) => l.startsWith('Multiplicatio'))).toBe(false);
    // Two Stones: ×10^(1+2).
    expect(jellyReadout(swarmed(1, 4, 0, { stonesMade: 2 })).standing).toContain('Multiplicatio · every source ×1\u2009000 · 2 Stones made');
  });

  it('names the next jelly: the hive honey at which the floor next rises, or one more conquest', () => {
    // Five conquests pay 5 × 1.3 = 6 at 10³ hive honey, and 5 × 1.4 = 7 from 10⁴.
    expect(jellyReadout(conquered(swarmed(1, 4, 0), FIVE, 1e3)).next).toBe('Next jelly · at 10\u2009000 hive honey, or one more conquest');
    expect(jellyReadout(swarmed(1, 4, 0)).next).toBe('Next jelly · one more conquest');
  });

  it('reads in at most ten lines, none repeated, with every Queen item bought, a Stone made and Dignity held', () => {
    const s = conquered(swarmed(3, 400, 12, { stonesMade: 1, queen: { startingHoney: 1, multiplier: 1, conquest: 1, conduit: 1, kit: 1 }, dignity: { Moon: 3 * 3600, Mars: 1800 } }), FIVE, 1e3);
    const html = render(<Inspector state={s} rates={hiveRates(s)} inspected="queen" dispatch={() => {}} now={() => 0} />);
    const lines = [...html.matchAll(/<(p|tr|h3)\b[^>]*>(.*?)<\/\1>/g)].map((m) => m[2]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    // The head, five Queen rows, the three standing lines (Qliphoth, Multiplicatio, Dignity) and Next jelly.
    expect(lines.length).toBeLessThanOrEqual(10);
    expect(new Set(lines).size).toBe(lines.length);
  });

  it('runs the Standing head in before its first line, as the Heart’s group heads are', () => {
    const s = swarmed(3, 400, 12, { dignity: { Moon: 3 * 3600 } });
    const html = render(<Inspector state={s} rates={hiveRates(s)} inspected="queen" dispatch={() => {}} now={() => 0} />);
    expect(html).toMatch(/<p[^>]*><span class="group-head">Standing in this hive<\/span> Qliphoth ×1\.15 harder · 3 swarms<\/p>/);
  });

  it('draws the Queen row as a grid a screen reader reads as one: a table of item, level and effect', () => {
    const s = swarmed(1, 4, 0, { queen: { kit: 2 } });
    const html = render(<Inspector state={s} rates={hiveRates(s)} inspected="queen" dispatch={() => {}} now={() => 0} />);
    expect(html).toMatch(/<table[^>]*>.*<th[^>]*>Starting kit<\/th><td[^>]*>2<\/td><td[^>]*>2 ring-1 cells open in each new hive<\/td>/s);
  });
});
