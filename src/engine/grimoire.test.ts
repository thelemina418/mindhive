import { describe, expect, it } from 'vitest';
import { advanceTo, apply, frontWord, grimoireEntries, hasUnseen, initialState, strikePlanOf, type GameState } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';

import { crafted } from './ground.test-helper';
import { D, ZERO } from './num';

const MIN = 60_000;

/** The titles of the entries listed. */
const listed = (state: GameState) => grimoireEntries(state).map((e) => e.concept);

describe('the Grimoire’s entries (spec 03, Grimoire)', () => {
  it('opens with the Opening, then what the first screen shows, every one unseen but the Opening', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(grimoireEntries(fresh)).toEqual([
      { concept: 'Opening', seen: true },
      { concept: 'Heart', seen: false },
      // A cell's level and the warmth written on the front are on the first map (#371).
      { concept: 'Cell', seen: false },
      { concept: 'Warmth', seen: false },
      { concept: 'Bee', seen: false },
      { concept: 'Caste', seen: false },
      { concept: 'Order', seen: false },
      { concept: 'Aim', seen: false },
      { concept: 'Front', seen: false },
      // A new game's 160 honey and its point to place show the honey and the buildings panel.
      { concept: 'Honey', seen: false },
      { concept: 'Building', seen: false },
      { concept: 'Nursery', seen: false },
      { concept: 'Lodge', seen: false },
      { concept: 'Armoury', seen: false },
      { concept: 'Comb', seen: false },
      { concept: 'Placement', seen: false },
      { concept: 'Site', seen: false },
      { concept: 'Deployment', seen: false },
      { concept: 'Propolis', seen: false },
      // And a strength level (#343): the strength panel and its entries.
      { concept: 'Strength', seen: false },
      { concept: 'Foragers', seen: false },
      { concept: 'Craft', seen: false },
      { concept: 'Brood', seen: false },
      { concept: 'Stingers', seen: false },
      { concept: 'Shell', seen: false },
      // Propylaia's formation stands demons, seen from the first tending.
      { concept: 'Demon', seen: false },
      { concept: 'Propylaia', seen: false },
    ]);
    expect(hasUnseen(fresh)).toBe(true);
  });

  it('marks an entry seen when read, and clears the dot once every one is', () => {
    const fresh = advanceTo(initialState(), 0);
    const read = acted(fresh, { type: 'readEntry', concept: 'Heart', at: 0 });
    expect(grimoireEntries(read).find((e) => e.concept === 'Heart')!.seen).toBe(true);
    expect(hasUnseen(read)).toBe(true);
    const all = acted(read, ...(['Cell', 'Warmth', 'Bee', 'Caste', 'Order', 'Aim', 'Front', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Propolis', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Shell', 'Demon', 'Propylaia'] as const).map((concept) => ({ type: 'readEntry' as const, concept, at: 0 })));
    expect(hasUnseen(all)).toBe(false);
  });

  it('refuses to read an entry not yet listed, or one already read', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(apply(fresh, { type: 'readEntry', concept: 'Deposit', at: 0 })).toBe(fresh);
    const read = acted(fresh, { type: 'readEntry', concept: 'Heart', at: 0 });
    expect(apply(read, { type: 'readEntry', concept: 'Heart', at: 0 })).toBe(read);
  });

  it('lists Habit once a habit is made, and Focus session once one begins', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(listed(fresh)).not.toContain('Habit');
    const habited = acted(fresh, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(listed(habited)).toContain('Habit');
    expect(listed(habited)).not.toContain('Focus session');
    expect(listed(acted(habited, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }))).toContain('Focus session');
  });

  /** What shows in play, read each minute of an untimed session from a new game on `seed`. */
  const SHOWS = {
    Stall: (s: GameState) => frontWord(s) === 'Stalled',
  };
  type Shown = keyof typeof SHOWS;

  /** The minute `concept` first shows and the minute its entry is first listed, playing `minutes` from a new game on `seed`; throws if the entry is ever unlisted. */
  function firstShown(concept: Shown, seed: number, minutes: number) {
    let s = acted(advanceTo(initialState(seed, 'lilith'), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    let shows: number | null = null;
    let listedAt: number | null = null;
    let hidden = false;
    for (let m = 1; m <= minutes; m++) {
      s = advanceTo(s, m * MIN);
      if (SHOWS[concept](s)) shows ??= m;
      else if (shows !== null) hidden = true;
      if (listed(s).includes(concept)) listedAt ??= m;
      else if (listedAt !== null) throw new Error(`${concept} unlisted at ${m}`);
    }
    return { shows, listedAt, hidden };
  }

  it('lists Planet level and Blessing once a planet first grants an option, not at ☉’s first level', () => {
    // 50 minutes reach ☉'s level 1; its level 3, at 5.5 hours, grants the first option. Planet time spread: hours of play are slow to reach.
    const once = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(listed(once)).not.toContain('Planet level');
    expect(listed(once)).not.toContain('Blessing');
    expect(listed({ ...once, planetTime: { Sun: 5.5 * 3600 } })).toContain('Planet level');
    expect(listed({ ...once, planetTime: { Sun: 5.5 * 3600 } })).toContain('Blessing');
  });

  it('lists Honey while honey is above zero, as a new game’s 160 is', () => {
    const fresh = advanceTo(initialState(0, 'lilith'), 0);
    expect(listed(fresh)).toContain('Honey');
    // None, and nothing ever deployed or standing: set by hand, since a new game starts with 160.
    expect(listed({ ...fresh, honey: ZERO })).not.toContain('Honey');
  });

  it('lists Deposit from the second one is first held', () => {
    // The ground set by hand: 1,1 held, and beside it her ×4 deposit 1,2 brought down to a hold of 1 at the end of a beeline of that one cell, which the soldiers take in the first second.
    const s = acted(advanceTo(crafted({ '1,1': { side: 'hive' }, '1,2': { hold: D(1) } }), 0), { type: 'setBeeline', beeline: ['1,2'], at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(listed(s)).not.toContain('Deposit');
    const taken = advanceTo(s, 1000);
    expect(taken.map.cells['1,2']!.side).toBe('hive');
    expect(listed(taken)).toContain('Deposit');
  });

  it('lists Stall from the minute the front first reads Stalled, and keeps it once the word changes', () => {
    // A new game takes no ground on Lilith (#340): the front reads Stalled once nothing has changed hands for `frontWord.stalled`, 600 s, at minute 10.
    const { shows, listedAt } = firstShown('Stall', 0, 12);
    expect(shows).toBe(10);
    expect(listedAt).toBe(shows);
    // The cell the aim points at brought down to a hold of 0.01 by hand: the soldiers take it outright in the next second, the front reads Advancing, and Stall stays listed.
    const stalled = advanceTo(acted(advanceTo(initialState(0, 'lilith'), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 12 * MIN);
    const key = strikePlanOf(stalled).lead;
    const weak = { ...stalled, map: { ...stalled.map, cells: { ...stalled.map.cells, [key!]: { ...stalled.map.cells[key!]!, hold: D(0.01) } } } };
    const gained = advanceTo(weak, 12 * MIN + 1000);
    expect(frontWord(gained)).toBe('Advancing');
    expect(listed(gained)).toContain('Stall');
  });

  it('lists Harry from the first second soldiers harry, and keeps it once the front has room for them again (#371)', () => {
    // Every bee a soldier: more than Propylaia's first edges have room for, so the rest harry.
    let s = acted(advanceTo(initialState(5), 0), { type: 'setCastes', soldiers: 100, at: 0 }, { type: 'setOnlyUsable', onlyUsable: false, at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(listed(s)).not.toContain('Harry');
    let first: number | null = null;
    for (let m = 1; m <= 120 && first === null; m++) {
      s = advanceTo(s, m * MIN);
      if (s.hive.tally.harried > 0) first = m;
      expect(listed(s).includes('Harry'), `minute ${m}`).toBe(s.hive.tally.harried > 0);
    }
    expect(first).not.toBeNull();
    // With no soldier ordered, none harries: the entry stays.
    s = acted(advanceTo(acted(s, { type: 'endFocus', at: first! * MIN }, { type: 'dismiss', at: first! * MIN }), first! * MIN), { type: 'setCastes', soldiers: 0, at: first! * MIN });
    expect(strikePlanOf(s).harriers).toBe(0);
    expect(listed(s)).toContain('Harry');
  });

  it('lists Demon on a shell whose formation stands demons, and keeps it on one that stands none once such a shell has opened (#371)', () => {
    expect(listed(advanceTo(initialState(5), 0))).toContain('Demon');
    expect(listed(advanceTo(initialState(5, 'lilith'), 0))).toContain('Demon');
    // Gamaliel places none; Propylaia, open from the start, does.
    expect(listed(advanceTo(initialState(5, 'gamaliel'), 0))).toContain('Demon');
  });

  it('lists Breather once one is taken', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(listed(ended)).not.toContain('Breather');
    expect(listed(acted(ended, { type: 'takeBreather', at: 50 * MIN }))).toContain('Breather');
  });

  it('lists Strength and its four kinds from the first screen, whose 160 honey covers a level, and keeps them once it covers none (#343)', () => {
    const fresh = advanceTo(initialState(0, 'lilith'), 0);
    expect(listed(fresh)).toEqual(expect.arrayContaining(['Strength', 'Foragers', 'Craft', 'Brood', 'Stingers']));
    const spent = acted(habited(), { type: 'buyLevel', kind: 'stingers', levels: 'all', at: 0 });
    expect(spent.honey.toNumber()).toBeLessThan(132);
    expect(listed(spent)).toEqual(expect.arrayContaining(['Strength', 'Foragers', 'Craft', 'Brood', 'Stingers']));
    // Lilith sends husks: wax processing is a fifth kind there (#344), and her wax and husks are listed from the first screen.
    expect(listed(spent)).toEqual(expect.arrayContaining(['Wax processing', 'Wax', 'Husk']));
    expect(listed(advanceTo(initialState(0), 0))).not.toContain('Wax');
  });

  it('keeps the entries in the Grimoire’s order', () => {
    // On seed 4, three 180-minute sessions: Lilith as played (#344) gives ground from the first, so the front never stalls, her deposits are held, soldiers the front has no room for harry, and a reliquary taken pays her jelly.
    let s = acted(advanceTo(initialState(4, 'lilith'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    for (let session = 0; session < 3; session++) {
      const at = (session + 1) * 180 * MIN;
      s = acted(advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 180, at: session * 180 * MIN }), at), { type: 'dismiss', at });
    }
    const ended = acted(s, { type: 'takeBreather', at: 540 * MIN });
    expect(listed(ended)).toEqual(['Opening', 'Heart', 'Cell', 'Warmth', 'Bee', 'Caste', 'Order', 'Aim', 'Front', 'Harry', 'Deposit', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Chandlery', 'Comb', 'Placement', 'Site', 'Deployment', 'Propolis', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Wax processing', 'Wax', 'Husk', 'Shell', 'Demon', 'Propylaia', 'Lilith', 'Royal jelly', 'Reliquary', 'Focus session', 'Breather', 'Habit', 'Planet level', 'Blessing', 'Talisman']);
  });
});
