import { describe, expect, it } from 'vitest';
import { advanceTo, byKey, championPostNow, distance, frontWalls, HEART, heartOf, hiveFront, neighbours, shellOf, talismansOn, type GameState, type Planet } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { placed } from '../engine/saved.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { placeTalismans, talismanCell } from './talismans';

/** Every planet at level 8: three points each, ☉'s at 45.5h of all focus. */
const ALL_AT_8: GameState['planetTime'] = { Sun: 45.5 * 3600, Moon: 23 * 3600, Mercury: 23 * 3600, Venus: 23 * 3600, Mars: 23 * 3600, Jupiter: 23 * 3600, Saturn: 23 * 3600 };

/** A new Lilith game with a nursery on 1,0 and every planet at level 8. */
const ready = (): GameState => ({ ...placed(advanceTo(habited(), 0), [['nursery', '1,0']]), planetTime: ALL_AT_8 });

const on = (state: GameState, planet: Planet): string[] => state.talismans.filter((t) => t.planet === planet).map((t) => t.cell);

describe('the plain player’s talismans (spec 07, Talismans, The plain player)', () => {
  it('puts all of each planet’s points as 1-point talismans on one cell, by its planet’s rule', () => {
    const s = ready();
    const t = placeTalismans(s, 0);
    const shell = shellOf(s);
    const front = hiveFront(s).filter((k) => k !== HEART);
    const leastWax = frontWalls(s)[0]!.key;
    const hers = (k: string) => neighbours(shell, k).filter((n) => s.map.cells[n]?.side === 'shell').length;
    const mostHers = [...front].sort((a, b) => hers(b) - hers(a) || byKey(a, b))[0]!;
    expect(on(t, 'Sun')).toEqual([HEART, HEART, HEART]);
    expect(on(t, 'Mars')).toEqual(Array(3).fill(championPostNow(s)));
    expect(on(t, 'Saturn')).toEqual(Array(3).fill(leastWax));
    expect(on(t, 'Moon')).toEqual(Array(3).fill(leastWax));
    expect(on(t, 'Mercury')).toEqual(Array(3).fill(mostHers));
    expect(on(t, 'Jupiter')).toEqual(['1,0', '1,0', '1,0']);
    // No deposit held: ♀'s stay in hand. With 1,0 a deposit, they go on a held cell beside it.
    expect(on(t, 'Venus')).toEqual([]);
    const deposit = { ...crafted({ '1,0': { yield: 4 } }), planetTime: ALL_AT_8 };
    const venus = talismanCell(deposit, 'Venus')!;
    expect(neighbours(shellOf(deposit), venus)).toContain('1,0');
    expect(on(placeTalismans(deposit, 0), 'Venus')).toEqual([venus, venus, venus]);
    // Her heart's side: ☿'s cell is on the front, nearer her than the Heart.
    expect(distance(shell, mostHers, heartOf(shell))).toBeLessThan(distance(shell, HEART, heartOf(shell)));
  });

  it('re-places them each tending, and keeps a planet’s in hand where its rule finds no cell (♃ with no nursery)', () => {
    const s = { ...advanceTo(habited(), 0), planetTime: ALL_AT_8 };
    const t = placeTalismans(s, 0);
    expect(on(t, 'Jupiter')).toEqual([]);
    expect(placeTalismans(t, 0).talismans).toEqual(t.talismans);
    expect(talismansOn(t.talismans, HEART).length).toBeGreaterThanOrEqual(3);
  });
});
