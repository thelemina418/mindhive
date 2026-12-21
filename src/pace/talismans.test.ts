import { describe, expect, it } from 'vitest';
import { advanceTo, byKey, championPostNow, distance, frontWalls, HEART, heartOf, hiveFront, neighbours, shellOf, type GameState, type Planet } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { placed } from '../engine/saved.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { bought, placeTalismans, talismanCell } from './talismans';

/** Every planet at level 5: two points each, ☉'s at 15.5h of all focus. */
const ALL_AT_5: GameState['planetTime'] = { Sun: 15.5 * 3600, Moon: 8 * 3600, Mercury: 8 * 3600, Venus: 8 * 3600, Mars: 8 * 3600, Jupiter: 8 * 3600, Saturn: 8 * 3600 };

/** Every planet at level 8: three points each, ☉'s at 45.5h of all focus. */
const ALL_AT_8: GameState['planetTime'] = { Sun: 45.5 * 3600, Moon: 23 * 3600, Mercury: 23 * 3600, Venus: 23 * 3600, Mars: 23 * 3600, Jupiter: 23 * 3600, Saturn: 23 * 3600 };

/** A new Lilith game with a nursery on 1,0, every planet's time `planetTime`. */
const ready = (planetTime: GameState['planetTime']): GameState => ({ ...placed(advanceTo(habited(), 0), [['nursery', '1,0']]), planetTime });

/** Each of `planet`'s talismans as `cell:points`. */
const on = (state: GameState, planet: Planet): string[] => state.talismans.filter((t) => t.planet === planet).map((t) => `${t.cell}:${t.points}`);

describe('the plain player’s talismans (spec 07, Talismans, The plain player; #428, #433)', () => {
  it('buys a 3-point talisman at three points, then a 2-point with the next two, then 1-point ones', () => {
    expect([1, 2, 3, 4, 5, 6, 8].map(bought)).toEqual([[1], [2], [3], [3, 1], [3, 2], [3, 2, 1], [3, 2, 1, 1, 1]]);
  });

  it('puts a planet’s 2-point talisman on its 1-point rule’s cell', () => {
    const s = ready(ALL_AT_5);
    const t = placeTalismans(s, 0);
    const shell = shellOf(s);
    const front = hiveFront(s).filter((k) => k !== HEART);
    const leastWax = frontWalls(s)[0]!.key;
    const hers = (k: string) => neighbours(shell, k).filter((n) => s.map.cells[n]?.side === 'shell').length;
    const mostHers = [...front].sort((a, b) => hers(b) - hers(a) || byKey(a, b))[0]!;
    expect(on(t, 'Sun')).toEqual([`${HEART}:2`]);
    expect(on(t, 'Mars')).toEqual([`${championPostNow(s)}:2`]);
    expect(on(t, 'Saturn')).toEqual([`${leastWax}:2`]);
    expect(on(t, 'Moon')).toEqual([`${leastWax}:2`]);
    expect(on(t, 'Mercury')).toEqual([`${mostHers}:2`]);
    expect(on(t, 'Jupiter')).toEqual(['1,0:2']);
    // No deposit held: ♀'s stay in hand. With 1,0 a deposit, they go on a held cell beside it.
    expect(on(t, 'Venus')).toEqual([]);
    const deposit = { ...crafted({ '1,0': { yield: 4 } }), planetTime: ALL_AT_5 };
    const venus = talismanCell(deposit, 'Venus')!;
    expect(neighbours(shellOf(deposit), venus)).toContain('1,0');
    expect(on(placeTalismans(deposit, 0), 'Venus')).toEqual([`${venus}:2`]);
    // Her heart's side: ☿'s cell is on the front, nearer her than the Heart.
    expect(distance(shell, mostHers, heartOf(shell))).toBeLessThan(distance(shell, HEART, heartOf(shell)));
  });

  it('puts a planet’s 3-point talisman by its own rule, ☽’s on the cell holding the most other talismans', () => {
    const s = ready(ALL_AT_8);
    const walled = { ...s, walls: { ...s.walls, '1,-1': { wax: 300, scaffolds: 3 }, '0,1': { wax: 200, scaffolds: 2 } } };
    const t = placeTalismans(walled, 0);
    const shell = shellOf(s);
    const front = hiveFront(s).filter((k) => k !== HEART);
    const nearestHer = [...front].sort((a, b) => distance(shell, a, heartOf(shell)) - distance(shell, b, heartOf(shell)) || byKey(a, b))[0]!;
    // ☉: the only building, the nursery on 1,0; ♃ under it too.
    expect(on(t, 'Sun')).toEqual(['1,0:3']);
    expect(on(t, 'Jupiter')).toEqual(['1,0:3']);
    // ☿: the front cell with the most wax; ♄ the front cell beside it with the most.
    expect(on(t, 'Mercury')).toEqual(['1,-1:3']);
    expect(on(t, 'Saturn')).toEqual([`${[...front].filter((k) => neighbours(shell, '1,-1').includes(k)).sort((a, b) => (t.walls[b]?.wax ?? 0) - (t.walls[a]?.wax ?? 0) || byKey(a, b))[0]}:3`]);
    // ♂: no rally marker, so the front cell nearest her heart.
    expect(on(t, 'Mars')).toEqual([`${nearestHer}:3`]);
    // ☽: last, where the most others stand.
    const others = (k: string) => t.talismans.filter((x) => x.cell === k && x.planet !== 'Moon').length;
    expect(on(t, 'Moon')).toEqual([`${[...new Set(t.talismans.map((x) => x.cell))].sort((a, b) => others(b) - others(a) || byKey(a, b))[0]}:3`]);
  });

  it('leaves each talisman where its rule still puts it, and keeps one in hand where its rule finds no cell (♃ with no building)', () => {
    const s = { ...advanceTo(habited(), 0), planetTime: ALL_AT_8 };
    const t = placeTalismans(s, 0);
    expect(on(t, 'Jupiter')).toEqual([]);
    expect(placeTalismans(t, 0).talismans).toEqual(t.talismans);
  });
});
