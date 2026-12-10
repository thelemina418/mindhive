import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, grimoireEntries, returnReport, type GameState } from './engine';
import { D } from './num';
import { acted, focusing as plainFocusing, habited } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { focusingPlaced, placed, saved } from './saved.test-helper';

const MIN = 60_000;


/** A fresh game's first focus session of `minutes` with a comb marked on 0,1 and a fort on 1,0. */
const focusing = (minutes: number): GameState => focusingPlaced(habited(), [['comb', '0,1'], ['fort', '1,0']], minutes);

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
  it('counts the session’s deployments by kind after Deposits', () => {
    const s = ended(focusing(60), 60);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '2', detail: 'comb · fort' });
    // The front doesn't stall in the first session, so the report has no stall line; ☉ and ☽ reach level 1 at half an hour (spec 07).
    expect(lines.map((l) => l.kind)).toEqual(['header', 'ground', 'deposits', 'deployed', 'honey', 'bees', 'heart', 'level', 'level', 'banked']);
  });

  it('names a kind deployed more than once with its count', () => {
    const s = ended(rich(), SAVED + 1);
    expect(returnReport(s).find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: '3 combs' });
  });

  it('shows honey spent past what was made as a fall', () => {
    // Three combs, 450 honey, in a minute that makes about 160 with them.
    const s = ended(rich(), SAVED + 1);
    expect(returnReport(s).find((l) => l.kind === 'honey')?.value).toMatch(/^-2\d\d$/);
  });

  it('leaves the lines out when nothing deployed or was lost', () => {
    // The comb is raised at about 5 minutes; at 3 nothing has.
    const s = ended(focusing(50), 3);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
    expect(returnReport(s).map((l) => l.kind)).not.toContain('buildingsLost');
  });

  it('counts buildings lost with their ground by kind, after Deployed', () => {
    // No bees: 2,0 recovers 0.3/s against 0.3481/s of push (push.test.ts) and, at 0.01, is lost in the first step, its comb with it.
    // A comb site on 1,0, waiting on points, takes the point freed.
    // A hand-made front, with its buildings and honey: no play reaches it. Its habit and site are set by actions.
    const ground = { ...crafted({ '2,0': { side: 'hive', hold: D(0.01) } }, 0), honey: D(1000), buildings: { '2,0': 'comb' as const, '1,-1': 'fort' as const } };
    const habit = acted(advanceTo(ground, 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const s = ended(acted(placed(habit, [['comb', '1,0']]), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), 1);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'buildingsLost')).toEqual({ kind: 'buildingsLost', name: 'Buildings lost', value: '1', detail: 'comb' });
    expect(lines.map((l) => l.kind).filter((k) => ['deposits', 'deployed', 'buildingsLost', 'honey'].includes(k))).toEqual(['deposits', 'deployed', 'buildingsLost', 'honey']);
  });
});

describe('the Goal with buildings (spec 04, Settled)', () => {
  it('reads Place a comb on a deposit from the buildings panel until a comb stands on one, then Take Lilith’s heart', () => {
    // No honey yet, so no buildings panel: the comb's line waits for it (#305).
    expect(goal(plainFocusing(50))).toBe("Take Lilith's heart");
    // A comb on plain ground does not do: the first session's stands on 0,1. Nor does a comb site on the ×4 deposit 4,-2 before it is raised. Moved onto it, the comb does.
    // The hive holds 4,-2 by the end of an hour's session.
    const tended = acted(advanceTo(focusing(60), 60 * MIN), { type: 'endFocus', at: 60 * MIN }, { type: 'dismiss', at: 60 * MIN });
    expect(tended.buildings['0,1']).toBe('comb');
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal(placed(acted(tended, { type: 'takeDown', cell: '1,0', at: 60 * MIN }), [['comb', '4,-2']], 60 * MIN))).toBe("Take Lilith's heart");
    expect(goal({ ...tended, sites: { '4,-2': 'comb' } })).toBe('Place a comb on a deposit');
    expect(goal(acted(tended, { type: 'moveBuilding', from: '0,1', to: '4,-2', at: 60 * MIN }))).toBe("Take Lilith's heart");
    // Lilith fallen, Swarm is the Goal whatever stands (spec 06, Goal lines).
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});

describe('the Grimoire’s buildings (spec 04, Settled)', () => {
  const BUILDING = ['Building', 'Comb', 'Fort', 'Placement', 'Site', 'Deployment', 'Allowance'];
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Building, Comb, Fort, Placement, Site, Deployment and Allowance once the buildings panel shows', () => {
    const start = plainFocusing(50);
    expect(listed(start)).not.toContain('Comb');
    const s = advance(start, 7 * 60, 'focus');
    for (const c of BUILDING) expect(listed(s)).toContain(c);
  });

  it('keeps Honey listed once honey has been spent on a building', () => {
    // The first comb raised by 6 minutes; its honey all spent, to the last drop, is a shape play doesn't reach exactly.
    const s = advanceTo(focusing(50), 6 * MIN);
    expect(s.hive.deployed.comb).toBe(1);
    expect(listed({ ...s, honey: D(0) })).toContain('Honey');
  });
});
