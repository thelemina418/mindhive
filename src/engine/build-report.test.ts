import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, grimoireEntries, returnReport, type GameState } from './engine';
import { D } from './num';
import { acted, focusing } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { planned, saved } from './plan-edits.test-helper';

const MIN = 60_000;


/** `state`'s focus session played to `minutes` and ended there. */
const ended = (state: GameState, minutes: number): GameState => acted(advanceTo(state, minutes * MIN), { type: 'endFocus', at: minutes * MIN });

/** `saved(15)`'s 1,242 honey, planned with combs alone, in a second focus session begun at 15 minutes. */
const SAVED = 15;
const rich = (): GameState => acted(planned(saved(SAVED), ['comb'], SAVED * MIN), { type: 'beginFocus', habit: 'h1', minutes: 50, at: SAVED * MIN });

describe('the return report’s deployments (spec 04, Settled)', () => {
  it('counts the session’s deployments by kind after Deposits', () => {
    const s = ended(focusing(50), 50);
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
    // Three combs, 450 honey, in a minute that makes about 290 with them.
    const s = ended(rich(), SAVED + 1);
    expect(returnReport(s).find((l) => l.kind === 'honey')?.value).toMatch(/^-1\d\d$/);
  });

  it('leaves the lines out when nothing deployed or was lost', () => {
    // The plan's comb deploys at about 4 minutes; at 3 nothing has.
    const s = ended(focusing(50), 3);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
    expect(returnReport(s).map((l) => l.kind)).not.toContain('buildingsLost');
  });

  it('counts buildings lost with their ground by kind, after Deployed', () => {
    // No bees: 2,0 recovers 0.3/s against 2.818/s of push and is lost in the first step, its comb with it.
    // The plan's comb, waiting on points, takes the point freed.
    // A hand-made front, with its buildings and honey: no play reaches it. Its habit and plan are set by actions.
    const ground = { ...crafted({ '2,0': { side: 'hive', hold: D(0.1) } }, 0), honey: D(1000), buildings: { '2,0': 'comb' as const, '1,-1': 'fort' as const } };
    const habit = acted(advanceTo(ground, 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const s = ended(acted(planned(habit, ['comb']), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), 1);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'buildingsLost')).toEqual({ kind: 'buildingsLost', name: 'Buildings lost', value: '1', detail: 'comb' });
    expect(lines.map((l) => l.kind).filter((k) => ['deposits', 'deployed', 'buildingsLost', 'honey'].includes(k))).toEqual(['deposits', 'deployed', 'buildingsLost', 'honey']);
  });
});

describe('the Goal with buildings (spec 04, Settled)', () => {
  it('reads Deploy a comb on a deposit until a comb stands on one, then Take Lilith’s heart', () => {
    expect(goal(focusing(50))).toBe('Deploy a comb on a deposit');
    // A comb on plain ground does not do: the first session's stands on -1,2. Moved onto the ×4 deposit taken at 2,0, it does.
    const tended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(tended.buildings['-1,2']).toBe('comb');
    expect(goal(tended)).toBe('Deploy a comb on a deposit');
    expect(goal(acted(tended, { type: 'moveBuilding', from: '-1,2', to: '2,0', at: 50 * MIN }))).toBe("Take Lilith's heart");
    // Lilith fallen, Swarm is the Goal whatever stands (spec 06, Goal lines).
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});

describe('the Grimoire’s buildings (spec 04, Settled)', () => {
  const BUILDING = ['Building', 'Comb', 'Fort', 'Build plan', 'Deployment', 'Allowance'];
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Building, Comb, Fort, Build plan, Deployment and Allowance once the build plan shows', () => {
    const start = focusing(50);
    expect(listed(start)).not.toContain('Comb');
    const s = advance(start, 7 * 60, 'focus');
    for (const c of BUILDING) expect(listed(s)).toContain(c);
  });

  it('keeps Honey listed once honey has been spent on a building', () => {
    // The first comb deployed at 6 minutes; its honey all spent, to the last drop, is a shape play doesn't reach exactly.
    const s = advanceTo(focusing(50), 6 * MIN);
    expect(s.hive.deployed.comb).toBe(1);
    expect(listed({ ...s, honey: D(0) })).toContain('Honey');
  });
});
