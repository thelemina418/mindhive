import { describe, expect, it } from 'vitest';
import { advanceTo, attempt, initialState, NO_QUEEN, PLANETS, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { budget } from '../test-budget';
import { D } from './num';
import { playedFrom, raiseAll, say, without } from './played.test-helper';

/**
 * Gamaliel on its own numbers (spec 09, Gamaliel's; #483), from the hive the
 * author's play of Lilith left (#481): the Nursery's, the Heart's and the
 * Armoury's powers at level 1, 36 jelly not spent and four and a quarter hours
 * of practice (here spread evenly), in 25-minute sessions with no breather.
 * The scripted player spends the jelly in the first tending. The plain player
 * takes breathers and fells it at about 3:04 in sessions as long (#622).
 */
const PRACTICE = Object.fromEntries(PLANETS.map((p) => [p, (4.25 * 3600) / PLANETS.length]));

function arrived(): GameState {
  const fresh = initialState(0, 'gamaliel');
  const beaten = (['propylaia', 'lilith'] as const).map((shell) => ({ shell, vow: 0, credited: 0 }));
  const s = { ...fresh, ladder: { ...fresh.ladder, defeats: beaten }, queen: { ...NO_QUEEN, Venus: 1, Sun: 1, Mars: 1 }, jelly: D(36), planetTime: PRACTICE, ...attempt(0, 'gamaliel') };
  return acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
}

describe('Gamaliel on the numbers set for the author to play (spec 09, #483)', () => {
  it('falls to a player with both arms, losing ten cells at most, and hours later to one with no Shrine', () => {
    // Played: 4:30:34 and no cell lost; with no Shrine 9:18:21 and 1 (#490).
    const [both, noShrine] = [playedFrom(arrived(), (s) => raiseAll(s)), playedFrom(arrived(), without('shrine'))];
    say('both arms', both);
    say('no Shrine', noShrine);
    expect(both.fellAt).not.toBeNull();
    expect(both.fellAt!).toBeGreaterThanOrEqual(4 * 3600);
    expect(both.fellAt!).toBeLessThanOrEqual(5 * 3600);
    expect(both.lost).toBeLessThanOrEqual(10);
    expect(both.heartLost).toBe(false);
    expect(noShrine.fellAt! - both.fellAt!).toBeGreaterThan(3 * 3600);
  }, budget(120_000));

  // It fell to none before #622's numbers: a hive that lasts this long has the magic to wear any ground down. Reported for the author in the balance questions.
  it('stands five hours against a player with no Armoury', () => {
    // Played: 5:40:13 and 3 cells lost.
    const p = playedFrom(arrived(), without('armoury'), 15);
    say('no Armoury', p);
    expect(p.fellAt ?? Infinity).toBeGreaterThan(5 * 3600);
    expect(p.heartLost).toBe(false);
  }, budget(120_000));
});
