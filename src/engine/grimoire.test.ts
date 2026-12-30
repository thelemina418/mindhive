import { describe, expect, it } from 'vitest';
import { advanceTo, apply, frontWord, grimoireEntries, hasUnseen, initialState, strikePlanOf, type GameState } from './engine';
import { acted, focusing } from './cadence.test-helper';

import { armed, army, crafted, trained } from './ground.test-helper';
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
      // A cell's level and its places are on the first map (#371).
      { concept: 'Cell', seen: false },
      { concept: 'Places', seen: false },
      { concept: 'Bee', seen: false },
      { concept: 'Caste', seen: false },
      { concept: 'Order', seen: false },
      { concept: 'Aim', seen: false },
      { concept: 'Front', seen: false },
      // A new game starts with 160 honey, and the buildings' rows, their training and their queue are in the panel from the first (spec 09).
      { concept: 'Honey', seen: false },
      { concept: 'Building', seen: false },
      { concept: 'Training', seen: false },
      { concept: 'Training queue', seen: false },
      { concept: 'Nursery', seen: false },
      { concept: 'Lodge', seen: false },
      { concept: 'Armoury', seen: false },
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
    const all = acted(read, ...(['Cell', 'Places', 'Bee', 'Caste', 'Order', 'Aim', 'Front', 'Honey', 'Building', 'Training', 'Training queue', 'Nursery', 'Lodge', 'Armoury', 'Shell', 'Demon', 'Propylaia'] as const).map((concept) => ({ type: 'readEntry' as const, concept, at: 0 })));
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
    expect(listed(acted(habited, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }))).toContain('Focus session');
  });

  /** What shows in play, read each minute of an untimed session from a new game on `seed`. */
  const SHOWS = {
    Stall: (s: GameState) => frontWord(s) === 'Stalled',
  };
  type Shown = keyof typeof SHOWS;

  /** The minute `concept` first shows and the minute its entry is first listed, playing `minutes` from a new game on `seed`; throws if the entry is ever unlisted. */
  function firstShown(concept: Shown, seed: number, minutes: number) {
    let s = acted(advanceTo(initialState(seed, 'lilith'), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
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

  it('lists Planet level from ☉’s first level', () => {
    // 50 minutes reach ☉'s level 1.
    expect(listed(focusing(50))).not.toContain('Planet level');
    const once = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    expect(listed(once)).toContain('Planet level');
  });

  it('lists Honey while honey is above zero, as a new game’s 160 is', () => {
    const fresh = advanceTo(initialState(0, 'lilith'), 0);
    expect(listed(fresh)).toContain('Honey');
    // None, and nothing raised: set by hand, since a new game starts with 160.
    expect(listed({ ...fresh, honey: ZERO })).not.toContain('Honey');
  });

  it('lists Deposit from the second one is first held', () => {
    // The ground set by hand: 1,1 held, and beside it the shell's ×4 deposit 1,2 brought down to a hold of 1 at the end of a beeline of that one cell, which the soldiers take in the first second.
    const s = acted(advanceTo(army(crafted({ '1,1': { side: 'hive' }, '1,2': { hold: D(1) } }), 4), 0), { type: 'setBeeline', beeline: ['1,2'], at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(listed(s)).not.toContain('Deposit');
    const taken = advanceTo(s, 1000);
    expect(taken.map.cells['1,2']!.side).toBe('hive');
    expect(listed(taken)).toContain('Deposit');
  });

  it('lists Stall from the minute the front first reads Stalled, and keeps it once the word changes', () => {
    // A new game has no soldiers: the front reads Stalled once nothing has changed hands for `frontWord.stalled`, 600 s, at minute 10.
    const { shows, listedAt } = firstShown('Stall', 0, 12);
    expect(shows).toBe(10);
    expect(listedAt).toBe(shows);
    // The cell the aim points at brought down to a hold of 0.01 by hand: the soldiers take it outright in the next second, the front reads Advancing, and Stall stays listed.
    // One soldier, and no more wanted: it beats no cell of the shell's, so nothing changes hands till then.
    const stalled = advanceTo(acted(advanceTo(army(initialState(0, 'lilith'), 1), 0), { type: 'setWant', caste: 'soldiers', want: 1, at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 12 * MIN);
    const key = strikePlanOf(stalled).lead;
    const weak = { ...stalled, map: { ...stalled.map, cells: { ...stalled.map.cells, [key!]: { ...stalled.map.cells[key!]!, hold: D(0.01) } } } };
    const gained = advanceTo(weak, 12 * MIN + 1000);
    expect(frontWord(gained)).toBe('Advancing');
    expect(listed(gained)).toContain('Stall');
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

  it('keeps the entries in the Grimoire’s order', () => {
    // Lilith's court with the Armoury's Queen power, its soldiers and a nursery's nurses, and its ×4 deposit 1,2 a step from the hive, struck down to a hold of 1: a session takes it, and a breather is taken after.
    const start = trained(army(armed(crafted({ '1,1': { side: 'hive' }, '1,2': { hold: D(1) } })), 4), { nurses: 2 });
    const begun = acted(advanceTo({ ...start, heroes: initialState(0).heroes }, 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'setBeeline', beeline: ['1,2'], at: 0 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 60, at: 0 });
    const ended = acted(advanceTo(advanceTo(begun, 1000), 60 * MIN), { type: 'endFocus', at: 60 * MIN }, { type: 'dismiss', at: 60 * MIN }, { type: 'takeBreather', at: 60 * MIN });
    expect(listed(ended)).toEqual(['Opening', 'Heart', 'Cell', 'Places', 'Bee', 'Caste', 'Order', 'Aim', 'Beeline', 'Front', 'Deposit', 'Honey', 'Building', 'Training', 'Training queue', 'Nursery', 'Lodge', 'Armoury', 'Chandlery', 'Comb', 'Nurse', 'Free level', 'Wax', 'Surge', 'Husk', 'Shell', 'Demon', 'Propylaia', 'Lilith', 'Reliquary', 'Focus session', 'Breather', 'Habit', 'Planet level']);
  });
});
