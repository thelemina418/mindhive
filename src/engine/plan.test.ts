import { describe, expect, it } from 'vitest';
import { apply, isFocusLength, permits, planDraft, settlePlan } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';

describe('the plan', () => {
  it('opens on the first active habit and the first preset, before any plan', () => {
    expect(planDraft(habited())).toEqual({ habit: 'h1', length: 25 });
  });

  it('opens on the plan, or on no habit when the plan chose none', () => {
    expect(planDraft(acted(habited(), { type: 'setPlan', habit: 'h2', length: 'untimed', at: 0 }))).toEqual({ habit: 'h2', length: 'untimed' });
    expect(planDraft(acted(habited(), { type: 'setPlan', habit: null, length: 50, at: 0 }))).toEqual({ habit: null, length: 50 });
  });

  it('takes lengths of whole minutes from 10 to 180', () => {
    expect([9, 10, 180, 181, 25.5, NaN].map(isFocusLength)).toEqual([false, true, true, false, false, false]);
    const s = habited();
    expect(apply(s, { type: 'setPlan', length: 9, at: 0 })).toBe(s);
  });

  it('settles a new habit’s name, and says each reason Begin is refused', () => {
    const s = habited();
    expect(settlePlan(s, { habit: { name: ' Study ', planet: 'Sun' }, length: 50 })).toEqual({ habit: { name: 'Study', planet: 'Sun' }, minutes: 50, refusal: null, refusals: [] });
    expect(settlePlan(s, { habit: { name: '', planet: 'Sun' }, length: 5 }).refusals).toEqual(['nameEmpty', 'length']);
    expect(settlePlan(s, { habit: { name: 'WRITING', planet: 'Sun' }, length: 25 }).refusal).toBe('nameTaken');
    expect(settlePlan(s, { habit: { name: 'Study', planet: 'Moon' }, length: 25 }).refusal).toBe('habit');
    expect(settlePlan(s, { habit: 'h9', length: 25 }).refusal).toBe('habit');
  });

  it('begins on a new habit, making it first, and makes both the plan', () => {
    const s = acted(habited(), { type: 'beginFocus', habit: { name: 'Study', planet: 'Sun' }, minutes: null, at: 0 });
    expect(s.habits.at(-1)).toEqual({ id: 'h3', name: 'Study', planet: 'Sun', archived: false });
    expect(s.session).toMatchObject({ mode: 'focus', habit: 'h3', minutes: null });
    expect(s.plan).toEqual({ habit: 'h3', length: 'untimed' });
  });

  it('may change in focus or a breather only by its next session', () => {
    expect(permits(focusing(25), { type: 'setPlan', length: 50 })).not.toBe(true);
    expect(permits(focusing(25), { type: 'beginFocus', habit: 'h1', minutes: 25 })).not.toBe(true);
    expect(permits(habited(), { type: 'setPlan', length: 50 })).toBe(true);
  });
});
