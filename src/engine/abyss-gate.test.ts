/** The six planetary shells gate the Abyss (spec 07, #47). */
import { describe, expect, it } from 'vitest';
import { abyssGated, abyssReached, apply, canTarget, hexOf, planetaryStanding, type GameState } from './engine';
import { isTargetable } from './target';
import { besideSupernals, citrinitasState } from './abyss.test-helper';

/** A hive bordering its Supernals sanctum, with the shell of ☽ standing again. */
const oneStanding = (): { state: GameState; supernals: ReturnType<typeof hexOf> } => {
  const { state, cell } = besideSupernals();
  const moon = state.hive.shells.Moon!;
  return { state: { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, [moon]: citrinitasState().hive.cells[moon]! } } }, supernals: cell };
};

describe('the gate on the Abyss', () => {
  it('counts the planetary shells standing', () => {
    expect(planetaryStanding(citrinitasState().hive)).toBe(6);
    expect(planetaryStanding(oneStanding().state.hive)).toBe(1);
    expect(planetaryStanding(besideSupernals().state.hive)).toBe(0);
  });

  it('keeps the Supernals sanctum from being targeted while a planetary shell stands, though the hive borders it', () => {
    const { state, supernals } = oneStanding();
    expect(abyssGated(state.hive)).toBe(true);
    expect(isTargetable(state.hive, supernals)).toBe(false);
    expect(canTarget(state, supernals)).toBe(false);
    expect(apply(state, { type: 'target', cell: supernals, at: 0 }).hive.target).toBeNull();
    expect(abyssReached(state)).toBe(false);
  });

  it('opens when the sixth falls', () => {
    const { state, cell } = besideSupernals();
    expect(abyssGated(state.hive)).toBe(false);
    expect(isTargetable(state.hive, cell)).toBe(true);
    expect(abyssReached(state)).toBe(true);
    expect(apply(state, { type: 'target', cell, at: 0 }).hive.target).toEqual(cell);
  });

  it('is not gated by zodiacal shells, nor in a hive that laid no shells', () => {
    const { state, cell } = besideSupernals();
    expect(Object.values(state.hive.signShells).some((k) => state.hive.cells[k!]!.kind === 'sealed')).toBe(true);
    expect(isTargetable(state.hive, cell)).toBe(true);
    const { state: gated, supernals } = oneStanding();
    expect(isTargetable({ ...gated.hive, shells: {} }, supernals)).toBe(true);
  });
});
