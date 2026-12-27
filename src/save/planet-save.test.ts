import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advanceTo, almanac, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { beforePlanets, fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;
const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });
const load = (state: unknown): GameState => createSaveStore(fakeStorage({ [KEY]: text(state, 45) })).load()!;
/** UTC days, so the tests read no timezone. */
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Fifty minutes on Writing (☽, h1), then 25 given to ☉ with no habit, in tending: Running (♂, h2) is idle, and Letters (☽, h3) archived. */
const lived = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  const end = at + 25 * MIN;
  const sun = acted(advanceTo(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at }), end), { type: 'endFocus', at: end }, { type: 'dismiss', at: end });
  return acted(sun, { type: 'createHabit', name: 'Letters', planet: 'Moon', at: end }, { type: 'archiveHabit', habit: 'h3', at: end });
};
/** `lived` as version 45 saved it, with `change` over it. */
const v45 = (change: Record<string, unknown> = {}, state = lived()): Record<string, unknown> => ({ ...beforePlanets(state), heldSinceSwarm: ['Moon', 'Mars'], ...change });

describe('version 46 of the save: a session is given to a planet (ADR 0037; spec 10, part 1; #531)', () => {
  it('finds every planet’s time and the history as they were, and leaves all the rest', () => {
    const was = lived();
    // The last session had no habit, so no planet is chosen.
    expect(load(v45())).toEqual({ ...was, plan: { planet: null, habit: null, length: 25 } });
    expect(was.planetTime).toEqual({ Sun: 75 * 60, Moon: 50 * 60 });
  });

  it('moves a habit that waited for the swarm at once, and no credited second with it', () => {
    const was = lived();
    const s = load(v45({ attuning: { h1: 'Venus' }, plan: { habit: 'h1', length: 50 } }));
    expect(s.habits[0]).toMatchObject({ id: 'h1', planet: 'Venus' });
    expect(s.planetTime).toEqual(was.planetTime);
    expect(s.history).toEqual(was.history);
    expect(almanac(s, day).planets.filter((p) => p.total > 0).map((p) => [p.planet, p.total])).toEqual([['Sun', 25 * 60], ['Moon', 50 * 60]]);
    // The plan goes with its habit, so it may still begin.
    expect(s.plan).toEqual({ planet: 'Venus', habit: 'h1', length: 50 });
    expect(s).not.toHaveProperty('attuning');
    expect(s).not.toHaveProperty('heldSinceSwarm');
  });

  it('records its habit’s planet on a very old session that kept none, ☉ for none, before any habit moves', () => {
    const was = lived();
    const history = was.history.map((e) => (e.kind === 'session' ? (({ planet: _, ...old }) => old)(e) : e));
    expect(load(v45({ history, attuning: { h1: 'Mars' } })).history).toEqual(was.history);
  });

  it('gives each planet its active habits’ intentions, added, a day at most, and drops an archived habit’s', () => {
    const habits = [['h1', 'Moon', false], ['h2', 'Moon', false], ['h3', 'Moon', true], ['h4', 'Mars', false], ['h5', 'Mars', false]].map(([id, planet, archived]) => ({ id, name: `${id}`, planet, archived }));
    const s = load(v45({ habits, habitCount: 5, intentions: { h1: 30, h2: 20, h3: 500, h4: 1000, h5: 1000 } }));
    expect(s.intentions).toEqual({ Moon: 50, Mars: 1440 });
  });

  it.each([['h1', 'Moon'], [null, 'Sun']] as const)('goes on with a session under way on %s, given to %s, though its habit waited to move', (habit, planet) => {
    const s = lived();
    const begun = advanceTo(acted(s, { type: 'beginFocus', planet, habit, minutes: 50, at: s.clock! }), s.clock! + 20 * MIN);
    const loaded = load(v45({ attuning: { h1: 'Venus' } }, begun));
    expect(loaded.session).toEqual(begun.session);
    const end = loaded.clock! + 10 * MIN;
    const ended = acted(advanceTo(loaded, end), { type: 'endFocus', at: end });
    expect(ended.history.at(-1)).toMatchObject({ planet, habit, credited: 30 * 60 });
    expect(ended.planetTime.Venus).toBeUndefined();
  });

  it('round-trips the planets, the labels, the intentions and the own lines exactly', () => {
    const s = lived();
    const state = acted(s, { type: 'setPlan', planet: 'Mars', habit: 'h2', at: s.clock! }, { type: 'setIntention', planet: 'Venus', minutes: 40, at: s.clock! }, { type: 'setOwnLine', planet: 'Mars', line: 'the hill, twice a week', at: s.clock! }, { type: 'setLabel', entry: 0, habit: null, at: s.clock! });
    const store = createSaveStore(fakeStorage());
    expect(JSON.parse(store.exportText(state)).version).toBe(SAVE_VERSION);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('refuses a session, a plan, an intention, an own line or a history that names no planet', () => {
    const s = lived();
    const focus = acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: s.clock! });
    const wrong: unknown[] = [
      { ...focus, session: { ...focus.session, planet: null } },
      { ...s, session: { ...s.session, planet: 'Sun' } },
      { ...s, plan: { ...s.plan, planet: 'Pluto' } },
      { ...s, intentions: { h1: 30 } },
      { ...s, intentions: { Moon: 'much' } },
      { ...s, ownLines: { Moon: 4 } },
      { ...s, ownLines: undefined },
      { ...s, history: [{ kind: 'session', at: 0, habit: null, credited: 60 }] },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(text(state, SAVE_VERSION))).toEqual({ ok: false, refusal: 'unreadable' });
  });
});
