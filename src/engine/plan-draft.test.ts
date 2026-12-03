/** The Plan draft (#153): one rule settles a habit, Hour and length, for the sheet and the engine alike. */
import { describe, expect, it } from 'vitest';
import { apply, changePlan, initialState, planDraft, settlePlan, type GameState, type PlanDraft } from './engine';

/** ♂ and ♃ unsealed; Running ♂ (h1) and Reading ☽ (h2). */
const two = (): GameState => {
  const s = apply({ ...initialState(), unsealed: ['Mars', 'Jupiter'] }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });
  return apply(s, { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 });
};

const draft = (d: Partial<PlanDraft> = {}): PlanDraft => ({ habit: null, hour: null, length: 25, ...d });

describe('settlePlan', () => {
  describe('the Hour it levels', () => {
    it('is the Hour chosen, whatever the habit', () => {
      expect(settlePlan(two(), draft({ habit: 'h1', hour: 'Jupiter' }))).toMatchObject({ hour: 'Jupiter', levels: 'Jupiter' });
    });

    it('with none chosen, is the habit’s planet, which the plan then keeps', () => {
      expect(settlePlan(two(), draft({ habit: 'h1' }))).toMatchObject({ hour: 'Mars', levels: 'Mars' });
      expect(settlePlan(two(), draft({ habit: { name: 'Swimming', planet: 'Jupiter' } }))).toMatchObject({ hour: 'Jupiter', levels: 'Jupiter' });
    });

    it('is never ☉: a ☉ habit with none chosen has ☽ stand in, kept by no plan', () => {
      const s = apply(two(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
      expect(settlePlan(s, draft({ habit: 'h3' }))).toMatchObject({ hour: null, levels: 'Moon', refusal: null });
    });

    it('with no habit and none chosen, has ☽ stand in for this session only', () => {
      expect(settlePlan(two(), draft())).toMatchObject({ hour: null, levels: 'Moon', refusal: null });
    });
  });

  describe('is ready', () => {
    it.each<[string, Partial<PlanDraft>, number | null]>([
      ['an existing habit', { habit: 'h1' }, 25],
      ['no habit', { habit: null }, 25],
      ['a new habit with a free name', { habit: { name: ' Swimming ', planet: 'Sun' } }, 25],
      ['a custom length', { length: 37 }, 37],
      ['untimed', { length: 'untimed' }, null],
    ])('with %s', (_, d, minutes) => {
      expect(settlePlan(two(), draft(d))).toMatchObject({ refusal: null, minutes });
    });

    it('gives a new habit’s name trimmed', () => {
      expect(settlePlan(two(), draft({ habit: { name: ' Swimming ', planet: 'Sun' } })).habit).toEqual({ name: 'Swimming', planet: 'Sun' });
    });
  });

  describe('refuses', () => {
    it.each<[string, Partial<PlanDraft>, string]>([
      ['a new habit with no name', { habit: { name: '  ', planet: 'Sun' } }, 'nameEmpty'],
      ['a new habit with a name another has, ignoring case', { habit: { name: ' running', planet: 'Sun' } }, 'nameTaken'],
      ['a new habit on a planet that may not take one', { habit: { name: 'Swimming', planet: 'Mars' } }, 'habit'],
      ['an unknown habit', { habit: 'h9' }, 'habit'],
      ['a length out of bounds', { length: 9 }, 'length'],
      ['a length not whole', { length: 12.5 }, 'length'],
      ['a length that does not read', { length: NaN }, 'length'],
      ['☉ as the Hour', { hour: 'Sun' }, 'hour'],
      ['a sealed planet as the Hour', { hour: 'Saturn' }, 'hour'],
    ])('%s', (_, d, refusal) => {
      expect(settlePlan(two(), draft(d)).refusal).toBe(refusal);
    });

    it('an archived habit', () => {
      const s = apply(two(), { type: 'archiveHabit', habit: 'h2', at: 0 });
      expect(settlePlan(s, draft({ habit: 'h2' })).refusal).toBe('habit');
    });
  });
});

describe('changePlan', () => {
  it('leaves the fields not given as they were', () => {
    expect(changePlan(two(), draft({ habit: 'h1', hour: 'Jupiter' }), { length: 'untimed' })).toEqual(draft({ habit: 'h1', hour: 'Jupiter', length: 'untimed' }));
  });

  it('with no Hour chosen, takes the first existing habit chosen’s planet, and keeps it', () => {
    const first = changePlan(two(), draft(), { habit: 'h2' });
    expect(first.hour).toBe('Moon');
    expect(changePlan(two(), first, { habit: 'h1' })).toMatchObject({ habit: 'h1', hour: 'Moon' });
  });

  it('keeps an Hour already chosen when the habit changes', () => {
    expect(changePlan(two(), draft({ habit: 'h1', hour: 'Jupiter' }), { habit: 'h2' }).hour).toBe('Jupiter');
  });

  it('changes the Hour when one is chosen', () => {
    expect(changePlan(two(), draft({ habit: 'h1', hour: 'Mars' }), { hour: 'Jupiter' }).hour).toBe('Jupiter');
  });

  it('a new habit only stands in: it never sets the Hour', () => {
    const making = changePlan(two(), draft(), { habit: { name: '', planet: 'Jupiter' } });
    expect(making.hour).toBeNull();
    expect(settlePlan(two(), making).levels).toBe('Jupiter');
  });

  it('a ☉ habit leaves the Hour unchosen', () => {
    const s = apply(two(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
    expect(changePlan(s, draft(), { habit: 'h3' }).hour).toBeNull();
  });
});

describe('planDraft: what the Begin focus sheet opens on', () => {
  it('the plan’s habit, Hour and length', () => {
    expect(planDraft({ ...two(), plan: { habit: 'h2', hour: 'Jupiter', length: 50 } })).toEqual({ habit: 'h2', hour: 'Jupiter', length: 50 });
  });

  it('no habit when the plan chose none', () => {
    expect(planDraft({ ...two(), plan: { habit: null, hour: null, length: 'untimed' } })).toEqual({ habit: null, hour: null, length: 'untimed' });
  });

  it('a new plan: the first active habit, no Hour, and the first preset', () => {
    expect(planDraft(two())).toEqual({ habit: 'h1', hour: null, length: 25 });
    const archived = apply(two(), { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(planDraft(archived).habit).toBe('h2');
  });

  it('a plan whose habit is unknown opens on the first active habit', () => {
    expect(planDraft({ ...two(), plan: { habit: 'h9', hour: null, length: 50 } })).toEqual({ habit: 'h1', hour: null, length: 50 });
  });

  it('no habit when there are none', () => {
    expect(planDraft(initialState())).toEqual({ habit: null, hour: null, length: 25 });
  });
});

describe('setPlan with a habit still being made', () => {
  it('keeps the plan’s habit and Hour, and still takes the length', () => {
    const s = apply(two(), { type: 'setPlan', habit: 'h2', hour: 'Jupiter', length: 50, at: 0 });
    const next = apply(s, { type: 'setPlan', habit: { name: 'Swim', planet: 'Sun' }, length: 90, at: 0 });
    expect(next.plan).toEqual({ habit: 'h2', hour: 'Jupiter', length: 90 });
  });

  it('never saves the habit being made', () => {
    const s = two();
    expect(apply(s, { type: 'setPlan', habit: { name: 'Swim', planet: 'Jupiter' }, at: 0 }).plan).toEqual(s.plan);
  });
});

describe('beginFocus with a new habit', () => {
  it('creates the habit with the next id, begins on it, and plans it, in one action', () => {
    const s = apply(two(), { type: 'beginFocus', habit: { name: ' Swimming ', planet: 'Jupiter' }, minutes: 50, at: 0 });
    expect(s.habits.at(-1)).toEqual({ id: 'h3', name: 'Swimming', planet: 'Jupiter', archived: false });
    expect(s.session).toMatchObject({ mode: 'focus', habit: 'h3', minutes: 50, hour: 'Jupiter' });
    expect(s.plan).toEqual({ habit: 'h3', hour: 'Jupiter', length: 50 });
  });

  it('keeps an Hour chosen', () => {
    const s = apply(two(), { type: 'beginFocus', habit: { name: 'Swimming', planet: 'Sun' }, minutes: null, hour: 'Mars', at: 0 });
    expect(s.session).toMatchObject({ mode: 'focus', habit: 'h3', hour: 'Mars' });
  });

  it.each<[string, Extract<Parameters<typeof apply>[1], { type: 'beginFocus' }>]>([
    ['an empty name', { type: 'beginFocus', habit: { name: ' ', planet: 'Sun' }, minutes: 25, at: 0 }],
    ['a name taken', { type: 'beginFocus', habit: { name: 'READING', planet: 'Sun' }, minutes: 25, at: 0 }],
    ['a planet that may not take one', { type: 'beginFocus', habit: { name: 'Swim', planet: 'Mars' }, minutes: 25, at: 0 }],
    ['a length out of bounds', { type: 'beginFocus', habit: { name: 'Swim', planet: 'Sun' }, minutes: 9, at: 0 }],
    ['an Hour that may not be one', { type: 'beginFocus', habit: { name: 'Swim', planet: 'Sun' }, minutes: 25, hour: 'Sun', at: 0 }],
  ])('is refused for %s, creating nothing', (_, action) => {
    const s = two();
    expect(apply(s, action)).toBe(s);
  });

  it('is refused outside tending, creating nothing', () => {
    const focusing = apply(two(), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    expect(apply(focusing, { type: 'beginFocus', habit: { name: 'Swim', planet: 'Sun' }, minutes: 25, at: 0 })).toBe(focusing);
  });
});
