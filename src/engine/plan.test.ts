import { describe, expect, it } from 'vitest';
import { advanceTo, apply, isFocusLength, lastLabel, permits, planDraft, plannedBegin, settlePlan } from './engine';
import { acted, focusing, habited } from './cadence.test-helper';

describe('the plan', () => {
  it('opens on no planet and the first preset, before any plan', () => {
    expect(planDraft(habited())).toEqual({ planet: null, habit: null, length: 25 });
    expect(plannedBegin(habited())).toBeNull();
  });

  it('opens on the plan: its planet, its label or none, and its length', () => {
    expect(planDraft(acted(habited(), { type: 'setPlan', planet: 'Mars', habit: 'h2', length: 'untimed', at: 0 }))).toEqual({ planet: 'Mars', habit: 'h2', length: 'untimed' });
    expect(planDraft(acted(habited(), { type: 'setPlan', planet: 'Sun', habit: null, length: 50, at: 0 }))).toEqual({ planet: 'Sun', habit: null, length: 50 });
  });

  it('takes lengths of whole minutes from 10 to 180', () => {
    expect([9, 10, 180, 181, 25.5, NaN].map(isFocusLength)).toEqual([false, true, true, false, false, false]);
    const s = habited();
    expect(apply(s, { type: 'setPlan', length: 9, at: 0 })).toBe(s);
  });

  it('begins no session without a planet, and one without a habit', () => {
    const s = habited();
    expect(settlePlan(s, { planet: null, habit: null, length: 25 }).refusal).toBe('planet');
    expect(plannedBegin(acted(s, { type: 'setPlan', length: 25, at: 0 }))).toBeNull();
    const planned = acted(s, { type: 'setPlan', planet: 'Venus', length: 25, at: 0 });
    expect(plannedBegin(planned)).toEqual({ planet: 'Venus', habit: null, minutes: 25 });
    expect(acted(planned, { type: 'beginFocus', ...plannedBegin(planned)!, at: 0 }).session).toMatchObject({ mode: 'focus', planet: 'Venus', habit: null });
  });

  it('settles a new habit’s name, and says each reason Begin is refused', () => {
    const s = habited();
    expect(settlePlan(s, { planet: 'Sun', habit: { name: ' Study ' }, length: 50 })).toEqual({ planet: 'Sun', habit: { name: 'Study' }, minutes: 50, refusal: null, refusals: [] });
    expect(settlePlan(s, { planet: null, habit: { name: '' }, length: 5 }).refusals).toEqual(['planet', 'nameEmpty', 'length']);
    expect(settlePlan(s, { planet: 'Sun', habit: { name: 'WRITING' }, length: 25 }).refusal).toBe('nameTaken');
    expect(settlePlan(s, { planet: 'Moon', habit: 'h9', length: 25 }).refusal).toBe('habit');
    // Writing is under ☽: it labels no session given to another planet.
    expect(settlePlan(s, { planet: 'Mars', habit: 'h1', length: 25 }).refusal).toBe('habit');
    expect(permits(s, { type: 'beginFocus', planet: 'Mars', habit: 'h1', minutes: 25 })).not.toBe(true);
  });

  it('drops a label that is not under the planet chosen', () => {
    const s = acted(habited(), { type: 'setPlan', planet: 'Moon', habit: 'h1', length: 25, at: 0 });
    expect(acted(s, { type: 'setPlan', planet: 'Mars', at: 0 }).plan).toEqual({ planet: 'Mars', habit: null, length: 25 });
  });

  it('begins on a new habit, making it first under the planet, and makes all of it the plan', () => {
    const s = acted(habited(), { type: 'beginFocus', planet: 'Moon', habit: { name: 'Study' }, minutes: null, at: 0 });
    expect(s.habits.at(-1)).toEqual({ id: 'h3', name: 'Study', planet: 'Moon', archived: false });
    expect(s.session).toMatchObject({ mode: 'focus', planet: 'Moon', habit: 'h3', minutes: null });
    expect(s.plan).toEqual({ planet: 'Moon', habit: 'h3', length: 'untimed' });
  });

  it('knows the label a planet’s last session carried, while the habit is still under it', () => {
    const at = 15 * 60_000;
    const s = acted(advanceTo(focusing(null, 'h1'), at), { type: 'endFocus', at });
    expect([lastLabel(s, 'Moon'), lastLabel(s, 'Mars')]).toEqual(['h1', null]);
    expect(lastLabel(acted(s, { type: 'moveHabit', habit: 'h1', planet: 'Mars', at }), 'Moon')).toBeNull();
  });

  it('may change in focus or a breather only by its next session', () => {
    expect(permits(focusing(25), { type: 'setPlan', length: 50 })).not.toBe(true);
    expect(permits(focusing(25), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25 })).not.toBe(true);
    expect(permits(habited(), { type: 'setPlan', length: 50 })).toBe(true);
  });
});
