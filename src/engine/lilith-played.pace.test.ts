import { describe, expect, it } from 'vitest';
import { advanceTo, attempt, initialState, NO_QUEEN, vowBrood, type GameState, type Vows } from './engine';
import { acted } from './cadence.test-helper';
import { budget } from '../test-budget';
import { unmarked } from './ground.test-helper';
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

/** A new attempt on Lilith by a hive that has beaten Propylaia and bought three powers: 36 bees (× Ascesis's brood), bound to `vows`. Its Opening seen and a Writing habit (h1) made, in tending at clock 0. */
function arrived(vows: Vows = {}): GameState {
  const fresh = unmarked(initialState(0, 'lilith'));
  const s = { ...fresh, ladder: { ...fresh.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }] }, queen: { ...NO_QUEEN, Venus: 1, Sun: 1, Mars: 1 }, ...attempt(0, 'lilith', 36 * vowBrood(vows)), vows };
  return acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
}

const run = (tending: (s: GameState) => GameState, sessions?: number, vows: Vows = {}): Played => playedFrom(arrived(vows), tending, sessions);

describe('Lilith as played (spec 06, Lilith, as played)', () => {
  it('falls to the reference player between 2:45 and 3:30, losing three to eight cells, a tenth of its honey at most going to wax', () => {
    // Played: 3:29:13 in 9 sessions, 5 cells lost, wax 5.6% of the honey made. The plain player, with its queue, combs and breathers, takes 2:59:06 and loses 6.
    const p = run(raiseAll);
    say('reference', p);
    expect(p.fellAt).not.toBeNull();
    expect(p.fellAt!).toBeGreaterThanOrEqual(2.75 * 3600);
    expect(p.fellAt!).toBeLessThanOrEqual(3.5 * 3600);
    expect(p.lost).toBeGreaterThanOrEqual(3);
    expect(p.lost).toBeLessThanOrEqual(8);
    expect(p.wax).toBeGreaterThan(0.02);
    expect(p.wax).toBeLessThan(0.1);
    expect(p.heartLost).toBe(false);
  });

  it('holds more than an hour longer against the same player with no chandlery, and takes ten times the ground back', () => {
    // Played: 5:29:24 against 3:29:13, 394 cells lost against 5.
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

  it('costs the reference player about alike under each vow at level I, none losing the Heart (#480: each pays the same)', () => {
    // Played, against the reference's 3:29:13 and 5 cells lost: Adamant I 4:08:03, 3 lost;
    // Vigil I 4:08:40, 49 lost; Ascesis I 4:14:38, 26 lost. (On #479's numbers Vigil cost far more than the others.)
    const [adamant, vigil, ascesis] = (['adamant', 'vigil', 'ascesis'] as const).map((vow) => {
      const p = run(raiseAll, 40, { [vow]: 1 });
      say(vow, p);
      return p;
    });
    for (const p of [adamant!, vigil!, ascesis!]) {
      expect(p.fellAt).not.toBeNull();
      expect(p.heartLost).toBe(false);
    }
    const plain = run(raiseAll).fellAt!;
    const over = [adamant!, vigil!, ascesis!].map((p) => (p.fellAt! - plain) / 60);
    // Each a quarter hour to an hour more, none twice another.
    expect(Math.min(...over)).toBeGreaterThan(15);
    expect(Math.max(...over)).toBeLessThan(60);
    expect(Math.max(...over) / Math.min(...over)).toBeLessThan(2);
    // Four runs: some 20 s on an idle machine.
  }, budget(120_000));
});
