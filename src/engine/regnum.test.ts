import { describe, expect, it } from 'vitest';
import { unrest, frontWalls, grimoireEntries, initialState, regnumLine, regnumRank, type GameState } from './engine';
import { habited } from './cadence.test-helper';
import { climbedTo, defeatsBelow, fallAndSwarm } from './climb.test-helper';
import { held } from './ground.test-helper';

const H = 3600;

/** `habited()` with every shell below `place` fallen once and `planetTime` credited: hours and climbs play reaches only over days. */
const climbed = (place: number, planetTime: GameState['planetTime'] = {}): GameState => {
  const s = habited();
  return { ...s, planetTime, ladder: { ...s.ladder, defeats: defeatsBelow(place) } };
};

describe('Regnum (spec 06, Virtues)', () => {
  it('is granted at rank 1 by Lilith’s first defeat, and not before', () => {
    expect(regnumRank(climbed(0, { Sun: 400 * H }))).toBe(0);
    expect(regnumLine(climbed(0))).toBe('Malkuth · Regnum · opens when Lilith is banished');
    expect(regnumRank(climbed(1))).toBe(1);
  });

  it('gives a starting cell for each milestone of all credited focus, at least 1, counting time from before the defeat', () => {
    expect(regnumRank(climbed(1, { Sun: 4 * H }))).toBe(1);
    expect(regnumLine(climbed(1, { Sun: 4 * H }))).toMatch(/^Malkuth · Regnum · 1 starting cell · the next at /);
    expect(regnumRank(climbed(1, { Sun: 30 * H }))).toBe(2);
    expect(regnumLine(climbed(1, { Sun: 30 * H }))).toBe('Malkuth · Regnum · 2 starting cells · the next at 50h');
    expect(regnumRank(climbed(1, { Sun: 400 * H }))).toBe(6);
  });

  it('comes with the fall in play, and the swarm after keeps it', () => {
    const before = climbedTo('lilith');
    expect(regnumRank(before)).toBe(0);
    const after = fallAndSwarm(before);
    expect(after.ladder.shell).toBe('gamaliel');
    expect(regnumRank(after)).toBe(1);
  });

  it('brings Virtue into the Grimoire at Lilith’s fall', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Virtue');
    expect(has(climbed(0))).toBe(false);
    expect(has(climbed(1))).toBe(true);
  });

  it('begins each attempt holding one more of the shell’s shallowest ground for each milestone, with a cell just taken’s one wall, and raises no unrest', () => {
    const fresh = initialState(5, 'gamaliel');
    const start = held(fresh).length;
    // Read a minute in, before the shell's first surge is due.
    const begun = (s: GameState) => fallAndSwarm(s, 0, 60_000);
    const after = begun(climbedTo('lilith'));
    expect(after.ladder.shell).toBe('gamaliel');
    expect(held(after).length).toBe(start + 1);
    const extra = held(after).filter((k) => !held(fresh).includes(k));
    expect(extra.every((k) => after.map.cells[k]!.yield === 1)).toBe(true);
    expect(unrest(after)).toBe(0);
    expect(frontWalls(after).find((w) => w.key === extra[0])).toMatchObject({ full: 1, part: null });
    // 30 credited hours: two milestones, two cells.
    const more = begun({ ...climbedTo('lilith'), planetTime: { Sun: 30 * H } });
    expect(held(more).length).toBe(start + 2);
    expect(unrest(more)).toBe(0);
  });
});
