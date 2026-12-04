import { describe, expect, it } from 'vitest';
import { apply, focusHoney, focusHoneyGain, hiveRates, initialState, keyOf, type Action, type GameState, type Hex, type Variety } from '../engine/engine';
import { honeyChange, placementPreview, placing } from './preview';
import { D, sub } from '../engine/num';
import { inBreather, laid, opened as openedStep, scenario } from '../engine/scenario.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const FAR: Hex = { q: -3, r: 0 };

/** The opening hive with `cells` opened as well and extra allowance, reached by editing only the hive (as in the paths tests). */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, ...extra }, allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2, Venus: 2 }, sigils: {} } },
  };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('placementPreview', () => {
  it('lights a path the held glyph would complete', () => {
    const s = run(initialState(), place('Sol', A));
    const preview = placementPreview(s, { from: 'allowance', variety: 'Luna' }, B);
    expect(preview.lit.map((p) => p.path)).toEqual(['Samekh']);
    expect(preview.strengthened).toEqual([]);
    expect(preview.broken).toEqual([]);
  });

  it('strengthens a lit path the held glyph would add a touching pair to', () => {
    const s = run(opened(C), place('Sol', A), place('Luna', B));
    const preview = placementPreview(s, { from: 'allowance', variety: 'Sol' }, C);
    expect(preview.lit).toEqual([]);
    expect(preview.strengthened.map((p) => p.path)).toEqual(['Samekh']);
  });

  it('breaks a lit path when a glyph moves out of its chain', () => {
    const s = run(opened(C, FAR), place('Sol', A), place('Sol', B), place('Luna', C));
    const preview = placementPreview(s, { from: 'cell', cell: B }, FAR);
    expect(preview.lit).toEqual([]);
    expect(preview.broken.map((p) => p.path)).toEqual(['Samekh']);
    // The broken path's lines are drawn where it stands now.
    expect(preview.broken[0]!.pairs.length).toBeGreaterThan(0);
  });

  it('reads the honey change from the rates with and without the placement', () => {
    const s = run(opened(C), place('Sol', A));
    expect(honeyChange(placementPreview(s, { from: 'allowance', variety: 'Sol' }, B))).toMatch(/^\+\d+%$/);
  });

  it('shows a fall in honey as a negative change', () => {
    // Sol beside the Heart, moved out to the hive's edge: its qi has further to go, through the drain.
    const s = run(opened(C), place('Sol', A));
    expect(honeyChange(placementPreview(s, { from: 'cell', cell: A }, C))).toMatch(/^−\d+%$/);
  });

  it('reads its honey as a focus session would make it, the measure of the ledger and the per-cell preview, even in a breather', () => {
    // Sol's qi relayed through Luna, which fixes Tide from it in focus and not in a breather.
    const s = scenario(openedStep(FAR), laid({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Luna' }), inBreather());
    const held = { from: 'cell', cell: B } as const;
    // A breather makes honey at its own rate; the preview reads the focus one.
    expect(hiveRates(s, 'breather').honey.eq(focusHoney(s))).toBe(false);
    const { honey } = placementPreview(s, held, FAR, 'breather');
    expect(honey.before.eq(focusHoney(s))).toBe(true);
    expect(sub(honey.after, honey.before).eq(focusHoneyGain(s, placing(s, held, FAR, 0)))).toBe(true);
  });

  it('is the same object for the same hold over the same cell', () => {
    const s = run(initialState(), place('Sol', A));
    const held = { from: 'allowance', variety: 'Luna' } as const;
    expect(placementPreview(s, held, B)).toBe(placementPreview(s, { ...held }, B));
  });

  it('previews the placement alone: with honey to spend and auto-buy on, no sign level comes with it', () => {
    const s = { ...run(opened(C), place('Sol', A)), honey: D(1e9), autoBuy: true };
    const held = { from: 'allowance', variety: 'Luna' } as const;
    const laidOut = { ...s, hive: apply(s, placing(s, held, B, 0)).hive };
    expect(placementPreview(s, held, B).honey.after.eq(hiveRates(laidOut).honey)).toBe(true);
    expect(apply(s, placing(s, held, B, 0)).zodiac).toBe(s.zodiac);
  });
});
