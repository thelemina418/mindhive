import { describe, expect, it } from 'vitest';
import { advance, grimoireEntries, permits, virtueLine, virtueRank, virtueReadout, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { climbedTo, defeatsBelow, fallAndSwarm } from './climb.test-helper';

const H = 3600;

/** `habited()` with every shell below `place` fallen once and `planetTime` credited: hours and climbs play reaches only over days. */
const climbed = (place: number, planetTime: GameState['planetTime'] = {}): GameState => {
  const s = habited();
  return { ...s, planetTime, ladder: { ...s.ladder, defeats: defeatsBelow(place) } };
};

/** `s` with one session on `habit` of `hours` in its history, as play keeps it. */
const withSession = (s: GameState, habit: string | null, planet: 'Sun' | 'Moon', hours: number): GameState => ({
  ...s,
  history: [...s.history, { kind: 'session', at: 0, habit, planet, credited: hours * H }],
});

describe('a virtue (spec 06, The spheres\' virtues)', () => {
  it('is granted at rank 1 by its shell\'s first defeat, and not before', () => {
    expect(virtueRank(climbed(1), 'somnium')).toBe(0);
    expect(virtueRank(climbed(2), 'somnium')).toBe(1);
    const tree = virtueReadout(climbed(1), 'somnium');
    expect(virtueLine(tree)).toBe('Yesod · Somnium · opens when Gamaliel falls');
  });

  it('deepens a rank at its planet\'s levels 3, 6 and 9, and planet time from before the defeat counts', () => {
    // ♂ at 3h is level 3; at 12h level 6.
    expect(virtueRank(climbed(5, { Mars: 12 * H }), 'fortitudo')).toBe(0);
    expect(virtueRank(climbed(6, { Mars: 2.9 * H }), 'fortitudo')).toBe(1);
    expect(virtueRank(climbed(6, { Mars: 3 * H }), 'fortitudo')).toBe(2);
    expect(virtueRank(climbed(6, { Mars: 12 * H }), 'fortitudo')).toBe(3);
    expect(virtueLine(virtueReadout(climbed(6, { Mars: 3 * H }), 'fortitudo'))).toBe('Geburah · Fortitudo · 6 soldiers an edge · the next at ♂ 6');
  });

  it('appears in the Grimoire with the first, Regnum at Lilith\'s fall', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Virtue');
    expect(has(climbed(0))).toBe(false);
    expect(has(climbed(1))).toBe(true);
  });

  it('comes with the fall in play, and the swarm after keeps it', () => {
    const before = { ...climbedTo('ghagsheblah'), planetTime: { Jupiter: 5 * H } };
    expect(virtueRank(before, 'largitas')).toBe(0);
    const after = fallAndSwarm(before);
    expect(after.ladder.shell).not.toBe('ghagsheblah');
    expect(virtueRank(after, 'largitas')).toBe(2);
  });

  it('Somnium tops out at rank 7', () => {
    expect(virtueRank(climbed(2, { Moon: 500 * H }), 'somnium')).toBe(7);
    expect(virtueReadout(climbed(2, { Moon: 500 * H }), 'somnium').next).toBeNull();
  });

  it('Regnum gives a starting cell for each milestone of all credited focus, at least 1', () => {
    expect(virtueRank(climbed(1, { Sun: 4 * H }), 'regnum')).toBe(1);
    expect(virtueRank(climbed(1, { Sun: 30 * H }), 'regnum')).toBe(2);
    expect(virtueLine(virtueReadout(climbed(1, { Sun: 30 * H }), 'regnum'))).toBe('Malkuth · Regnum · 2 starting cells · the next at 50h');
    expect(virtueRank(climbed(1, { Sun: 400 * H }), 'regnum')).toBe(6);
  });

  it('Claritas deepens on the time on ☉\'s own habit, not on ☉\'s level', () => {
    const s = climbed(5, { Sun: 200 * H });
    expect(virtueRank(s, 'claritas')).toBe(1);
    // A session with no habit is credited to ☉ but is no habit's time.
    expect(virtueRank(withSession(s, null, 'Sun', 50), 'claritas')).toBe(1);
    const sunny = withSession(s, 'h1', 'Sun', 3);
    expect(virtueRank(sunny, 'claritas')).toBe(2);
    expect(virtueLine(virtueReadout(sunny, 'claritas'))).toBe('Tiphareth · Claritas · no warmth lost across 2 cells from the Heart · the next at 12h on ☉\'s habit');
    expect(virtueRank(withSession(s, 'h1', 'Moon', 3), 'claritas')).toBe(1);
  });
});

describe('Somnium\'s pick (spec 06, The spheres\' virtues)', () => {
  it('is refused until Somnium is held, then takes as many blessings as its rank, in tending', () => {
    expect(permits(climbed(1), { type: 'pickBlessing', planet: 'Mars', picked: true })).toEqual({ refused: true });
    const s = climbed(2, { Moon: 3 * H });
    const two = acted(s, { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 }, { type: 'pickBlessing', planet: 'Sun', picked: true, at: 0 });
    expect(two.somnium).toEqual(['Mars', 'Sun']);
    expect(permits(two, { type: 'pickBlessing', planet: 'Venus', picked: true })).toEqual({ refused: true });
    const aside = acted(two, { type: 'pickBlessing', planet: 'Mars', picked: false, at: 0 });
    expect(aside.somnium).toEqual(['Sun']);
    const focus = acted(aside, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    expect(permits(focus, { type: 'pickBlessing', planet: 'Venus', picked: true })).toEqual({ waits: 'focus' });
  });

  it('holds through a swarm and the attempts after', () => {
    const s = acted(climbed(2), { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 });
    expect(advance(s, 3600, 'tending').somnium).toEqual(['Mars']);
  });
});
