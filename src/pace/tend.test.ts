import { describe, expect, it } from 'vitest';
import { advanceTo, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { planned } from '../engine/plan-edits.test-helper';
import { tend } from './cycle';

/** `state`, in tending, with ♂ credited `hours`: hours play could reach, spread to keep the test fast. */
const mars = (hours: number, state: GameState = advanceTo(habited(), 0)): GameState => ({ ...state, planetTime: { ...state.planetTime, Mars: hours * 3600 } });

/** `state`, in tending, played in a focus session on h1 until two of its plan's kinds stand, then ended and dismissed: its next mark on the plan's third kind. */
function twoDeployed(state: GameState): GameState {
  const at = state.clock!;
  let s = acted(state, { type: 'beginFocus', habit: 'h1', minutes: 50, at });
  let t = at;
  while (Object.keys(s.buildings).length < 2) s = advanceTo(s, (t += 10_000));
  return acted(s, { type: 'endFocus', at: t }, { type: 'dismiss', at: t });
}

describe('the plain player’s tending with the spur (spec 07, The kinds)', () => {
  it('keeps the default plan before ♂ grants the spur', () => {
    expect(tend(mars(0.4), 0).state.buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb'], next: 0 });
  });

  it('makes its plan comb · spur · fort · comb in the tending after, its next mark on the kind it marked', () => {
    expect(tend(mars(0.5), 0).state.buildPlan).toEqual({ kinds: ['comb', 'spur', 'fort', 'comb'], next: 0 });
    const marked = twoDeployed(mars(0.5));
    expect(marked.buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb'], next: 2 });
    expect(tend(marked, marked.clock!).state.buildPlan).toEqual({ kinds: ['comb', 'spur', 'fort', 'comb'], next: 3 });
  });

  it('leaves a plan that already holds the spur as it is', () => {
    const s = planned(mars(0.5), ['comb', 'spur', 'fort', 'comb']);
    expect(tend(s, 0).state).toBe(s);
  });
});

/** `state`, in tending, with ♀ credited `hours` and ♂ past the spur's level. */
const venus = (hours: number, state: GameState = mars(0.5)): GameState => ({ ...state, planetTime: { ...state.planetTime, Venus: hours * 3600 } });

describe('the plain player’s tending with the nectary (spec 07, The kinds)', () => {
  it('keeps its plan before ♀ grants the nectary', () => {
    expect(tend(venus(1.4), 0).state.buildPlan).toEqual({ kinds: ['comb', 'spur', 'fort', 'comb'], next: 0 });
  });

  it('adds it after its plan’s first comb in the tending after, its next mark on the kind it marked', () => {
    const s = planned(venus(1.5), ['comb', 'spur', 'fort', 'comb']);
    expect(tend(s, 0).state.buildPlan).toEqual({ kinds: ['comb', 'nectary', 'spur', 'fort', 'comb'], next: 0 });
    const marked = twoDeployed(s);
    expect(marked.buildPlan).toEqual({ kinds: ['comb', 'spur', 'fort', 'comb'], next: 2 });
    expect(tend(marked, marked.clock!).state.buildPlan).toEqual({ kinds: ['comb', 'nectary', 'spur', 'fort', 'comb'], next: 3 });
  });

  it('leaves a plan that already holds the nectary as it is', () => {
    const s = planned(venus(1.5), ['comb', 'nectary', 'spur', 'fort', 'comb']);
    expect(tend(s, 0).state).toBe(s);
  });
});

/** `state`, in tending, with ♃ credited `hours`. */
const jupiter = (hours: number, state: GameState = advanceTo(habited(), 0)): GameState => ({ ...state, planetTime: { ...state.planetTime, Jupiter: hours * 3600 } });

describe('the plain player’s tending with the nurse (spec 07, The kinds and the caste)', () => {
  it('keeps no nurses before ♃ grants the caste', () => {
    expect(tend(jupiter(2.9), 0).state.orders.nurses).toBe(0);
  });

  it('sets the nurse share to 10% in the tending after, the soldiers’ share as it was', () => {
    expect(tend(jupiter(3), 0).state.orders).toMatchObject({ soldiers: 35, nurses: 10 });
  });

  it('leaves a nurse share already set as it is', () => {
    const s = acted(jupiter(3), { type: 'setNurses', nurses: 20, at: 0 });
    expect(tend(s, 0).state).toBe(s);
  });
});
