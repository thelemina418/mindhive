/** The Royal jelly Inspector (spec 14, Disclosure): jelly paid in all beside the amount held, and the standing modifiers. */
import { describe, expect, it } from 'vitest';
import { inspectQueenLevels } from './inspectReadouts';
import { D } from '../engine/num';
import { initialState, reveal, type GameState } from '../engine/engine';
import { swarmsPaying } from '../engine/saturn.test-helper';

/** A tending state after `swarms` swarms that paid `paid` in all, holding `held`. */
const swarmed = (swarms: number, paid: number, held: number, extra: Partial<GameState> = {}): GameState =>
  reveal({ ...initialState(), swarms, history: swarmsPaying(paid, swarms), royalJelly: D(held), ...extra });

describe('the Royal jelly Inspector', () => {
  it('heads with the jelly held and the jelly paid in all', () => {
    expect(inspectQueenLevels(swarmed(2, 410, 12))[0]).toBe('Royal jelly · 12 held · 410 paid in all');
  });

  it('keeps the Queen levels bought', () => {
    expect(inspectQueenLevels(swarmed(1, 4, 0, { queen: { kit: 2 } }))).toEqual(expect.arrayContaining(['Starting kit · 2 · 2 ring-1 cells open in each new hive']));
  });

  it('lists the swarm hardening, by the swarms behind this hive', () => {
    // 1.05^4 = 1.2155…, floored to hundredths.
    expect(inspectQueenLevels(swarmed(4, 40, 0))).toContain('Qliphoth ×1.21 harder · 4 swarms');
    expect(inspectQueenLevels(swarmed(1, 4, 0))).toContain('Qliphoth ×1.05 harder · 1 swarm');
  });

  it('lists the Queen honey and conquest multipliers, at ×1 with none bought', () => {
    expect(inspectQueenLevels(swarmed(1, 4, 0))).toEqual(expect.arrayContaining(['Honey at the Heart ×1 · Queen row', 'Diverted qi ×1 against resistance · Queen row']));
    expect(inspectQueenLevels(swarmed(1, 4, 0, { queen: { multiplier: 2, conquest: 1 } }))).toEqual(
      expect.arrayContaining(['Honey at the Heart ×1.5 · Queen row', 'Diverted qi ×5 against resistance · Queen row']),
    );
  });

  it('lists Multiplicatio once a Stone is made, and not before', () => {
    expect(inspectQueenLevels(swarmed(1, 4, 0)).some((l) => l.startsWith('Multiplicatio'))).toBe(false);
    // Two Stones: ×10^(1+2).
    expect(inspectQueenLevels(swarmed(1, 4, 0, { stonesMade: 2 }))).toContain('Multiplicatio · every source ×1 000 · 2 Stones made');
  });
});
