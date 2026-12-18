/** Test helpers for the save store: an in-memory storage, the states saved in tests, and the built save fixture. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SaveStorage } from './store';
import { HEART, initialState, shellOf, startingHusks, TUNING, type GameState } from '../engine/engine';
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

/** A game mid-focus, hidden, with away time held and a report owed. */
export const played: GameState = {
  ...initialState(0, 'lilith'),
  honey: D('1.2345678901234567e400'),
  habits: [
    { id: 'h1', name: 'Writing', planet: 'Mercury', archived: false },
    { id: 'h3', name: 'Reading', planet: 'Moon', archived: true },
  ],
  habitCount: 3,
  heldSinceBivouac: ['Mercury', 'Moon'],
  planetTime: { Sun: 5400, Mercury: 600 },
  credited: 5400,
  visible: false,
  session: { mode: 'focus', since: 1_700_000_000_000, habit: 'h1', minutes: 50, trusted: 600, provisional: { seconds: 90, planets: { Mercury: 90 } }, stretch: { seconds: 0, planets: {} }, paused: false, from: null },
  honesty: { seconds: 300, planets: {} },
  clock: 1_700_000_600_000,
  history: [
    { kind: 'session', at: 1_699_999_000_000, start: 1_699_997_500_000, habit: 'h1', planet: 'Mercury', credited: 1500 },
    { kind: 'breather', at: 1_699_999_300_000, seconds: 300 },
  ],
  intentions: { h1: 40 },
  plan: { habit: 'h1', length: 50 },
  deeds: { swarms: 3, abyssCrossed: true, stonesMade: 1, unsealed: ['Mercury'], vowsFulfilled: ['Wards'], shellsFallen: ['Mars'] },
  // Its deeds award achievements, so the carried plate owes them (spec 08).
  carriedDeeds: 'owed',
};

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

/**
 * `state` as version 18 of the save loads it from an older save (#344): on a shell that sends husks,
 * every held cell but the Heart walled full, and her husks started afresh.
 */
export function pushedBack(state: GameState): GameState {
  const shell = shellOf(state);
  const full = { wax: TUNING.wax.walls * TUNING.wax.wall, scaffolds: TUNING.wax.walls };
  const walls = shell.husks ? Object.fromEntries(Object.entries(state.map.cells).filter(([key, cell]) => key !== HEART && cell.side === 'hive').map(([key]) => [key, full])) : {};
  return { ...state, walls, husks: startingHusks(shell) };
}
