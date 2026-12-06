import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, grimoireEntries, LILITH_HEART, returnReport, type BuildingKind, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';

const MIN = 60_000;

/** `state` with its build plan written by hand: the plan's edits are a later ticket's. */
const planned = (state: GameState, kinds: BuildingKind[]): GameState => ({ ...state, buildPlan: { kinds, next: 0 } });

/** `state`'s focus session played to `minutes` and ended there. */
const ended = (state: GameState, minutes: number): GameState => acted(advanceTo(state, minutes * MIN), { type: 'endFocus', at: minutes * MIN });

describe('the return report’s deployments (spec 04, Settled)', () => {
  it('counts the session’s deployments by kind after Deposits', () => {
    const s = ended(focusing(50), 50);
    const lines = returnReport(s);
    expect(lines.find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '1', detail: 'comb' });
    expect(lines.map((l) => l.kind)).toEqual(['header', 'ground', 'deployed', 'honey', 'bees', 'lilith', 'stall', 'banked']);
  });

  it('names a kind deployed more than once with its count', () => {
    const s = ended({ ...planned(focusing(50), ['comb']), honey: D(1000) }, 1);
    expect(returnReport(s).find((l) => l.kind === 'deployed')).toEqual({ kind: 'deployed', name: 'Deployed', value: '3', detail: '3 combs' });
  });

  it('shows honey spent past what was made as a fall', () => {
    // Three combs, 450 honey, in a minute that makes about 100 with them.
    const rich = { ...planned(habited(), ['comb']), honey: D(1000) };
    const s = ended(acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 }), 1);
    expect(returnReport(s).find((l) => l.kind === 'honey')?.value).toMatch(/^-3\d\d$/);
  });

  it('leaves the line out when nothing deployed', () => {
    const s = ended(focusing(50), 5);
    expect(returnReport(s).map((l) => l.kind)).not.toContain('deployed');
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
  const BUILDING = ['Building', 'Comb', 'Build plan', 'Deployment', 'Allowance'];
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Building, Comb, Build plan, Deployment and Allowance once the build plan shows', () => {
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
