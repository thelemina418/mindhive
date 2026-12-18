import { describe, expect, it } from 'vitest';
import { advanceTo, goal, grimoireEntries, returnReport, type GameState } from './engine';
import { D } from './num';
import { acted, focusing as plainFocusing, habited } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { focusingPlaced, placed, saved } from './saved.test-helper';

const MIN = 60_000;


/**
 * A fresh game's first focus session of `minutes` with a comb site on 0,1 and
 * a fort site on 1,0. Its 160 honey is first spent on a comb on 1,-1, taken
 * down again (no honey back), so neither placement can stand at once: 10
 * honey is left, and the hive raises both in the session.
 */
const focusing = (minutes: number): GameState => {
  const spent = acted(placed(habited(), [['comb', '1,-1']]), { type: 'takeDown', cell: '1,-1', at: 0 });
  return focusingPlaced(spent, [['comb', '0,1'], ['fort', '1,0']], minutes);
};

/** `state`'s focus session played to `minutes` and ended there. */
const ended = (state: GameState, minutes: number): GameState => acted(advanceTo(state, minutes * MIN), { type: 'endFocus', at: minutes * MIN });

/** `saved(15)`'s 676 honey with three comb sites marked on the shell's ground under Lilith's slit, taken back by hand, in a second focus session begun at 15 minutes. */
const SAVED = 15;
const rich = (): GameState => {
  const s = placed(saved(SAVED), [['comb', '3,2'], ['comb', '4,1'], ['comb', '4,2']], SAVED * MIN);
  // A hand-made hold of the three cells, so all are ready at once: no play reaches it.
  const cells = { ...s.map.cells };
  for (const key of ['3,2', '4,1', '4,2']) cells[key] = { ...cells[key]!, side: 'hive', hold: D(100) };
  return acted({ ...s, map: { ...s.map, cells } }, { type: 'beginFocus', habit: 'h1', minutes: 50, at: SAVED * MIN });
};

describe('the return report’s deployments (spec 04, Settled)', () => {
  it('counts the session’s deployments by kind, before the honey', () => {
    const s = ended(focusing(60), 60);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '2', detail: 'comb · fort' });
    // A new game stalls on Lilith (#340): no ground changes hands, so no ground, deposits or heart lines, and a stall line; ☉ and ☽ reach level 1 at half an hour (spec 07).
    expect(lines.map((l) => l.kind)).toEqual(['header', 'deployed', 'honey', 'bees', 'stall', 'level', 'level', 'banked']);
  });

  it('names a kind deployed more than once with its count', () => {
    const s = ended(rich(), SAVED + 1);
    expect(returnReport(s).find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: '3 combs' });
  });

  it('shows honey spent past what was made as a fall', () => {
    // Three combs, 450 honey, raised in the first second. At 15 minutes the brood is 12 + 900/300 = 15: builders hatched to all their room
    // (4), and of the other 11, 4 soldiers (40%) and 7 workers, all on the ×1 combs (×3, room 6 each): 7 × 0.1 × 3 = 2.1 honey/s,
    // 126 in the minute. 126 − 450 = −324.
    const s = ended(rich(), SAVED + 1);
    expect(returnReport(s).find((l) => l.kind === 'honey')?.value).toBe('-324');
  });

  it('leaves the lines out when nothing deployed or was lost', () => {
    // The comb is raised once the 6 workers (0.6 honey/s) make its last 140 honey, at about 4 minutes; at 3 nothing has.
    const s = ended(focusing(50), 3);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
    expect(returnReport(s).map((l) => l.kind)).not.toContain('buildingsLost');
  });
});

describe('the Goal with buildings (spec 04, Settled)', () => {
  it('reads Place a comb on a deposit from the buildings panel until a comb stands on one, then Take Lilith’s heart', () => {
    // A new game's 160 honey pays a comb (150 on Lilith), so the buildings panel shows from the first screen, and the comb's line with it.
    expect(goal(plainFocusing(50))).toBe('Place a comb on a deposit');
    // A comb on plain ground does not do: the session's stands on 0,1. Nor does a comb site on the ×4 deposit 4,-2. Moved onto it, held, the comb does.
    const tended = acted(advanceTo(focusing(60), 60 * MIN), { type: 'endFocus', at: 60 * MIN }, { type: 'dismiss', at: 60 * MIN });
    expect(tended.buildings['0,1']).toBe('comb');
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal({ ...tended, sites: { '4,-2': 'comb' } })).toBe('Place a comb on a deposit');
    // The hive holding 4,-2, set by hand: a new game stalls short of it (#340).
    const deposit = { ...tended, map: { ...tended.map, cells: { ...tended.map.cells, '4,-2': { ...tended.map.cells['4,-2']!, side: 'hive' as const, hold: D(100) } } } };
    expect(goal(deposit)).toBe('Place a comb on a deposit');
    expect(goal(placed(acted(deposit, { type: 'takeDown', cell: '1,0', at: 60 * MIN }), [['comb', '4,-2']], 60 * MIN))).toBe("Take Lilith's heart");
    expect(goal(acted(deposit, { type: 'moveBuilding', from: '0,1', to: '4,-2', at: 60 * MIN }))).toBe("Take Lilith's heart");
    // Lilith fallen, Swarm is the Goal whatever stands (spec 06, Goal lines).
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});

describe('the Grimoire’s buildings (spec 04, Settled)', () => {
  const BUILDING = ['Building', 'Comb', 'Fort', 'Placement', 'Site', 'Deployment', 'Allowance'];
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Building, Comb, Fort, Placement, Site, Deployment and Allowance once the buildings panel shows', () => {
    // A new game's 160 honey pays a comb (150 on Lilith): the panel, and the entries, show from the first screen. Below that, set by hand, neither does.
    const start = plainFocusing(50);
    expect(listed({ ...start, honey: D(149) })).not.toContain('Comb');
    for (const c of BUILDING) expect(listed(start)).toContain(c);
  });

  it('keeps Honey listed once honey has been spent on a building', () => {
    // The comb raised at about 4 minutes; its honey all spent, to the last drop, is a shape play doesn't reach exactly.
    const s = advanceTo(focusing(50), 6 * MIN);
    expect(s.hive.deployed.comb).toBe(1);
    expect(listed({ ...s, honey: D(0) })).toContain('Honey');
  });
});
