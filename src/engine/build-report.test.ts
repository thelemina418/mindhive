import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, grimoireEntries, LILITH_HEART, returnReport, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { focusingPlanned, planned } from './plan-edits.test-helper';

const MIN = 60_000;


/** `state`'s focus session played to `minutes` and ended there. */
const ended = (state: GameState, minutes: number): GameState => acted(advanceTo(state, minutes * MIN), { type: 'endFocus', at: minutes * MIN });

describe('the return report’s deployments (spec 04, Settled)', () => {
  it('counts the session’s deployments by kind after Deposits', () => {
    const s = ended(focusing(50), 50);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '2', detail: 'comb · fort' });
    expect(lines.map((l) => l.kind)).toEqual(['header', 'ground', 'deposits', 'deployed', 'honey', 'bees', 'lilith', 'stall', 'banked']);
  });

  it('names a kind deployed more than once with its count', () => {
    const s = ended({ ...focusingPlanned(habited(), ['comb'], 50), honey: D(1000) }, 1);
    expect(returnReport(s).find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: '3 combs' });
  });

  it('shows honey spent past what was made as a fall', () => {
    // Three combs, 450 honey, in a minute that makes about 100 with them.
    const rich = { ...planned(habited(), ['comb']), honey: D(1000) };
    const s = ended(acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), 1);
    expect(returnReport(s).find((l) => l.kind === 'honey')?.value).toMatch(/^-3\d\d$/);
  });

  it('leaves the lines out when nothing deployed or was lost', () => {
    const s = ended(focusing(50), 5);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
    expect(returnReport(s).map((l) => l.kind)).not.toContain('buildingsLost');
  });

  it('counts buildings lost with their ground by kind, after Deployed', () => {
    // No bees: 2,0 recovers 0.3/s against 2.818/s of push and is lost in the first step, its comb with it.
    // The plan's comb, waiting on points, takes the point freed.
    const ground = crafted({ '2,0': { side: 'hive', hold: D(0.1) } }, 0);
    const start = { ...planned(habited(), ['comb']), map: ground.map, hive: ground.hive, honey: D(1000), buildings: { '2,0': 'comb' as const, '1,-1': 'fort' as const } };
    const s = ended(acted(start, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), 1);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'buildingsLost')).toEqual({ kind: 'buildingsLost', name: 'Buildings lost', value: '1', detail: 'comb' });
    expect(lines.map((l) => l.kind).filter((k) => ['deposits', 'deployed', 'buildingsLost', 'honey'].includes(k))).toEqual(['deposits', 'deployed', 'buildingsLost', 'honey']);
  });
});

describe('the Goal with buildings (spec 04, Settled)', () => {
  it('reads Deploy a comb on a deposit until a comb stands on one, then Take Lilith’s heart', () => {
    const s = crafted({ '1,0': { yield: 4 } });
    expect(goal(s)).toBe('Deploy a comb on a deposit');
    // A comb on plain ground does not do.
    expect(goal({ ...s, buildings: { '0,1': 'comb' } })).toBe('Deploy a comb on a deposit');
    expect(goal({ ...s, buildings: { '1,0': 'comb' } })).toBe("Take Lilith's heart");
    // Lilith fallen, her fall is the Goal whatever stands.
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Lilith has fallen');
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
    // All of it spent: a shape play barely reaches.
    const s = focusing(50);
    expect(listed({ ...s, honey: D(0), hive: { ...s.hive, deployed: { comb: 1, fort: 0 } } })).toContain('Honey');
  });
});
