import { describe, expect, it } from 'vitest';
import { advanceTo, apply, CONCEPTS, grimoireEntries, hasUnseen, initialState, type Concept, type GameState } from './engine';
import { acted, focusing } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { army, crafted, lastCell } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const FIRST = ['How it plays', 'The map', 'Bees and buildings', 'Orders', 'Ground and demons'] as const;

/** The pages listed. */
const listed = (state: GameState) => grimoireEntries(state).map((e) => e.concept);
const read = (state: GameState, ...pages: Concept[]) => acted(state, ...pages.map((concept) => ({ type: 'readEntry' as const, concept, at: 0 })));

describe('the Grimoire’s pages (spec 03, Grimoire; #677)', () => {
  it('begins with what the first screens show, every page unread', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(grimoireEntries(fresh)).toEqual(FIRST.map((concept) => ({ concept, seen: false })));
    expect(hasUnseen(fresh)).toBe(true);
  });

  it('marks a page read, and clears the dot once every one is', () => {
    const one = read(advanceTo(initialState(), 0), 'The map');
    expect(grimoireEntries(one).filter((e) => e.seen).map((e) => e.concept)).toEqual(['The map']);
    expect(hasUnseen(one)).toBe(true);
    expect(hasUnseen(read(one, ...FIRST.filter((p) => p !== 'The map')))).toBe(false);
  });

  it('refuses to read a page not yet listed, or one already read', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(apply(fresh, { type: 'readEntry', concept: 'Heroes', at: 0 })).toBe(fresh);
    const once = read(fresh, 'The map');
    expect(apply(once, { type: 'readEntry', concept: 'The map', at: 0 })).toBe(once);
  });

  it('lists the planets once a habit is made or a session begins', () => {
    const fresh = advanceTo(initialState(), 0);
    expect(listed(fresh)).not.toContain('Planets and habits');
    expect(listed(acted(fresh, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }))).toContain('Planets and habits');
    expect(listed(focusing(25))).toContain('Planets and habits');
    const ended = acted(advanceTo(focusing(25), 25 * MIN), { type: 'endFocus', at: 25 * MIN });
    expect(listed(ended)).toContain('Planets and habits');
  });

  it('lists combs and Works from the second a deposit is first held, and keeps the page once it is lost', () => {
    // The ground set by hand: 1,1 held, and beside it the shell's ×4 deposit 1,2 brought down to a hold of 1 at the end of a beeline of that one cell, which the soldiers take in the first second.
    const s = acted(advanceTo(army(crafted({ '1,1': { side: 'hive' }, '1,2': { hold: D(1) } }), 4), 0), { type: 'setBeeline', beeline: ['1,2'], at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(listed(s)).not.toContain('Combs and Works');
    const taken = advanceTo(s, 1000);
    expect(taken.map.cells['1,2']!.side).toBe('hive');
    expect(listed(taken)).toContain('Combs and Works');
    const lost = { ...taken, map: { ...taken.map, cells: { ...taken.map.cells, '1,2': { ...taken.map.cells['1,2']!, side: 'shell' as const } } } };
    expect(listed(lost)).toContain('Combs and Works');
  });

  it('lists each page with the hollow that brings its thing, and never takes one away', () => {
    // On each hollow, the pages it adds to those before it.
    const met = (s: GameState) => listed(advanceTo(s, 0));
    expect(met(initialState(5, 'lilith'))).toContain('Wax and unrest');
    expect(met(initialState(5, 'gamaliel'))).not.toContain('Pollen and abilities');
    expect(met(initialState(5, 'samael'))).toContain('Pollen and abilities');
    const fallen = fallAndSwarm(lastCell('propylaia'));
    expect(met(fallen)).toEqual(expect.arrayContaining(['Wax and unrest', 'The crossroads', 'The hollows']));
    expect(met(lastCell('propylaia'))).not.toContain('The crossroads');
    let had: readonly Concept[] = [];
    for (const at of ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion'] as const) {
      const now = met(climbedTo(at));
      for (const page of had) expect(now, `${page} on ${at}`).toContain(page);
      had = now;
    }
  });

  it('lists the pages in the Grimoire’s order', () => {
    const pages = listed(climbedTo('thagirion'));
    expect(pages).toEqual(CONCEPTS.filter((c) => pages.includes(c)));
  });
});
