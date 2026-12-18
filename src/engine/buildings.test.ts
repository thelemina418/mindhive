import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, cellHoneyRate, depthOf, fullShellHold, HEART, neighbours, permits, posts, shellOf, showsBuildings, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { alsoHeld, crafted, LILITH } from './ground.test-helper';
import { focusingPlaced, placed, saved } from './saved.test-helper';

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
    .filter((k) => s.map.cells[k]!.side === 'shell' && neighbours(LILITH, k).some((n) => s.map.cells[n]?.side === 'hive'))
    .sort();

describe('placing (spec 04, Placement and sites)', () => {
  it('stands at once on held ground the hive can pay for, its honey spent in tending and not counted as deployed', () => {
    const s = saved();
    const cell = heldAt(s, 1)[0]!;
    const after = placed(s, [['comb', cell]], 50 * MIN);
    expect(after.buildings).toEqual({ [cell]: 'comb' });
    expect(after.sites).toEqual({});
    expect(s.honey.sub(after.honey).toNumber()).toBe(150);
    expect(after.hive.deployed.comb).toBe(0);
    expect(allowance(after)).toEqual({ used: 1, total: 3 });
  });

  it('makes a site anywhere else, spending nothing: the shell’s ground, honey short, or points not free', () => {
    // A fresh game's 160 honey is short of the fort's 400: the ring's fort is a site.
    const fresh = placed(habited(), [['fort', '1,0']]);
    expect(fresh.sites).toEqual({ '1,0': 'fort' });
    expect(fresh.honey.toNumber()).toBe(160);
    // With honey, the shell's ground still makes a site; so does a kind whose points aren't free.
    const s = saved();
    const [shell] = shellFront(s);
    const [a, b] = heldAt(s, 1);
    const after = placed(s, [['comb', shell!], ['fort', a!], ['fort', b!]], 50 * MIN);
    expect(after.sites).toEqual({ [shell!]: 'comb', [b!]: 'fort' });
    expect(after.buildings).toEqual({ [a!]: 'fort' });
    expect(s.honey.sub(after.honey).toNumber()).toBe(400);
  });

  it('is uncapped: sites cost no points until raised', () => {
    const ring = neighbours(LILITH, HEART);
    const s = placed(habited(), ring.map((cell) => ['fort', cell] as const));
    expect(Object.keys(s.sites)).toHaveLength(ring.length);
    expect(allowance(s)).toEqual({ used: 0, total: 3 });
  });

  it('refuses the Heart, the shell’s heart, a cell taken, a nectary on a deposit and a kind not held', () => {
    const s = placed(habited(), [['comb', '1,0']]);
    for (const [kind, cell] of [['comb', HEART], ['comb', '14,0'], ['fort', '1,0'], ['spur', '0,1'], ['comb', '99,99']] as const) expect(permits(s, { type: 'place', kind, cell })).toEqual({ refused: true });
    const venus = { ...crafted({ '1,0': { yield: 4 } }), planetTime: { Venus: 5400 } };
    expect(permits(venus, { type: 'place', kind: 'nectary', cell: '1,0' })).toEqual({ refused: true });
    expect(permits(venus, { type: 'place', kind: 'nectary', cell: '0,1' })).toBe(true);
  });

  it('waits for the end of focus and breathers, as moving and taking down do', () => {
    const s = placed(habited(), [['comb', '1,0']]);
    const focused = acted(s, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    expect(permits(focused, { type: 'place', kind: 'comb', cell: '0,1' })).toEqual({ waits: 'focus' });
    expect(permits(focused, { type: 'moveBuilding', from: '1,0', to: '0,1' })).toEqual({ waits: 'focus' });
    expect(permits(focused, { type: 'takeDown', cell: '1,0' })).toEqual({ waits: 'focus' });
  });
});

describe('moving and taking down (spec 04, Placement and sites)', () => {
  it('moves a site to any cell place would take, staying a site, and a standing building only to held ground', () => {
    // 2,0, at depth 2, held by hand: the hive takes no ground in a session now (#340).
    const s = alsoHeld(saved(), '2,0');
    const [shell] = shellFront(s);
    const [a, b] = heldAt(s, 1);
    const after = placed(s, [['comb', a!], ['fort', shell!]], 50 * MIN);
    expect(permits(after, { type: 'moveBuilding', from: a!, to: shell! })).toEqual({ refused: true });
    const site = acted(after, { type: 'moveBuilding', from: shell!, to: b!, at: 50 * MIN });
    expect(site.sites).toEqual({ [b!]: 'fort' });
    expect(site.honey.eq(after.honey)).toBe(true);
    expect(permits(site, { type: 'moveBuilding', from: b!, to: shell! })).toBe(true);
    const moved = acted(site, { type: 'moveBuilding', from: a!, to: heldAt(site, 2)[0]!, at: 50 * MIN });
    expect(moved.buildings).toEqual({ [heldAt(site, 2)[0]!]: 'comb' });
    expect(moved.honey.eq(site.honey)).toBe(true);
  });

  it('takes down a site, and a building with its points freed and no honey back', () => {
    const s = placed(saved(), [['comb', '1,0'], ['fort', '9,0']], 50 * MIN);
    const down = acted(s, { type: 'takeDown', cell: '1,0', at: 50 * MIN }, { type: 'takeDown', cell: '9,0', at: 50 * MIN });
    expect(down.buildings).toEqual({});
    expect(down.sites).toEqual({});
    expect(down.honey.eq(s.honey)).toBe(true);
    expect(allowance(down).used).toBe(0);
  });
});

describe('raising (spec 04, Placement and sites)', () => {
  it('raises a fresh game’s ring sites within its first session', () => {
    // The first comb stands at once on the 160 honey she starts with, leaving 10: the next two are sites, raised as 150 is saved for each.
    const s = advanceTo(focusingPlaced(habited(), [['comb', '1,-1'], ['comb', '1,0'], ['comb', '0,1']], 50), 50 * MIN);
    expect(s.buildings).toEqual({ '1,-1': 'comb', '1,0': 'comb', '0,1': 'comb' });
    expect(s.sites).toEqual({});
    expect(s.hive.deployed).toEqual({ comb: 2, fort: 0, spur: 0, nectary: 0 });
  });

  it('waits on honey: nothing is raised before the comb’s 150 can be paid', () => {
    // A comb on 1,-1 stands at once, leaving 10 honey; all 6 workers post on it, making 6 × 0.1 × 3 = 1.8/s.
    // No cell reaches level 1 before 75 s (150 work by 2 builders), so at 60 s the honey is 10 + 108 = 118, short of 150; it reaches 150 at about 78 s.
    const s = advanceTo(focusingPlaced(habited(), [['comb', '1,-1'], ['comb', '1,0']], 50), MIN);
    expect(s.buildings).toEqual({ '1,-1': 'comb' });
    expect(s.honey.toNumber()).toBeCloseTo(118, 6);
    expect(advanceTo(s, 1.5 * MIN).buildings).toEqual({ '1,-1': 'comb', '1,0': 'comb' });
  });

  it('waits on points however much honey piles up', () => {
    // The first comb stands at once on the 160 honey she starts with; the second, cheaper, rises while the fort nearer by key waits for its 400 (Q30); then the fort's 2 points aren't free.
    const s = advance(focusingPlaced(habited(), [['comb', '1,0'], ['fort', '0,1'], ['comb', '1,-1']], 180), 3 * HOUR, 'focus');
    expect(s.hive.deployed).toEqual({ comb: 1, fort: 0, spur: 0, nectary: 0 });
    expect(s.sites).toEqual({ '0,1': 'fort' });
    expect(allowance(s)).toEqual({ used: 2, total: 3 });
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('raises the site nearer the Heart first, at most one a step, paying each', () => {
    // The allowance spent by a fort and a comb standing, two sites marked deeper, then the standing ones taken down: both sites are ready.
    // 2,0 (depth 2) and 3,-1 (depth 3) held by hand: the hive takes no ground in a session now (#340).
    const s = alsoHeld(saved(), '2,0', '3,-1');
    const [deep] = heldAt(s, 3);
    const [shallow] = heldAt(s, 2);
    const [a, b] = heldAt(s, 1);
    const marked = placed(s, [['fort', a!], ['comb', b!], ['comb', deep!], ['comb', shallow!]], 50 * MIN);
    expect(marked.sites).toEqual({ [deep!]: 'comb', [shallow!]: 'comb' });
    const ready = acted(marked, { type: 'takeDown', cell: a!, at: 50 * MIN }, { type: 'takeDown', cell: b!, at: 50 * MIN }, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 50 * MIN });
    const one = advance(ready, 1, 'focus');
    expect(one.buildings).toEqual({ [shallow!]: 'comb' });
    expect(one.honey.toNumber()).toBeLessThan(ready.honey.toNumber() - 150 + 10);
    expect(advance(one, 1, 'focus').buildings).toEqual({ [shallow!]: 'comb', [deep!]: 'comb' });
  });

  it('never lets a site it can’t pay hold the others back: a cheaper one farther out rises first', () => {
    // A hand-made hold on 2,0 and the honey set by hand after the sites are marked: no play reaches them.
    const s = placed(crafted({ '2,0': { side: 'hive' } }, 400), [['fort', '1,0'], ['comb', '2,0']]);
    const one = advance({ ...s, honey: D(200) }, 1, 'focus');
    expect(one.buildings).toEqual({ '2,0': 'comb' });
    expect(one.sites).toEqual({ '1,0': 'fort' });
  });

  it('raises a site on the shell’s ground in the step its ground is taken, when it can pay', () => {
    // 400 bees, none kept, the cap off: 160 soldiers take Lilith's first cells in minutes, as a new game's 4 don't (#340).
    // Every cell where the hive strikes next marked for a comb: the first taken is raised as it is taken, on the 160 honey she starts with.
    const s = acted(crafted({}, 400), { type: 'setCapped', capped: false, at: 0 });
    const front = shellFront(s);
    let step = placed(s, front.map((cell) => ['comb', cell] as const));
    for (let t = 0; t < 600 && step.hive.cellsTaken === s.hive.cellsTaken; t++) step = advance(step, 1, 'focus');
    expect(step.hive.cellsTaken).toBeGreaterThan(s.hive.cellsTaken);
    const taken = front.filter((k) => step.map.cells[k]!.side === 'hive').sort((a, b) => depthOf(shellOf(step), a) - depthOf(shellOf(step), b) || (a < b ? -1 : 1));
    expect(step.buildings).toEqual({ [taken[0]!]: 'comb' });
    expect(step.hive.deployed.comb).toBe(1);
  });

  it('never raises on the Heart', () => {
    // The hive holds the Heart alone.
    const shell = Object.fromEntries(neighbours(LILITH, HEART).map((k) => [k, { side: 'shell' as const, hold: fullShellHold(LILITH, k) }]));
    const s = { ...crafted(shell), honey: D(1000) };
    expect(permits(s, { type: 'place', kind: 'comb', cell: HEART })).toEqual({ refused: true });
    expect(advance(s, 5, 'focus').buildings).toEqual({});
  });

  it('plays a hive with nothing placed on bees alone', () => {
    const s = advance(focusing(180), 3 * HOUR, 'focus');
    expect(s.buildings).toEqual({});
    expect(s.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 0 });
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('gives the same state for many small advances as for one large one across a deployment', () => {
    // A fort site: 400 honey, more than the 160 she starts with, saved within the half hour.
    const begun = focusingPlaced(habited(), [['fort', '1,0']], 180);
    const one = advance(begun, HOUR / 2, 'focus');
    let many = begun;
    for (let t = 0; t < HOUR / 2; t += 0.7) many = advance(many, Math.min(0.7, HOUR / 2 - t), 'focus');
    expect(one.hive.deployed.fort).toBe(1);
    expect(many.buildings).toEqual(one.buildings);
    expect(many.sites).toEqual(one.sites);
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('leaves buildings, sites, honey and the brood as they were in tending', () => {
    // A fort site on the ring, raised once 400 is saved, and a comb site on her ground at 9,0, never taken.
    const begun = focusingPlaced(habited(), [['fort', '1,0'], ['comb', '9,0']], 50);
    const ended = acted(advanceTo(begun, 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(ended.hive.deployed.fort).toBe(1);
    expect(ended.sites).toEqual({ '9,0': 'comb' });
    expect(advance(ended, HOUR, 'tending')).toBe(ended);
  });
});

describe('a comb at work (spec 04, Buildings)', () => {
  it('takes 6 workers at ×3 its yield', () => {
    const s = { ...crafted({ '1,0': { yield: 4 } }, 400), buildings: { '1,0': 'comb' as const } };
    expect(posts(s)['1,0']?.workers).toBe(6);
    // 6 workers × ×4 × 3 × 0.1 honey/s.
    expect(cellHoneyRate(s, '1,0').toNumber()).toBeCloseTo(7.2, 6);
    // Its workers post there first, worth 12 to the plain cells' 1.
    const plain = crafted({ '1,0': { yield: 4 } }, 400);
    expect(posts(plain)['1,0']?.workers).toBe(4);
  });
});

describe('the buildings panel’s disclosure (spec 04, Placement and sites)', () => {
  it('shows once honey reaches the comb’s price, or a site is marked, and stays once a building has deployed', () => {
    // A new game's 160 honey covers the comb's 150 from the first frame.
    expect(showsBuildings(habited())).toBe(true);
    // A comb stood and taken down leaves 10 honey and nothing placed or deployed: hidden.
    const spent = acted(placed(habited(), [['comb', '1,0']]), { type: 'takeDown', cell: '1,0', at: 0 });
    expect(spent.honey.toNumber()).toBe(10);
    expect(showsBuildings(spent)).toBe(false);
    // A site marked shows it.
    const marked = placed(spent, [['fort', '1,0']]);
    expect(showsBuildings(marked)).toBe(true);
    // The fort raised once 400 is saved leaves under the comb's price, and it stays shown.
    let raised = acted(marked, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    for (let t = 0; t < 1800 && raised.hive.deployed.fort === 0; t++) raised = advance(raised, 1, 'focus');
    expect(raised.hive.deployed.fort).toBe(1);
    expect(raised.honey.toNumber()).toBeLessThan(150);
    expect(showsBuildings(raised)).toBe(true);
  });
});
