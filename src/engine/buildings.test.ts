import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, cellHoneyRate, depthOf, fullShellHold, HEART, neighbours, permits, posts, shellOf, showsBuildings, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted, LILITH } from './ground.test-helper';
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
    // A fresh game has no honey: the ring's comb is a site.
    const fresh = placed(habited(), [['comb', '1,0']]);
    expect(fresh.sites).toEqual({ '1,0': 'comb' });
    expect(fresh.honey.toNumber()).toBe(0);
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
    const s = saved();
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
  it('raises a fresh game’s ring sites within its first session, nearest the Heart first, then by key', () => {
    const s = advanceTo(focusingPlaced(habited(), [['comb', '1,0'], ['fort', '0,1']], 50), 50 * MIN);
    expect(s.buildings).toEqual({ '1,0': 'comb', '0,1': 'fort' });
    expect(s.sites).toEqual({});
    expect(s.hive.deployed).toEqual({ comb: 1, fort: 1, spur: 0, nectary: 0 });
  });

  it('waits on honey: nothing is raised before the comb’s 150 can be paid', () => {
    // About 0.5 honey/s from the start: 150 takes about five minutes, 103 made by three and a half.
    const s = advanceTo(focusingPlaced(habited(), [['comb', '1,0']], 50), 3.5 * MIN);
    expect(s.buildings).toEqual({});
    expect(s.honey.toNumber()).toBeGreaterThan(100);
    expect(advanceTo(s, 5 * MIN).buildings).toEqual({ '1,0': 'comb' });
  });

  it('waits on points however much honey piles up', () => {
    // The second comb, cheaper, rises while the fort nearer by key waits for its 400 (Q30); then the fort's 2 points aren't free.
    const s = advance(focusingPlaced(habited(), [['comb', '1,0'], ['fort', '0,1'], ['comb', '1,-1']], 180), 3 * HOUR, 'focus');
    expect(s.hive.deployed).toEqual({ comb: 2, fort: 0, spur: 0, nectary: 0 });
    expect(s.sites).toEqual({ '0,1': 'fort' });
    expect(allowance(s)).toEqual({ used: 2, total: 3 });
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('raises the site nearer the Heart first, at most one a step, paying each', () => {
    // The allowance spent by a fort and a comb standing, two sites marked deeper, then the standing ones taken down: both sites are ready.
    const s = saved();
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
    // Every cell where the hive strikes next marked for a comb: the first taken is raised as it is taken.
    const s = saved();
    const front = shellFront(s);
    let step = acted(placed(s, front.map((cell) => ['comb', cell] as const), 50 * MIN), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 50 * MIN });
    while (step.hive.cellsTaken === s.hive.cellsTaken) step = advance(step, 1, 'focus');
    const taken = front.filter((k) => step.map.cells[k]!.side === 'hive').sort((a, b) => depthOf(shellOf(step), a) - depthOf(shellOf(step), b) || (a < b ? -1 : 1));
    expect(step.buildings).toEqual({ [taken[0]!]: 'comb' });
    expect(step.hive.deployed.comb).toBe(1);
  });

  it('leaves a site of its kind when a building’s ground is lost, raised again and paid again once retaken', () => {
    // No bees: 2,0 recovers 0.3/s against 0.348/s of push and, at 0.01, is lost in the first step. A hand-made front: no play reaches it.
    const ground = { ...crafted({ '2,0': { side: 'hive', hold: D(0.01) } }, 0), honey: D(1000) };
    const lost = advance(placed(ground, [['comb', '2,0']]), 1, 'focus');
    expect(lost.buildings).toEqual({});
    expect(lost.sites).toEqual({ '2,0': 'comb' });
    expect(lost.hive.buildingsLost.comb).toBe(1);
    expect(allowance(lost).used).toBe(0);
    // Retaken by hand: the next step raises it, paying its honey again.
    const retaken = { ...lost, map: { ...lost.map, cells: { ...lost.map.cells, '2,0': { ...lost.map.cells['2,0']!, side: 'hive' as const, hold: D(100) } } } };
    const raised = advance(retaken, 1, 'focus');
    expect(raised.buildings).toEqual({ '2,0': 'comb' });
    expect(raised.hive.deployed.comb).toBe(1);
    expect(raised.honey.toNumber()).toBeLessThan(lost.honey.toNumber() - 140);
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
    expect(s.hive.cellsTaken).toBeGreaterThan(0);
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('gives the same state for many small advances as for one large one across a deployment', () => {
    const begun = focusingPlaced(habited(), [['comb', '1,0']], 180);
    const one = advance(begun, HOUR / 2, 'focus');
    let many = begun;
    for (let t = 0; t < HOUR / 2; t += 0.7) many = advance(many, Math.min(0.7, HOUR / 2 - t), 'focus');
    expect(one.hive.deployed.comb).toBe(1);
    expect(many.buildings).toEqual(one.buildings);
    expect(many.sites).toEqual(one.sites);
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('leaves buildings, sites, honey and the brood as they were in tending', () => {
    const begun = focusingPlaced(habited(), [['comb', '1,0'], ['fort', '9,0']], 50);
    const ended = acted(advanceTo(begun, 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(ended.hive.deployed.comb).toBe(1);
    expect(advance(ended, HOUR, 'tending')).toBe(ended);
  });
});

describe('a comb at work (spec 04, Buildings)', () => {
  it('takes 6 workers at ×3 its yield', () => {
    const s = { ...crafted({ '1,0': { yield: 4 } }, 400), buildings: { '1,0': 'comb' as const } };
    expect(posts(s)['1,0']?.workers).toBe(6);
    // 6 workers × ×4 × 3 × 0.03 honey/s.
    expect(cellHoneyRate(s, '1,0').toNumber()).toBeCloseTo(2.16, 6);
    // Its workers post there first, worth 12 to the plain cells' 1.
    const plain = crafted({ '1,0': { yield: 4 } }, 400);
    expect(posts(plain)['1,0']?.workers).toBe(4);
  });
});

describe('the buildings panel’s disclosure (spec 04, Placement and sites)', () => {
  it('shows once honey reaches the comb’s price, or a site is marked, and stays once a building has deployed', () => {
    // Nothing placed: 139 honey at 4.5 minutes, 175 at 5.5.
    expect(showsBuildings(advanceTo(focusing(50), 4.5 * MIN))).toBe(false);
    expect(showsBuildings(advanceTo(focusing(50), 5.5 * MIN))).toBe(true);
    expect(showsBuildings(placed(habited(), [['comb', '1,0']]))).toBe(true);
    // A ring comb raised at about 5 minutes leaves under its price at 5.5.
    const raised = advanceTo(focusingPlaced(habited(), [['comb', '1,0']], 50), 5.5 * MIN);
    expect(raised.honey.toNumber()).toBeLessThan(150);
    expect(showsBuildings(raised)).toBe(true);
  });
});
