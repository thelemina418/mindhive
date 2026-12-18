import { describe, expect, it } from 'vitest';
import { advanceTo, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { buildList, markSites, tend } from './cycle';
import { siteFor } from './sites';

/** `state`, in tending, with ♂ credited `hours`: hours play could reach, spread to keep the test fast. */
const mars = (hours: number, state: GameState = advanceTo(habited(), 0)): GameState => ({ ...state, planetTime: { ...state.planetTime, Mars: hours * 3600 } });

/** `state`, in tending, with ♀ credited `hours` and ♂ past the spur's level. */
const venus = (hours: number, state: GameState = mars(0.5)): GameState => ({ ...state, planetTime: { ...state.planetTime, Venus: hours * 3600 } });

describe('the plain player’s list (spec 04, Placement and sites, The plain player; spec 07, The kinds)', () => {
  it('keeps comb · fort · comb before ♂ grants the spur', () => {
    expect(buildList(mars(0.4))).toEqual(['comb', 'fort', 'comb']);
  });

  it('puts the spur after its first comb once ♂ grants it, and the nectary before the spur once ♀ does', () => {
    expect(buildList(mars(0.5))).toEqual(['comb', 'spur', 'fort', 'comb']);
    expect(buildList(venus(1.4))).toEqual(['comb', 'spur', 'fort', 'comb']);
    expect(buildList(venus(1.5))).toEqual(['comb', 'nectary', 'spur', 'fort', 'comb']);
  });

  it('passes over the fort under Unwalled', () => {
    expect(buildList({ ...mars(0), vows: ['unwalled'] })).toEqual(['comb', 'comb']);
  });
});

describe('the plain player’s sites (spec 04, Placement and sites, The plain player)', () => {
  it('marks its list’s next kinds at the cells their rules choose on held ground, as far as the allowance’s free points go', () => {
    const s = advanceTo(habited(), 0);
    const marked = markSites(s, 0);
    // A comb (1 point) and a fort (2): the third kind, a comb, finds no point free. A new game's
    // 160 honey covers the comb (150 on Lilith), which stands at once; the fort (400) is marked.
    expect(Object.values(marked.buildings)).toEqual(['comb']);
    expect(Object.values(marked.sites)).toEqual(['fort']);
    const comb = Object.keys(marked.buildings)[0]!;
    expect(siteFor({ ...s, sites: { [comb]: 'comb' } }, 'fort')).toBe(Object.keys(marked.sites)[0]);
    expect(markSites(marked, 0)).toBe(marked);
  });

  it('places what the honey covers standing at once, and goes on through its list as points free up', () => {
    // 50 minutes saved, 12 750 honey: the comb and the fort stand at once; a point bought frees one for the third, a comb.
    const s = saved();
    const marked = markSites(s, s.clock!);
    expect(Object.values(marked.buildings).sort()).toEqual(['comb', 'fort']);
    expect(marked.sites).toEqual({});
    const more = markSites({ ...marked, strength: { ...marked.strength, points: 1 } }, s.clock!);
    expect(Object.values(more.buildings).sort()).toEqual(['comb', 'comb', 'fort']);
  });
});

/** `state`, in tending, with ♃ credited `hours`. */
const jupiter = (hours: number, state: GameState = advanceTo(habited(), 0)): GameState => ({ ...state, planetTime: { ...state.planetTime, Jupiter: hours * 3600 } });

describe('the plain player’s tending keeps the caste mix (spec 04, The tended hive, The plain player)', () => {
  it('keeps the orders an attempt starts with, ♃ granting or not', () => {
    // ♃ no longer grants nurses (#340): its level 3 grants an allowance point instead.
    for (const hours of [0, 2.9, 3]) {
      const s = jupiter(hours);
      expect(tend(s, 0).state.orders).toEqual(s.orders);
    }
  });

  it('leaves a caste mix the player set as it is', () => {
    const s = acted(jupiter(3), { type: 'setCastes', soldiers: 60, at: 0 });
    expect(tend(s, 0).state).toBe(s);
  });
});
