/** Test helpers for the save store: an in-memory storage, the states saved in tests, and the built save fixture. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SaveStorage } from './store';
import { begin, begunWithRegnum, initialState, type GameState } from '../engine/engine';
import { D } from '../engine/num';

export const KEY = 'mindhive.hive';

/** An in-memory stand-in for localStorage. */
export function fakeStorage(seed: Record<string, string> = {}): SaveStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

/**
 * A version 30 save of the game as built (ADR 0017): the built game's
 * Citrinitas fixture, opened and played at `built-final` for three days, each
 * habit a session a day and one with no habit, each followed by its breather,
 * and Reading's intention set to 60 minutes.
 */
export const BUILT_V30 = readFileSync(join(import.meta.dirname, 'fixtures/built-v30.save.json'), 'utf8');

/**
 * A version 19 save made by the build of `v0.1.0` (#686), the game first
 * public: Reading on ☽ for 50 and 25 minutes, Writing on ☉ for 25, one
 * breather, and Reading's intention set to 45 minutes.
 */
export const BUILT_V19 = readFileSync(join(import.meta.dirname, 'fixtures/built-v19.save.json'), 'utf8');

/** A game mid-focus, hidden, with away time held and a report owed. */
export const played: GameState = {
  ...initialState(0, 'lilith'),
  honey: D('1.2345678901234567e400'),
  habits: [
    { id: 'h1', name: 'Writing', planet: 'Mercury', archived: false },
    { id: 'h3', name: 'Reading', planet: 'Moon', archived: true },
  ],
  habitCount: 3,
  planetTime: { Sun: 1500, Mercury: 600 },
  credited: 1500,
  visible: false,
  session: { mode: 'focus', since: 1_700_000_000_000, planet: 'Mercury', habit: 'h1', minutes: 50, trusted: 600, provisional: { seconds: 90, planets: { Mercury: 90 } }, stretch: { seconds: 0, planets: {} }, paused: false, from: null },
  honesty: { seconds: 300, planets: {} },
  clock: 1_700_000_600_000,
  history: [
    { kind: 'session', at: 1_699_999_000_000, start: 1_699_997_500_000, habit: 'h1', planet: 'Mercury', credited: 1500 },
    { kind: 'breather', at: 1_699_999_300_000, seconds: 300 },
  ],
  intentions: { Mercury: 40 },
  plan: { planet: 'Mercury', habit: 'h1', length: 50 },
  deeds: { swarms: 3, abyssCrossed: true, stonesMade: 1, unsealed: ['Mercury'], vowsFulfilled: ['Wards'], shellsFallen: ['Mars'] },
  // Its deeds award achievements, so the carried plate owes them (spec 08).
  carriedDeeds: 'owed',
};

/**
 * `state` as any version before 47 saved it (#531): its session and plan with
 * no planet, its intentions each on its planet's first habit, no own lines,
 * and what waited for the swarm: nothing.
 */
export function beforePlanets(state: GameState): Record<string, unknown> {
  const { ownLines: _own, intentions, session, plan, ...rest } = state;
  const { planet: _s, ...oldSession } = session;
  const { planet: _p, ...oldPlan } = plan;
  const byHabit = Object.fromEntries(Object.entries(intentions).map(([p, minutes]) => [state.habits.find((h) => h.planet === p && !h.archived)!.id, minutes]));
  return { ...rest, session: oldSession, plan: oldPlan, intentions: byHabit, attuning: {}, heldSinceSwarm: [] };
}

/** Stored or imported text that is not a readable save. */
export const UNREADABLE: Record<string, string> = {
  'not JSON': '{"format":"hive",',
  'not an object': '"hello"',
  'missing its state': JSON.stringify({ format: 'hive', version: 1, revision: 1, savedAt: 0 }),
  'from an unknown version': JSON.stringify({ format: 'hive', version: 99, revision: 1, savedAt: 0, state: {} }),
  'of another format': JSON.stringify({ format: 'other', version: 1, revision: 1, savedAt: 0, state: {} }),
  'a state of the wrong shape': JSON.stringify({ format: 'hive', version: 1, revision: 1, savedAt: 0, state: { honey: 5 } }),
  'a corrupt number': JSON.stringify({ format: 'hive', version: 1, revision: 1, savedAt: 0, state: { honey: { $num: [1, 'x', 2] } } }),
  'a built save from a version the game as built never had': JSON.stringify({ version: 31, revision: 1, savedAt: 0, state: {} }),
};

/** `d` as version 62 of the save loads it from any older one (#623): the levels of its vows added up, as its one vow's. */
export const oneVow = <D extends object>(d: D): D => {
  const { vows, ...rest } = d as D & { vows?: Readonly<Record<string, number>> };
  return vows === undefined ? d : ({ ...rest, vow: Object.values(vows).reduce((n, x) => n + x, 0) } as unknown as D);
};

/** `ladder` as version 62 of the save loads it from any before 52: who led each hive was not kept (#555), so a shell banished past the gate counts for every Hero; and each defeat with one vow. */
export const everyHero = <L extends { readonly defeats: readonly { readonly shell: string }[] }>(ladder: L): L => ({ ...ladder, defeats: ladder.defeats.map(oneVow).map((d) => (d.shell === 'propylaia' ? d : { ...d, hero: 'every' })) });

/**
 * `state` as version 37 of the save loads it from any older one (spec 09,
 * Saves; #475): its attempt begun again on the same shell as the engine
 * begins one (`begin`), bound to no vow, with Regnum's cells; the starts and
 * halves a session or report kept dropped, and the plate owed.
 */
export function begunAgain(state: GameState): GameState {
  const { half: _, ...session } = state.session;
  const begun = begunWithRegnum({ ...state, ...begin(state, state.ladder.shell), ladder: everyHero(state.ladder), vow: 0 });
  return { ...begun, session: { ...session, from: null }, report: state.report && (({ from: _from, half: _half, ...rest }) => rest)(state.report), beganAgain: 'owed' };
}

/** `begunAgain` for a save older than version 22, which held no sheet: it follows the system's, where a new game starts on the light one (#543). */
export const begunAgainUnsheeted = (state: GameState): GameState => ({ ...begunAgain(state), sheet: 'system' });

