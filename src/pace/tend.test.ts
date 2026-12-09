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
    // A comb (1 point) and a fort (2): the third kind, a comb, finds no point free.
    expect(Object.values(marked.sites).sort()).toEqual(['comb', 'fort']);
    expect(marked.buildings).toEqual({});
    const comb = Object.keys(marked.sites).find((k) => marked.sites[k] === 'comb')!;
    expect(siteFor({ ...s, sites: { [comb]: 'comb' } }, 'fort')).toBe(Object.keys(marked.sites).find((k) => marked.sites[k] === 'fort'));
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

describe('the plain player’s tending with the nurse (spec 07, The kinds and the caste)', () => {
  it('keeps no nurses before ♃ grants the caste', () => {
    expect(tend(jupiter(2.9), 0).state.orders.nurses).toBe(0);
  });

  it('sets the nurse share to 10% in the tending after, the soldiers’ share as it was', () => {
    expect(tend(jupiter(3), 0).state.orders).toMatchObject({ soldiers: 35, nurses: 10 });
  });

  it('leaves a nurse share already set as it is', () => {
    const s = acted(jupiter(3), { type: 'setNurses', nurses: 20, at: 0 });
    expect(tend(s, 0).state).toBe(s);
  });
});
