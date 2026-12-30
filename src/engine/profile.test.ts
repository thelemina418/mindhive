/** The profile (spec 10, The profile card; #690): which looks are had, and that only those go on. */
import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { apply, givenBy, GROUNDS, initialState, keepingFocus, mayWear, NAME_ROOM, NO_PROFILE, permits, POSES, SKINS, WEARS, type GameState, type NamedShellId, type Profile } from './engine';

const freed = (...shells: NamedShellId[]): GameState => {
  const s = initialState(5);
  return { ...s, ladder: { ...s.ladder, defeats: shells.map((shell) => ({ shell, vow: 0, credited: 0 })) } };
};
const set = (s: GameState, change: Partial<Profile>) => apply(s, { type: 'setProfile', change, at: 0 });

describe('the profile (#690)', () => {
  it('has a few looks from the start, and each other from the hollow that gives it', () => {
    const had = (s: GameState) => ({
      skin: SKINS.filter((l) => mayWear(s, 'skin', l)),
      pose: POSES.filter((l) => mayWear(s, 'pose', l)),
      wears: WEARS.filter((l) => mayWear(s, 'wears', l)),
      ground: GROUNDS.filter((l) => mayWear(s, 'ground', l)),
    });
    expect(had(freed())).toEqual({ skin: ['ink'], pose: ['calm', 'tasting'], wears: ['none', 'leaves'], ground: ['honey'] });
    expect(had(freed('propylaia', 'lilith', 'gamaliel'))).toEqual({ skin: ['ink'], pose: ['calm', 'tasting', 'asleep'], wears: ['none', 'leaves', 'bee', 'moon'], ground: ['honey', 'oak', 'propylaia', 'lilith', 'gamaliel'] });
    expect([givenBy('skin', 'white'), givenBy('skin', 'gold'), givenBy('skin', 'ink')]).toEqual(['thagirion', 'thaumiel', null]);
  });

  it('puts on a look that is had, and refuses one that isn’t, whatever else the change holds', () => {
    const s = freed('propylaia');
    expect(set(s, { wears: 'bee', ground: 'oak', name: 'Mira' }).profile).toEqual({ ...NO_PROFILE, wears: 'bee', ground: 'oak', name: 'Mira' });
    expect(permits(s, { type: 'setProfile', change: { wears: 'crown' } })).not.toBe(true);
    expect(set(s, { name: 'Mira', skin: 'gold' }).profile).toEqual(NO_PROFILE);
  });

  it('refuses a name longer than the card has room for', () => {
    expect(set(freed(), { name: 'a'.repeat(NAME_ROOM) }).profile.name).toHaveLength(NAME_ROOM);
    expect(set(freed(), { name: 'a'.repeat(NAME_ROOM + 1) }).profile.name).toBe('');
  });

  it('may be changed in a session, and touches nothing else', () => {
    const s = acted(freed(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(set(s, { hours: false })).toEqual({ ...s, profile: { ...NO_PROFILE, hours: false } });
  });

  it('stays, looks and all, in a game started over with the focus kept', () => {
    const s = set(freed('propylaia'), { wears: 'bee', name: 'Mira' });
    const again = keepingFocus(s, initialState(6));
    expect(again.profile).toEqual(s.profile);
    // Its hollow has yet to be freed again, but what is on stays on, and the rest may change around it.
    expect(set(again, { pose: 'tasting' }).profile).toEqual({ ...s.profile, pose: 'tasting' });
  });
});
