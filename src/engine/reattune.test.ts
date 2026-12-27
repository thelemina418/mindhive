import { describe, expect, it } from 'vitest';
import { advanceTo, attunablePlanets, attuningTo, dayView, mayRestore, permits, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith a cell from falling, with Writing (h1) on ☽ and Running (h2) on ♂. */
const habited = (): GameState =>
  acted(advanceTo(lastCell(), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });

/** `state`'s Lilith fallen in a 15-minute session on Writing, the hive swarming by itself to Gamaliel, its report dismissed. */
const swarmed = (state = habited()): GameState => {
  const s = acted(state, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

const planetOf = (s: GameState, id: string) => s.habits.find((h) => h.id === id)?.planet;

describe('re-attuning a habit (spec 06, Between shells; ADR 0011, 0028)', () => {
  it('is taken in any tending, mid-attempt included, and waits in focus', () => {
    expect(permits(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toBe(true);
    const focus = acted(habited(), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(permits(focus, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toEqual({ waits: 'focus' });
  });

  it('waits for the swarm: the habit stays on its planet till then, and moves as the hive arrives, every planet’s time where it was', () => {
    const waiting = acted(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 });
    expect(planetOf(waiting, 'h1')).toBe('Moon');
    expect(attuningTo(waiting, 'h1')).toBe('Venus');
    const moved = swarmed(waiting);
    expect(planetOf(moved, 'h1')).toBe('Venus');
    expect(attuningTo(moved, 'h1')).toBeNull();
    expect(moved.planetTime.Moon).toBeGreaterThan(0);
    expect(moved.planetTime.Venus ?? 0).toBeLessThan(moved.planetTime.Moon!);
  });

  it('leaves its past sessions on the day view on the planet they were credited to', () => {
    const day = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
    const before = swarmed();
    const moved = swarmed(acted(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 }));
    expect(dayView(before, day, day(0)).blocks).toEqual([{ kind: 'session', start: 0, end: AT, habit: 'Writing', planet: 'Moon', credited: 15 * 60 }]);
    expect(dayView(moved, day, day(0)).blocks[0]).toMatchObject({ habit: 'Writing', start: 0, end: AT });
  });

  it('moves a habit onto ☉ like any planet (ADR 0013); its own planet sets the waiting move aside', () => {
    const sun = acted(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Sun', at: 0 });
    expect(attuningTo(sun, 'h1')).toBe('Sun');
    const back = acted(sun, { type: 'reattuneHabit', habit: 'h1', planet: 'Moon', at: 0 });
    expect(attuningTo(back, 'h1')).toBeNull();
    expect(planetOf(swarmed(back), 'h1')).toBe('Moon');
  });

  it('is refused to a planet holding another habit or awaited by one, to its own planet with nothing waiting, and for an archived or unknown habit', () => {
    const b = swarmed();
    expect(permits(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars' })).toEqual({ refused: true });
    expect(permits(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Moon' })).toEqual({ refused: true });
    expect(permits(b, { type: 'reattuneHabit', habit: 'h9', planet: 'Venus' })).toEqual({ refused: true });
    const awaited = acted(b, { type: 'reattuneHabit', habit: 'h2', planet: 'Venus', at: AT });
    expect(permits(awaited, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus' })).toEqual({ refused: true });
    expect(attunablePlanets(awaited)).not.toContain('Venus');
    const archived = acted(b, { type: 'archiveHabit', habit: 'h2', at: AT });
    expect(permits(archived, { type: 'reattuneHabit', habit: 'h2', planet: 'Venus' })).toEqual({ refused: true });
    // An archived habit's planet is free: another may move onto it, at the swarm.
    expect(permits(archived, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars' })).toBe(true);
  });

  it('is set aside with the habit when it is archived', () => {
    const waiting = acted(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 });
    expect(attuningTo(acted(waiting, { type: 'archiveHabit', habit: 'h1', at: 0 }), 'h1')).toBeNull();
  });
});

describe('a planet freed by archiving (spec 06, Between shells; ADR 0011)', () => {
  /** Lilith a cell from falling, Running (h2) archived: ♂ freed during the attempt. */
  const freed = (): GameState => acted(habited(), { type: 'archiveHabit', habit: 'h2', at: 0 });

  it('waits through the attempt', () => {
    expect(attunablePlanets(freed())).not.toContain('Mars');
    expect(permits(freed(), { type: 'createHabit', name: 'Swimming', planet: 'Mars' })).toEqual({ refused: true });
    expect(mayRestore(freed(), 'h2')).toBe(false);
  });

  it('takes a new habit after the swarm, or its own back', () => {
    const b = swarmed(freed());
    expect(attunablePlanets(b)).toContain('Mars');
    expect(acted(b, { type: 'createHabit', name: 'Swimming', planet: 'Mars', at: AT }).habits.at(-1)).toMatchObject({ name: 'Swimming', planet: 'Mars' });
    expect(acted(b, { type: 'restoreHabit', habit: 'h2', at: AT }).habits[1]).toMatchObject({ planet: 'Mars', archived: false });
  });

  it('taken and freed again, waits for the next swarm, and a habit may be re-attuned to it for then', () => {
    const b = acted(swarmed(freed()), { type: 'createHabit', name: 'Swimming', planet: 'Mars', at: AT }, { type: 'archiveHabit', habit: 'h3', at: AT });
    expect(attunablePlanets(b)).not.toContain('Mars');
    expect(attuningTo(acted(b, { type: 'reattuneHabit', habit: 'h1', planet: 'Mars', at: AT }), 'h1')).toBe('Mars');
  });

  it('starts the count again at the swarm: a planet holding a habit as the shell arrives waits, one holding none takes a habit at once', () => {
    const arrived = swarmed(acted(habited(), { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 }));
    expect(arrived.heldSinceSwarm).toEqual(['Mars', 'Venus']);
    const archived = acted(arrived, { type: 'archiveHabit', habit: 'h2', at: AT });
    expect(attunablePlanets(archived)).not.toContain('Mars');
    expect(attunablePlanets(archived)).toContain('Moon');
  });
});
