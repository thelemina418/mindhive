import { describe, expect, it } from 'vitest';
import { advanceTo, goal, grimoireEntries, returnReport, type BuildingKind, type GameState } from './engine';
import { D } from './num';
import { acted, focusing as plainFocusing, habited } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { placed, saved } from './saved.test-helper';

const MIN = 60_000;


/** `state`'s focus session played to `minutes` and ended there. */
const ended = (state: GameState, minutes: number): GameState => acted(advanceTo(state, minutes * MIN), { type: 'endFocus', at: minutes * MIN });

/** `saved()`'s 5,127 honey with two points bought (3 in all) and `kinds` marked as sites on the shell's ground under Lilith's slit, taken back by hand, in a second focus session begun at 50 minutes. */
// An hour saved: 4,482 honey (her husks' scaffolds spent from it, #344), enough for two points.
const SAVED = 60;
const rich = (kinds: readonly BuildingKind[] = ['comb', 'comb', 'comb']): GameState => {
  const at = SAVED * MIN;
  const cells3 = ['3,2', '4,1', '4,2'];
  const s = placed(acted(saved(SAVED), { type: 'buyPoint', at }, { type: 'buyPoint', at }), kinds.map((kind, i) => [kind, cells3[i]!] as const), at);
  // A hand-made hold of the cells, so all are ready at once: no play reaches it.
  const cells = { ...s.map.cells };
  for (const key of cells3) cells[key] = { ...cells[key]!, side: 'hive', hold: D(100) };
  // Their walls full, as cells just taken stand (#344), so no honey goes on their scaffolds.
  const walls = { ...s.walls, ...Object.fromEntries(cells3.map((key) => [key, { wax: 300, scaffolds: 3 }])) };
  return acted({ ...s, walls, map: { ...s.map, cells } }, { type: 'beginFocus', habit: 'h1', minutes: 50, at });
};

describe('the return report’s deployments (spec 04, Settled)', () => {
  it('counts the session’s deployments by kind, among what the hive built after the honey (spec 03, Made exact #348)', () => {
    const lines = returnReport(ended(rich(['comb', 'armoury', 'comb']), SAVED + 1));
    expect(lines.find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: 'armoury · 2 combs' });
    expect(lines.findIndex((l) => l.kind === 'deployed')).toBeGreaterThan(lines.findIndex((l) => l.kind === 'honey'));
  });

  it('names a kind deployed more than once with its count', () => {
    expect(returnReport(ended(rich(), SAVED + 1)).find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: '3 combs' });
  });

  it('names the champion the hive trained and its honey, and the honey made rather than what was left (spec 03, Made exact #348)', () => {
    // An armoury raised in the first second trains a champion at once, for 250 honey: more than the minute makes.
    const start = rich(['armoury', 'comb', 'comb']);
    const s = ended(start, SAVED + 1);
    expect(s.hive.champions).toBe(1);
    expect(s.honey.lt(start.honey)).toBe(true);
    expect(returnReport(s).find((l) => l.kind === 'champions')).toEqual({ kind: 'champions', name: 'Champions', value: '+1', detail: '1 by the hive · 250 honey' });
    expect(returnReport(s).find((l) => l.kind === 'honey')).toEqual({ kind: 'honey', name: 'Honey', value: expect.stringMatching(/^\+\d/), detail: 'made' });
  });

  it('leaves the lines out when nothing deployed or was lost', () => {
    const s = ended(acted(saved(SAVED), { type: 'beginFocus', habit: 'h1', minutes: 50, at: SAVED * MIN }), SAVED + 3);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
    expect(returnReport(s).map((l) => l.kind)).not.toContain('buildingsLost');
  });
});

describe('the Goal with buildings (spec 04, Settled)', () => {
  it('reads Place a comb on a deposit from the buildings panel until a comb stands on one, then Take Lilith’s heart', () => {
    // A new game has a point to place, so the buildings panel shows from the first screen, and the comb's line with it.
    expect(goal(plainFocusing(50))).toBe('Place a comb on a deposit');
    // A comb on plain ground does not do, nor a comb site on her ×4 deposit 3,-3. Moved onto it, held, the comb does.
    const tended = placed(habited(), [['comb', '0,1']]);
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal({ ...tended, sites: { '3,-3': 'comb' } })).toBe('Place a comb on a deposit');
    // The hive holding 3,-3, set by hand: a new game stalls short of it (#340).
    const deposit = { ...tended, map: { ...tended.map, cells: { ...tended.map.cells, '3,-3': { ...tended.map.cells['3,-3']!, side: 'hive' as const, hold: D(100) } } } };
    expect(goal(deposit)).toBe('Place a comb on a deposit');
    expect(goal(placed(acted(deposit, { type: 'takeDown', cell: '0,1', at: 0 }), [['comb', '3,-3']]))).toBe("Take Lilith's heart");
    expect(goal(acted(deposit, { type: 'moveBuilding', from: '0,1', to: '3,-3', at: 0 }))).toBe("Take Lilith's heart");
    // Lilith fallen, Swarm is the Goal whatever stands (spec 06, Goal lines).
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});

describe('the Grimoire’s buildings (spec 04, Settled)', () => {
  const BUILDING = ['Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Allowance'];
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Building, the four kinds, Placement, Site, Deployment and Allowance once the buildings panel shows', () => {
    // A new game has a point to place: the panel, and the entries, show from the first screen.
    for (const c of BUILDING) expect(listed(plainFocusing(50))).toContain(c);
  });

  it('keeps Honey listed once a building stands, whatever the honey', () => {
    // Its honey all spent, to the last drop, is a shape play doesn't reach exactly.
    expect(listed({ ...placed(habited(), [['comb', '1,0']]), honey: D(0) })).toContain('Honey');
  });
});
