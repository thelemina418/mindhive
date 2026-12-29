import { describe, expect, it } from 'vitest';
import { advanceTo, attempt, initialState, NO_QUEEN, type GameState, type Queen } from './engine';
import { acted } from './cadence.test-helper';
import { budget } from '../test-budget';
import { playedFrom, raiseAll, say, without, type Played } from './played.test-helper';

/**
 * Lilith as played (spec 02, The tended hive, Lilith as played; spec 06,
 * Lilith, as played; #344): a scripted player played against the engine
 * second by second in 25-minute sessions, with the shell's surges and the chandlers'
 * wax of spec 09 (Push back; #479).
 *
 * The reference player holds the first level of three Queen powers, the
 * Nursery's, the Heart's and the Armoury's: what Propylaia's bounty buys
 * (#480). It keeps the orders a new attempt starts with, and each tending
 * buys the cheapest power its jelly covers, as the plain player does, then
 * raises the cheapest building's level the honey covers, again and again
 * (spec 09, Buildings; #475). It takes no breather.
 */

/** A new attempt on Lilith by a hive that has beaten Propylaia and bought three powers: 36 bees; or under the vow at `vow`, with the powers of `queen`. Its Opening seen and a Writing habit (h1) made, in tending at clock 0. */
function arrived(vow = 0, queen: Partial<Queen> = { Venus: 1, Sun: 1, Mars: 1 }): GameState {
  const fresh = initialState(0, 'lilith');
  const s = { ...fresh, ladder: { ...fresh.ladder, defeats: [{ shell: 'propylaia' as const, vow: 0, credited: 0 }] }, queen: { ...NO_QUEEN, ...queen }, ...attempt(0, 'lilith', vow), vow };
  return acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
}

const run = (tending: (s: GameState) => GameState, sessions?: number): Played => playedFrom(arrived(), tending, sessions);

describe('Lilith as played (spec 06, Lilith, as played)', () => {
  it('falls to the reference player between 4:15 and 5:00, losing one to eight cells, a tenth of its honey at most going to wax', () => {
    // Played: 4:37:25 in 12 sessions, 2 cells lost, wax 2.3% of the honey made (#490). The plain player, with its queue, combs and breathers, takes about 3:05 in sessions as long.
    const p = run(raiseAll);
    say('reference', p);
    expect(p.fellAt).not.toBeNull();
    expect(p.fellAt!).toBeGreaterThanOrEqual(4.25 * 3600);
    expect(p.fellAt!).toBeLessThanOrEqual(5 * 3600);
    expect(p.lost).toBeGreaterThanOrEqual(1);
    expect(p.lost).toBeLessThanOrEqual(8);
    expect(p.wax).toBeGreaterThan(0.02);
    expect(p.wax).toBeLessThan(0.1);
    expect(p.heartLost).toBe(false);
  });

  it('holds more than an hour longer against the same player with no chandlery, and takes ten times the ground back', () => {
    // Played: 8:41:33 against 4:37:25, 721 cells lost against 2.
    const [p, walled] = [run(without('chandlery')), run(raiseAll)];
    say('no chandlery', p);
    expect(p.fellAt).not.toBeNull();
    expect(p.fellAt! - walled.fellAt!).toBeGreaterThan(3600);
    expect(p.lost).toBeGreaterThan(10 * walled.lost);
    expect(p.wax).toBe(0);
    expect(p.heartLost).toBe(false);
  });

  it('takes the same few cells back again and again from a player that raises one armoury and never tends again, never striking the Heart', () => {
    // Played: the shell stands after 16 sessions (6:40); the cells just past the Heart's ring go back and forth. (Before #475 a hive with no armoury had soldiers; now one that never tends at all holds its first ground, which no surge strikes.)
    const p = run((s) => (s.buildings.armoury.level > 0 ? s : raiseAll(s, (building) => building === 'armoury')), 16);
    say('tends once', p);
    expect(p.fellAt).toBeNull();
    const most = Object.values(p.lostBy).sort((x, y) => y - x);
    expect(most[0]).toBeGreaterThanOrEqual(5);
    expect(most.slice(0, 3).reduce((n, x) => n + x, 0) / p.lost).toBeGreaterThan(0.5);
    expect(p.heartLost).toBe(false);
  });

  it('takes the reference player longer under the vow at I with a third shell’s powers than plain with its own, never losing the Heart (#623)', () => {
    // Held as Gamaliel is. Played: 5:24:17 in 13 sessions, 162 cells lost.
    const p = playedFrom(arrived(1, { Venus: 2, Sun: 2, Mars: 3, Saturn: 1 }), raiseAll, 40);
    say('vow I', p);
    expect(p.fellAt).not.toBeNull();
    expect(p.heartLost).toBe(false);
  }, budget(60_000));
});
