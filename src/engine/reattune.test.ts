import { describe, expect, it } from 'vitest';
import { advanceTo, attunablePlanets, dayView, mayRestore, permits, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith a cell from falling, with Writing (h1) on ☽ and Running (h2) on ♂. */
const habited = (): GameState =>
  acted(advanceTo(lastCell(), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });

/** `state`'s Lilith fallen in a 15-minute session on Writing, its report dismissed: tending, Swarm offered. */
const fallen = (state = habited()): GameState => {
  const s = acted(state, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/** `state` fallen and swarmed: the bivouac. */
const bivouac = (state = habited()): GameState => acted(fallen(state), { type: 'swarm', at: AT });

describe('re-attuning a habit (spec 06, The bivouac; ADR 0011)', () => {
  it('is refused outside the bivouac', () => {
    expect(permits(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toEqual({ refused: true });
    expect(permits(fallen(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toEqual({ refused: true });
    const left = acted(bivouac(), { type: 'leaveBivouac', at: AT });
    expect(permits(left, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toEqual({ refused: true });
  });

  it('moves a habit to a free planet in the bivouac, every planet’s time where it was', () => {
    const b = bivouac();
    expect(b.planetTime).toEqual({ Sun: 15 * 60, Moon: 15 * 60 });
    const moved = acted(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: AT });
    expect(moved.habits.find((h) => h.id === 'h1')).toEqual({ id: 'h1', name: 'Writing', planet: 'Venus', archived: false });
    expect(moved.planetTime).toEqual(b.planetTime);
    expect(moved.history).toEqual(b.history);
  });

  it('leaves its past sessions on the day view on the planet they were credited to', () => {
    const day = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
    const moved = acted(bivouac(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: AT });
    expect(dayView(moved, day, day(0)).blocks).toEqual([{ kind: 'session', start: 0, end: AT, habit: 'Writing', planet: 'Moon', credited: 15 * 60 }]);
  });

  it('moves a habit onto ☉ like any planet (ADR 0013), and back', () => {
    const sun = acted(bivouac(), { type: 'reattuneHabit', habit: 'h1', planet: 'Sun', at: AT });
    expect(sun.habits.find((h) => h.id === 'h1')?.planet).toBe('Sun');
    expect(acted(sun, { type: 'reattuneHabit', habit: 'h1', planet: 'Moon', at: AT }).habits.find((h) => h.id === 'h1')?.planet).toBe('Moon');
  });

  it('is refused to a planet holding another habit, to its own planet, and for an archived or unknown habit', () => {
    const b = bivouac();
    expect(permits(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars' })).toEqual({ refused: true });
    expect(permits(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Moon' })).toEqual({ refused: true });
    expect(permits(b, { type: 'reattuneHabit', habit: 'h9', planet: 'Venus' })).toEqual({ refused: true });
    const archived = acted(b, { type: 'archiveHabit', habit: 'h2', at: AT });
    expect(permits(archived, { type: 'reattuneHabit', habit: 'h2', planet: 'Venus' })).toEqual({ refused: true });
    // An archived habit's planet is free: another may move onto it.
    expect(permits(archived, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars' })).toBe(true);
  });
});

describe('a planet freed by archiving (spec 06, The bivouac; ADR 0011)', () => {
  /** Lilith a cell from falling, Running (h2) archived: ♂ freed during the attempt. */
  const freed = (): GameState => acted(habited(), { type: 'archiveHabit', habit: 'h2', at: 0 });

  it('waits through the attempt, the swarm included', () => {
    expect(attunablePlanets(freed())).not.toContain('Mars');
    expect(permits(fallen(freed()), { type: 'createHabit', name: 'Swimming', planet: 'Mars' })).toEqual({ refused: true });
    expect(mayRestore(fallen(freed()), 'h2')).toBe(false);
  });

  it('takes a new habit in the bivouac, or its own back', () => {
    const b = bivouac(freed());
    expect(attunablePlanets(b)).toContain('Mars');
    expect(acted(b, { type: 'createHabit', name: 'Swimming', planet: 'Mars', at: AT }).habits.at(-1)).toMatchObject({ name: 'Swimming', planet: 'Mars' });
    expect(acted(b, { type: 'restoreHabit', habit: 'h2', at: AT }).habits[1]).toMatchObject({ planet: 'Mars', archived: false });
  });

  it('takes one, is freed again in the bivouac, and takes another there', () => {
    const b = acted(bivouac(freed()), { type: 'createHabit', name: 'Swimming', planet: 'Mars', at: AT }, { type: 'archiveHabit', habit: 'h3', at: AT });
    expect(acted(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars', at: AT }).habits[0]!.planet).toBe('Mars');
  });

  it('waits again once the bivouac is left, while a planet holding nothing as it is left takes a habit at once', () => {
    const left = acted(bivouac(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: AT }, { type: 'leaveBivouac', at: AT });
    expect(left.heldSinceBivouac).toEqual(['Mars', 'Venus']);
    const archived = acted(left, { type: 'archiveHabit', habit: 'h2', at: AT });
    expect(attunablePlanets(archived)).not.toContain('Mars');
    expect(attunablePlanets(archived)).toContain('Moon');
  });
});
