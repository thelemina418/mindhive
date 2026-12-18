import { describe, expect, it } from 'vitest';
import { advance, allowance, cellHoneyRate, depthOf, fullShellHold, HEART, initialState, neighbours, permits, posts, room, shellOf, showsBuildings, strengthReadout, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { alsoHeld, crafted, LILITH } from './ground.test-helper';
import { placed, saved } from './saved.test-helper';

const MIN = 60_000;
const HOUR = 3600;

/** The held cells at `depth` nothing stands or is marked on, by key. */
const heldAt = (s: GameState, depth: number): string[] =>
  Object.keys(s.map.cells)
    .filter((k) => k !== HEART && s.map.cells[k]!.side === 'hive' && depthOf(shellOf(s), k) === depth && !s.buildings[k] && !s.sites[k])
    .sort();

/** The shell's cells beside held ground: where the hive strikes next. */
const shellFront = (s: GameState): string[] =>
  Object.keys(s.map.cells)
    .filter((k) => k !== '14,0' && s.map.cells[k]!.side === 'shell' && neighbours(LILITH, k).some((n) => s.map.cells[n]?.side === 'hive'))
    .sort();

/** `state`, in tending, with `n` allowance points bought in turn. */
const bought = (state: GameState, n: number, at = 50 * MIN): GameState => acted(state, ...Array.from({ length: n }, () => ({ type: 'buyPoint' as const, at })));

describe('the allowance (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('starts at one point, each bought costing 1,225 honey on Lilith and ×2.2 the last', () => {
    expect(allowance(habited())).toEqual({ used: 0, total: 1 });
    // 80 minutes saved: 10,369 honey (her husks' scaffolds spent from it, #344), enough for 1,225 and then 2,695.
    const s = saved(80);
    expect(strengthReadout(s).point.price).toBe(1225);
    const one = bought(s, 1, 80 * MIN);
    expect(s.honey.sub(one.honey).toNumber()).toBe(1225);
    expect(strengthReadout(one).point.price).toBe(2695);
    expect(allowance(bought(s, 2, 80 * MIN))).toEqual({ used: 0, total: 3 });
  });

  it('prices a point at 700 on Propylaia', () => {
    expect(strengthReadout(initialState(5)).point.price).toBe(700);
  });
});

describe('placing (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('costs a point and no honey, standing at once at level 1 on held ground', () => {
    const s = placed(habited(), [['nursery', '1,0']]);
    expect(s.buildings).toEqual({ '1,0': 'nursery' });
    expect(s.honey.toNumber()).toBe(160);
    expect(allowance(s)).toEqual({ used: 1, total: 1 });
    expect(s.hive.deployed.nursery).toBe(0);
  });

  it('makes a site on her ground, holding its point from the moment it is placed', () => {
    const s = placed(habited(), [['armoury', '9,0']]);
    expect(s.sites).toEqual({ '9,0': 'armoury' });
    expect(allowance(s)).toEqual({ used: 1, total: 1 });
    expect(permits(s, { type: 'place', kind: 'comb', cell: '1,0' })).toEqual({ refused: true });
  });

  it('needs its points free', () => {
    const s = placed(habited(), [['comb', '1,0']]);
    expect(permits(s, { type: 'place', kind: 'lodge', cell: '0,1' })).toEqual({ refused: true });
    expect(permits(bought(saved(), 1), { type: 'place', kind: 'lodge', cell: '0,1' })).toBe(true);
  });

  it('refuses the Heart, the shell’s heart, a cell taken, a nectary on a deposit and a kind not held', () => {
    const s = bought(placed(saved(), [['comb', '1,0']]), 1);
    for (const [kind, cell] of [['comb', HEART], ['comb', '14,0'], ['lodge', '1,0'], ['nectary', '0,1'], ['comb', '99,99']] as const) expect(permits(s, { type: 'place', kind, cell })).toEqual({ refused: true });
    const venus = { ...crafted({ '1,0': { yield: 4 } }), planetTime: { Venus: 5400 } };
    expect(permits(venus, { type: 'place', kind: 'nectary', cell: '1,0' })).toEqual({ refused: true });
    expect(permits(venus, { type: 'place', kind: 'nectary', cell: '0,1' })).toBe(true);
  });

  it('waits for the end of focus and breathers, as moving and taking down do', () => {
    const s = placed(habited(), [['comb', '1,0']]);
    const focused = acted(s, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(acted(habited(), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), { type: 'place', kind: 'comb', cell: '0,1' })).toEqual({ waits: 'focus' });
    expect(permits(focused, { type: 'moveBuilding', from: '1,0', to: '0,1' })).toEqual({ waits: 'focus' });
    expect(permits(focused, { type: 'takeDown', cell: '1,0' })).toEqual({ waits: 'focus' });
  });
});

describe('moving and taking down (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('moves a site to any cell place would take, staying a site, and a standing building only to held ground', () => {
    // 2,0, at depth 2, held by hand: the hive stalls on Lilith until #341.
    const s = bought(alsoHeld(saved(), '2,0'), 1);
    const [shell] = shellFront(s);
    const [a, b] = heldAt(s, 1);
    const after = placed(s, [['comb', a!], ['lodge', shell!]], 50 * MIN);
    expect(permits(after, { type: 'moveBuilding', from: a!, to: shell! })).toEqual({ refused: true });
    const site = acted(after, { type: 'moveBuilding', from: shell!, to: b!, at: 50 * MIN });
    expect(site.sites).toEqual({ [b!]: 'lodge' });
    const moved = acted(site, { type: 'moveBuilding', from: a!, to: heldAt(site, 2)[0]!, at: 50 * MIN });
    expect(moved.buildings).toEqual({ [heldAt(site, 2)[0]!]: 'comb' });
    expect(moved.honey.eq(s.honey)).toBe(true);
  });

  it('takes down a site or a building, its points freed and no honey back', () => {
    const s = bought(placed(habited(), [['comb', '1,0']]), 0);
    const down = acted(s, { type: 'takeDown', cell: '1,0', at: 0 });
    expect(down.buildings).toEqual({});
    expect(allowance(down).used).toBe(0);
    const site = acted(placed(down, [['comb', '9,0']]), { type: 'takeDown', cell: '9,0', at: 0 });
    expect(site.sites).toEqual({});
    expect(site.honey.toNumber()).toBe(160);
  });
});

describe('raising (spec 04, The tended hive, The allowance, placement and sites)', () => {
  it('raises a site on her ground in the step its ground is taken, waiting for no honey', () => {
    // 2,0 held at a hold of 1, set by hand, the rally marker on it: the hive's first soldiers take it in its first second.
    const s = { ...acted(placed(crafted({ '2,0': { hold: D(1) } }, 20), [['armoury', '2,0']]), { type: 'setRally', rally: '2,0', at: 0 }), honey: D(0) };
    const one = advance(s, 1, 'focus');
    expect(one.map.cells['2,0']!.side).toBe('hive');
    expect(one.buildings).toEqual({ '2,0': 'armoury' });
    expect(one.sites).toEqual({});
    expect(one.hive.deployed.armoury).toBe(1);
  });

  it('raises the site nearer the Heart first, at most one a step', () => {
    // Two cells of hers, one deeper than the other, held by hand after the sites are marked on them as her ground.
    const s = bought(saved(), 1);
    const hers = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell').sort((a, b) => depthOf(LILITH, a) - depthOf(LILITH, b) || (a < b ? -1 : 1));
    const near = hers[0]!;
    const far = hers.find((k) => depthOf(LILITH, k) > depthOf(LILITH, near))!;
    const marked = alsoHeld(placed(s, [['comb', far], ['comb', near]], 50 * MIN), near, far);
    const ready = acted(marked, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 50 * MIN });
    const one = advance(ready, 1, 'focus');
    expect(one.buildings).toEqual({ [near]: 'comb' });
    expect(advance(one, 1, 'focus').buildings).toEqual({ [near]: 'comb', [far]: 'comb' });
  });

  it('never raises on the Heart', () => {
    const shell = Object.fromEntries(neighbours(LILITH, HEART).map((k) => [k, { side: 'shell' as const, hold: fullShellHold(LILITH, k) }]));
    const s = crafted(shell);
    expect(permits(s, { type: 'place', kind: 'comb', cell: HEART })).toEqual({ refused: true });
    expect(advance(s, 5, 'focus').buildings).toEqual({});
  });

  it('plays a hive with nothing placed on bees alone', () => {
    const s = advance(focusing(180), 3 * HOUR, 'focus');
    expect(s.buildings).toEqual({});
    expect(s.hive.deployed).toEqual({ nursery: 0, lodge: 0, armoury: 0, comb: 0, chandlery: 0, nectary: 0 });
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('gives the same state for many small advances as for one large one across a deployment', () => {
    // 400 bees on Propylaia with soldiers past what the front can use fill every edge of her front and take her first cells in minutes (#341); a comb
    // marked on each cell of her front, a point bought for each, is raised as its cell is taken.
    const s = crafted({}, 400, 'propylaia');
    const front = shellFront(s);
    const pointed = { ...s, strength: { ...s.strength, points: front.length } };
    const begun = acted(placed(pointed, front.map((cell) => ['comb', cell] as const)), { type: 'setOnlyUsable', onlyUsable: false, at: 0 }, { type: 'beginFocus', habit: null, minutes: 50, at: 0 });
    const one = advance(begun, 600, 'focus');
    let many = begun;
    for (let t = 0; t < 600; t += 0.7) many = advance(many, Math.min(0.7, 600 - t), 'focus');
    expect(one.hive.deployed.comb).toBeGreaterThan(0);
    expect(many.buildings).toEqual(one.buildings);
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('leaves buildings and sites as they were in tending', () => {
    const s = placed(habited(), [['comb', '9,0']]);
    expect(advance(s, HOUR, 'tending')).toBe(s);
  });
});

describe('a building’s cell (spec 04, The tended hive, Building kinds)', () => {
  it('holds no workers, a comb’s apart, which takes 6 at ×3 its yield', () => {
    const plain = crafted({ '1,0': { yield: 4 } }, 400);
    expect(posts(plain)['1,0']?.workers).toBe(4);
    const comb = { ...plain, buildings: { '1,0': 'comb' as const } };
    expect(posts(comb)['1,0']?.workers).toBe(6);
    // 6 workers × ×4 × 3 × 0.1 honey/s.
    expect(cellHoneyRate(comb, '1,0').toNumber()).toBeCloseTo(7.2, 6);
    const nursery = placed(crafted({ '1,0': { yield: 4 } }, 400), [['nursery', '1,0']]);
    expect(posts(nursery)['1,0']?.workers ?? 0).toBe(0);
    expect(room(nursery).workers).toBe(room(plain).workers - 4);
  });
});

describe('the buildings panel’s disclosure (spec 04, The tended hive, Not settled: Disclosure)', () => {
  it('shows from the first tending, with a point to place, and stays once it is placed', () => {
    expect(showsBuildings(habited())).toBe(true);
    expect(showsBuildings(placed(habited(), [['comb', '1,0']]))).toBe(true);
  });
});
