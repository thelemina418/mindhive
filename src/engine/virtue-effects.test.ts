import { describe, expect, it } from 'vitest';
import { advance, alarm, blessing, combOf, edgesOf, frontWalls, HEART, initialState, room, strikePlanOf, warmth, warmthAt, TUNING, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { climbedTo, defeatsBelow, fallAndSwarm } from './climb.test-helper';
import { alsoHeld, crafted, held, LILITH } from './ground.test-helper';
import { D } from './num';

const H = 3600;

/** `state` with every shell below `place` fallen once and `planetTime` credited: climbs and hours play reaches only over days. */
const climbed = (state: GameState, place: number, planetTime: GameState['planetTime'] = {}): GameState => ({ ...state, planetTime, ladder: { ...state.ladder, defeats: defeatsBelow(place) } });

/** `state` in a breather's shape, spread by hand: no breather is banked at a new attempt's first second. */
const breathing = (state: GameState): GameState => ({ ...state, session: { ...state.session, mode: 'breather' }, breather: { length: 900, elapsed: 0 } });

describe('Silentium (spec 06, The spheres\' virtues)', () => {
  // Lilith's row toward her heart held by hand, 11 from her heart where the hive began 16 away: five steps.
  const near = alsoHeld(initialState(5, 'lilith'), '2,0', '3,-1', '4,-2', '5,-2', '6,-3', '7,-3');

  it('takes 3 steps off her alarm a rank, never below none', () => {
    expect(alarm(near)).toBe(5);
    expect(alarm(climbed(near, 2))).toBe(5);
    expect(alarm(climbed(near, 3))).toBe(2);
    // ☿ at level 3 (3h): rank 2, six steps off five.
    expect(alarm(climbed(near, 3, { Mercury: 3 * H }))).toBe(0);
  });
});

describe('Fortitudo (spec 06, The spheres\' virtues)', () => {
  it('lets one more soldier a rank strike across every edge, and the soldiers\' room counts it', () => {
    const s = habited();
    const edges = edgesOf(LILITH, s.map.cells);
    expect(room(s).soldiers).toBe(TUNING.castes.perEdge * edges);
    expect(room(climbed(s, 6)).soldiers).toBe((TUNING.castes.perEdge + 1) * edges);
    // ♂ at level 6 (12h): rank 3.
    const three = climbed(s, 6, { Mars: 12 * H });
    expect(room(three).soldiers).toBe((TUNING.castes.perEdge + 3) * edges);
    expect(Math.max(...strikePlanOf(three).front.flatMap((c) => c.edges.map((e) => e.may)))).toBe(TUNING.castes.perEdge + 3);
  });
});

describe('Claritas (spec 06, The spheres\' virtues)', () => {
  it('carries the Heart\'s warmth without loss across the first cells out, one ring a rank', () => {
    const s = alsoHeld(habited(), '2,0');
    const carry = TUNING.levels.carry[0]!;
    expect(warmthAt(warmth(s), '1,0')).toBeCloseTo(carry);
    // Thagirion fallen without Samael, so Ayin is closed (spec 06, The paths' virtues).
    const all = climbed(s, 5);
    const one = { ...all, ladder: { ...all.ladder, defeats: all.ladder.defeats.filter((d) => d.shell !== 'samael') } };
    expect(warmthAt(warmth(one), HEART)).toBe(1);
    expect(warmthAt(warmth(one), '1,0')).toBeCloseTo(1);
    expect(warmthAt(warmth(one), '2,0')).toBeCloseTo(carry);
    // Three hours on ☉'s own habit: level 3, rank 2.
    const two = { ...one, history: [{ kind: 'session' as const, at: 0, habit: 'h1', planet: 'Sun' as const, credited: 3 * H }] };
    expect(warmthAt(warmth(two), '2,0')).toBeCloseTo(1);
  });
});

describe('Largitas (spec 06, The spheres\' virtues)', () => {
  it('hatches bees on the spot for each cell the hive takes, one more a rank', () => {
    // Every cell of hers struck down to almost nothing, and a brood to take several in the first second.
    const weak = Object.fromEntries(Object.keys(initialState(5, 'lilith').map.cells).filter((k) => initialState(5, 'lilith').map.cells[k]!.side === 'shell').map((k) => [k, { hold: D(0.01) }]));
    const s = crafted(weak, 400);
    const after = (g: GameState): GameState => advance(g, 1, 'focus');
    const taken = after(s).hive.cellsTaken;
    expect(taken).toBeGreaterThan(1);
    expect(after(climbed(s, 7)).hive.cellsTaken).toBe(taken);
    expect(after(climbed(s, 7)).hive.brood - after(s).hive.brood).toBeCloseTo(taken);
    // ♃ at level 3 (3h): rank 2.
    expect(after(climbed(s, 7, { Jupiter: 3 * H })).hive.brood - after(climbed(s, 0, { Jupiter: 3 * H })).hive.brood).toBeCloseTo(2 * taken);
  });
});

describe('Ubertas (spec 06, The spheres\' virtues)', () => {
  it('starts every deposit\'s comb at its rank, after a swarm and on a deposit not yet held', () => {
    // ♀ at level 3 (3h): rank 2 once A'arab Zaraq falls.
    const after = fallAndSwarm({ ...climbedTo('aarab-zaraq'), planetTime: { Venus: 3 * H } });
    expect(after.ladder.shell).toBe('thagirion');
    const deposits = Object.keys(after.map.cells).filter((k) => after.map.cells[k]!.yield > 1);
    expect(deposits.length).toBeGreaterThan(0);
    for (const k of deposits) expect(combOf(after, k)).toBe(2);
    expect(Object.keys(after.map.cells).filter((k) => after.map.cells[k]!.yield === 1).every((k) => combOf(after, k) === 0)).toBe(true);
  });
});

describe('Regnum (spec 06, Virtues)', () => {
  it('begins each attempt holding one more of her shallowest ground for each milestone, with walls for a husk, and raises no alarm', () => {
    const fresh = initialState(5, 'gamaliel');
    const start = held(fresh).length;
    const after = fallAndSwarm(climbedTo('lilith'));
    expect(after.ladder.shell).toBe('gamaliel');
    expect(held(after).length).toBe(start + 1);
    const extra = held(after).filter((k) => !held(fresh).includes(k));
    expect(extra.every((k) => after.map.cells[k]!.yield === 1)).toBe(true);
    expect(alarm(after)).toBe(0);
    expect(frontWalls(after).find((w) => w.key === extra[0])?.scaffolds).toBeGreaterThan(0);
    // 30 credited hours: two milestones, two cells.
    const more = fallAndSwarm({ ...climbedTo('lilith'), planetTime: { Sun: 30 * H } });
    expect(held(more).length).toBe(start + 2);
    expect(alarm(more)).toBe(0);
  });
});

describe('Somnium (spec 06, The spheres\' virtues)', () => {
  // Gamaliel fallen and ♂ at level 2 (1.5h): rank 1.
  const dreamer = acted(climbed(habited(), 2, { Mars: 1.5 * H }), { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 });

  it('strengthens a picked blessing through a breather, by its factor, and no other', () => {
    expect(blessing(dreamer, 'Mars')).toBeCloseTo(1.04);
    expect(blessing(breathing(dreamer), 'Mars')).toBeCloseTo(1 + 0.02 * TUNING.somnium * 2);
    // Unpicked, or without Somnium, a breather strengthens no blessing.
    expect(blessing(breathing(climbed(habited(), 2, { Mars: 1.5 * H })), 'Mars')).toBeCloseTo(1.04);
    expect(blessing(breathing({ ...dreamer, ladder: initialState().ladder }), 'Mars')).toBeCloseTo(1.04);
  });

  it('strengthens the picked planet\'s talismans with it, and ☽\'s 3-point talisman never twice', () => {
    // ♂ at 1.5h has one point; ☽ at 23h has three.
    const s = acted(climbed(habited(), 2, { Mars: 1.5 * H, Moon: 23 * H }), { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    const most = (g: GameState) => Math.max(...strikePlanOf(g).front.flatMap((c) => c.edges.map((e) => e.warmth)));
    const bare = acted(climbed(habited(), 2, { Mars: 1.5 * H, Moon: 23 * H }), { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 });
    const picked = acted(s, { type: 'pickBlessing', planet: 'Mars', picked: true, at: 0 });
    // A step of 0.02 × 5 × `somnium` 3.
    expect(most(breathing(picked)) / most(breathing(bare))).toBeCloseTo(1.3);
    const dreamt = acted(picked, { type: 'placeTalisman', planet: 'Moon', cell: '1,0', points: 3, at: 0 });
    expect(most(breathing(dreamt)) / most(breathing(bare))).toBeCloseTo(1.3);
  });
});
