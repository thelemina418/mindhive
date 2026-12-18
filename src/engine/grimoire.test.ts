import { describe, expect, it } from 'vitest';
import { advanceTo, apply, frontWord, grimoireEntries, hasUnseen, initialState, type GameState } from './engine';
import { acted, focusing } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import { gt, ZERO } from './num';

const MIN = 60_000;

/** The titles of the entries listed. */
const listed = (state: GameState) => grimoireEntries(state).map((e) => e.concept);

describe('the Grimoire’s entries (spec 03, Grimoire)', () => {
  it('opens with the Opening, then what the first screen shows, every one unseen but the Opening', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(grimoireEntries(fresh)).toEqual([
      { concept: 'Opening', seen: true },
      { concept: 'Heart', seen: false },
      { concept: 'Bee', seen: false },
      { concept: 'Caste', seen: false },
      { concept: 'Order', seen: false },
      { concept: 'Push', seen: false },
      { concept: 'Front', seen: false },
      { concept: 'Shell', seen: false },
      { concept: 'Propylaia', seen: false },
    ]);
    expect(hasUnseen(fresh)).toBe(true);
  });

  it('marks an entry seen when read, and clears the dot once every one is', () => {
    const fresh = advanceTo(initialState(), 0);
    const read = acted(fresh, { type: 'readEntry', concept: 'Heart', at: 0 });
    expect(grimoireEntries(read).find((e) => e.concept === 'Heart')!.seen).toBe(true);
    expect(hasUnseen(read)).toBe(true);
    const all = acted(read, ...(['Bee', 'Caste', 'Order', 'Push', 'Front', 'Shell', 'Propylaia'] as const).map((concept) => ({ type: 'readEntry' as const, concept, at: 0 })));
    expect(hasUnseen(all)).toBe(false);
  });

  it('refuses to read an entry not yet listed, or one already read', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(apply(fresh, { type: 'readEntry', concept: 'Honey', at: 0 })).toBe(fresh);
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
    Honey: (s: GameState) => gt(s.honey, ZERO),
    Deposit: (s: GameState) => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1),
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

  it('lists Honey from the minute honey is first above zero', () => {
    const { shows, listedAt } = firstShown('Honey', 0, 5);
    expect(shows).toBe(1);
    expect(listedAt).toBe(shows);
  });

  it('lists Deposit from the minute one is first held', () => {
    // On seed 4 the hive takes its first deposit 21 minutes in.
    const { shows, listedAt } = firstShown('Deposit', 4, 30);
    expect(shows).toBe(21);
    expect(listedAt).toBe(shows);
  });

  it('lists Stall from the minute the front first reads Stalled, and keeps it once the word changes', () => {
    // On seed 0, in 180-minute sessions, the front first stalls 253 minutes in (73 into the second), on
    // Lilith's formation, and reads Advancing again at 264. A stingers level is bought after the third session besides.
    let s = advanceTo(initialState(0, 'lilith'), 0);
    let shows: number | null = null;
    let listedAt: number | null = null;
    let hidden = false;
    for (let session = 0; session < 4; session++) {
      const from = session * 180;
      s = acted(s, { type: 'beginFocus', habit: null, minutes: 180, at: from * MIN });
      for (let m = from + 1; m <= from + 180; m++) {
        s = advanceTo(s, m * MIN);
        if (SHOWS.Stall(s)) shows ??= m;
        else if (shows !== null) hidden = true;
        if (listed(s).includes('Stall')) listedAt ??= m;
        else if (listedAt !== null) throw new Error(`Stall unlisted at ${m}`);
      }
      const end = (from + 180) * MIN;
      s = acted(s, { type: 'dismiss', at: end });
      if (session === 2) s = acted(s, { type: 'buyLevel', kind: 'stingers', at: end });
    }
    expect(shows).toBe(253);
    expect(listedAt).toBe(shows);
    expect(hidden).toBe(true);
  });

  it('lists Breather once one is taken', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(listed(ended)).not.toContain('Breather');
    expect(listed(acted(ended, { type: 'takeBreather', at: 50 * MIN }))).toContain('Breather');
  });

  it('lists Strength and Stingers once the first level can be bought, and keeps them once one is', () => {
    // 25 minutes save about 1 420 honey, 26 about 1 510: the first stingers level costs 1 500 (#321).
    expect(listed(saved(25))).not.toContain('Strength');
    const rich = saved(26);
    expect(listed(rich)).toEqual(expect.arrayContaining(['Strength', 'Stingers']));
    const bought = acted(rich, { type: 'buyLevel', kind: 'stingers', at: 26 * MIN });
    expect(bought.honey.toNumber()).toBeLessThan(1500);
    expect(listed(bought)).toEqual(expect.arrayContaining(['Strength', 'Stingers']));
  });

  it('lists Brood and Wax with the strength panel', () => {
    expect(listed(saved(25))).not.toContain('Brood');
    expect(listed(saved(25))).not.toContain('Wax');
    expect(listed(saved(26))).toEqual(expect.arrayContaining(['Brood', 'Wax']));
  });

  it('keeps the entries in the Grimoire’s order', () => {
    // On seed 4, three 180-minute sessions: the front stalls 253 minutes in.
    let s = acted(advanceTo(initialState(4, 'lilith'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    for (let session = 0; session < 3; session++) {
      const at = (session + 1) * 180 * MIN;
      s = acted(advanceTo(acted(s, { type: 'beginFocus', habit: 'h1', minutes: 180, at: session * 180 * MIN }), at), { type: 'dismiss', at });
    }
    const ended = acted(s, { type: 'takeBreather', at: 540 * MIN });
    expect(listed(ended)).toEqual(['Opening', 'Heart', 'Bee', 'Caste', 'Order', 'Push', 'Front', 'Stall', 'Deposit', 'Honey', 'Building', 'Comb', 'Fort', 'Placement', 'Site', 'Deployment', 'Allowance', 'Strength', 'Brood', 'Stingers', 'Wax', 'Shell', 'Propylaia', 'Lilith', 'Focus session', 'Breather', 'Habit', 'Planet level', 'Blessing']);
  });
});
