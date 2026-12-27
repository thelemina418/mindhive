import { describe, expect, it } from 'vitest';
import { attemptEarned, advanceTo, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { army, lastCell, oneMoreOnShell, staysOn } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
/** A session of 10 minutes played from `s`. */
const played = (s: GameState): GameState => acted(advanceTo(acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
const warrior = { id: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }], uses: {}, own: null } as const;

describe('what the attempt earned (#579)', () => {
  it('is nothing while the shell stands, but names what leaving would leave', () => {
    const s = lastCell();
    expect(attemptEarned({ ...s, hero: warrior })).toEqual({ bounty: { amount: 30, earned: false }, completion: { amount: 15, earned: false }, reliquaries: { taken: 0, jelly: 0 }, renown: { hero: 'warrior', amount: 2, earned: false }, jelly: 0 });
    expect(attemptEarned(s).renown).toBeNull();
  });

  it('is the bounty and the renown once it has fallen, its completion still to take, as they were paid', () => {
    const was = army(oneMoreOnShell(staysOn(lastCell()), D(1e12)));
    const s = played({ ...was, hero: warrior });
    expect(attemptEarned(s)).toMatchObject({ bounty: { amount: 30, earned: true }, completion: { amount: 15, earned: false }, renown: { hero: 'warrior', amount: 2, earned: true }, jelly: 30 });
    expect(s.jelly.toNumber() - was.jelly.toNumber()).toBe(30);
  });

  it('holds the completion once its last cell is taken', () => {
    const s = played(staysOn(lastCell()));
    expect(attemptEarned(s)).toMatchObject({ completion: { amount: 15, earned: true }, jelly: 45 });
    expect(s.jelly.toNumber()).toBe(45);
  });
});
