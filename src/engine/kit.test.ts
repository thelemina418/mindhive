import { describe, expect, it } from 'vitest';
import { advanceTo, apply, depthOf, HEART, kitReadout, permits, queenReadout, shellOf, startingPropolis, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const AT = 15 * MIN;

/** Every planet but ♂ far up its levels: the planets' propolis, 7 beside the base 1, and ♀'s nectary. */
const LEVELLED = { Sun: 1e7, Moon: 1e7, Mercury: 1e7, Venus: 1e7, Jupiter: 1e7, Saturn: 1e7 };

/** Lilith a cell from falling, with the planets levelled (`LEVELLED`) and 1000 jelly. */
const before = (): GameState => ({ ...advanceTo(lastCell(), 0), planetTime: LEVELLED, jelly: D(1000) });

/** `s`'s shell fallen in a 15-minute untimed session, the hive swarming by itself to Gamaliel, its report dismissed. */
const swarmed = (s: GameState): GameState => {
  const begun = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/** The kinds standing (or marked as sites, with `sites`) on `s`, by the depth of their cell. */
const landed = (s: GameState, where: 'buildings' | 'sites' = 'buildings') => Object.entries(s[where]).map(([key, kind]) => [kind, depthOf(shellOf(s), key)]);

describe('the kit (spec 06, Between shells)', () => {
  it('is set on the Tree in any tending, an ordered list of kinds, paid from the next attempt’s starting propolis', () => {
    const s = before();
    expect(startingPropolis(s)).toBe(8);
    const set = acted(s, { type: 'setKit', kinds: ['armoury', 'nursery', 'nectary'], at: 0 });
    expect(set.kit).toEqual(['armoury', 'nursery', 'nectary']);
    expect(kitReadout(set).propolis).toBe('3 of 8');
    // Nine kinds cost 9: more than the 8 the next attempt starts with.
    expect(permits(s, { type: 'setKit', kinds: Array(9).fill('lodge') })).toEqual({ refused: true });
    expect(apply(s, { type: 'setKit', kinds: ['comb' as 'lodge'], at: 0 })).toBe(s);
    const focus = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(permits(focus, { type: 'setKit', kinds: ['lodge'] })).toEqual({ waits: 'focus' });
  });

  it('holds the nectary only once ♀ grants it', () => {
    const plain = advanceTo(lastCell(), 0);
    expect(startingPropolis(plain)).toBe(1);
    expect(permits(plain, { type: 'setKit', kinds: ['nectary'] })).toEqual({ refused: true });
    expect(permits(plain, { type: 'setKit', kinds: ['lodge'] })).toBe(true);
  });

  it('lands on arrival: each standing at once at level 1 on a free held cell beside the Heart, in order, the rest sites on the next ring', () => {
    // Swarmed by hand, to see the first frame on a fresh Gamaliel.
    const kit = acted(swarmed(before()), { type: 'setKit', kinds: ['armoury', 'nursery', 'lodge', 'lodge', 'chandlery', 'armoury'], at: AT });
    const s = acted(kit, { type: 'swarm', at: AT });
    expect(s.ladder.shell).toBe('gamaliel');
    const standing = landed(s);
    const held = Object.keys(s.map.cells).filter((k) => k !== HEART && depthOf(shellOf(s), k) === 1 && s.map.cells[k]!.side === 'hive');
    // As many stand as cells beside the Heart and Regnum's were held as she arrived, every one there; the rest are sites a ring out.
    expect(s.regnum.length).toBeGreaterThan(0);
    expect(Object.keys(s.buildings).every((k) => depthOf(shellOf(s), k) === 1 || s.regnum.includes(k))).toBe(true);
    expect(standing.some(([, depth]) => depth === 2)).toBe(true);
    expect(standing.map(([kind]) => kind).slice(0, 2)).toEqual(['armoury', 'nursery']);
    expect(landed(s, 'sites').every(([, depth]) => depth === 2)).toBe(true);
    expect(standing.length + landed(s, 'sites').length).toBe(6);
    expect(held.length + s.regnum.length).toBeGreaterThanOrEqual(standing.length);
    expect(Object.values(s.buildingLevels).every((l) => l.level === 1)).toBe(true);
  });

  it('carries from one attempt to the next until changed', () => {
    const s = swarmed(acted(before(), { type: 'setKit', kinds: ['lodge'], at: 0 }));
    expect(s.kit).toEqual(['lodge']);
    const again = acted(s, { type: 'swarm', at: AT });
    expect(Object.values(again.buildings)).toEqual(['lodge']);
  });

  it('brings a chandlery only to a shell that sends husks', () => {
    const s = swarmed(acted({ ...before(), ladder: { ...before().ladder }, scout: 'propylaia' }, { type: 'setKit', kinds: ['chandlery', 'lodge'], at: 0 }));
    expect(s.ladder.shell).toBe('propylaia');
    expect(Object.values(s.buildings)).toEqual(['lodge']);
    expect(kitReadout(s).kinds).toEqual([
      { kind: 'chandlery', lands: false },
      { kind: 'lodge', lands: true },
    ]);
  });

  it('under Temenos, arrives at level 2', () => {
    const bought = acted(before(), { type: 'buyPower', power: 'temenos', at: 0 }, { type: 'setKit', kinds: ['armoury', 'nectary'], at: 0 });
    expect(queenReadout(bought).find((r) => r.power === 'temenos')).toMatchObject({ level: 1, before: 2, after: 2, price: null });
    const s = swarmed(bought);
    const levels = Object.entries(s.buildings).map(([key, kind]) => [kind, s.buildingLevels[key]?.level ?? 1]);
    // The nectary's top is level 1.
    expect(levels).toEqual(expect.arrayContaining([['armoury', 2], ['nectary', 1]]));
  });
});
