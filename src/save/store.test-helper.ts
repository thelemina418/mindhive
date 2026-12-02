/** Test helpers for the save store: an in-memory storage and the states saved in tests. */
import type { SaveStorage } from './store';
import { initialState, type GameState } from '../engine/engine';
import { D } from '../engine/num';

export const KEY = 'mindhive.save';

/** An in-memory stand-in for localStorage. */
export function fakeStorage(seed: Record<string, string> = {}): SaveStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

/** The Grimoire an old save holding honey loads with: recomputed, so an affordable ♌ Leo brings the Zodiac. */
export const HONEY_SHOWN = { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Zodiac'], seen: [] } as GameState['grimoire'];

/** The Grimoire an old save holding Tide and honey loads with: recomputed, so Tide (and the first hive's locks) have appeared. */
export const TIDE_SHOWN = { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Tide', 'Zodiac'], seen: [] } as GameState['grimoire'];

/** The Grimoire `shown` with Away time appeared too (spec 11), as an old save owing an honesty report loads it: before the Zodiac, in the Grimoire's order. */
export const owingShown = (shown: GameState['grimoire']): GameState['grimoire'] => {
  const at = shown.appeared.indexOf('Zodiac');
  return { ...shown, appeared: [...shown.appeared.slice(0, at), 'Away time', ...shown.appeared.slice(at)] };
};

export const played: GameState = {
  ...initialState(),
  honey: D('1.2345678901234567e400'),
  // One habit per planet and none on ☉, so the save keeps spec 14's rules (ADR 0011).
  habits: [
    { id: 'h1', name: 'Writing', planet: 'Mercury', archived: false },
    { id: 'h3', name: 'Reading', planet: 'Moon', archived: false },
  ],
  habitCount: 3,
  heldSinceBivouac: ['Mercury', 'Moon'],
  planetTime: { Sun: 5400, Moon: 600 },
  session: { mode: 'focus', since: 1_700_000_000_000, habit: 'h3', hour: 'Moon', minutes: 50, trusted: 600, made: D(1200), stone: 0, provisional: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, stretch: { awaySeconds: 0, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) }, paused: false, diverted: D(0), conquered: [], unsealed: [] },
  clock: 1_700_000_600_000,
  // The running session's honey so far is all this hive has made (the honey held is edited in).
  hiveHoney: D(1200),
  // It holds honey enough for ♌ Leo, so the Zodiac has appeared, and its 50-minute session will bank a breather, so the Breather has (#91), as play would have revealed them.
  grimoire: { appeared: ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Breather', 'Zodiac'], seen: [] },
};

/** Mid-focus and hidden, with provisional time held and a report still owed, each holding diversion into the target. */
export const owingReport: GameState = {
  ...played,
  credited: 1800,
  visible: false,
  session: { ...played.session, provisional: { awaySeconds: 90, held: D(90), tide: D(27), planets: { Moon: 90 }, dignity: { Moon: 90 }, diverted: D(22.5), stone: D(0) } },
  honesty: { awaySeconds: 300, held: D('3e300'), tide: D('1e299'), planets: { Sun: 300 }, dignity: {}, diverted: D('1e280'), stone: D(0) },
};

/** `owingReport` as a save from before held diversion loads it: none held. */
export const owingNoDiversion: GameState = {
  ...owingReport,
  session: { ...owingReport.session, provisional: { ...owingReport.session.provisional, diverted: D(0) } },
  honesty: { ...owingReport.honesty!, diverted: D(0) },
};


/** Trust state with and without an outstanding honesty report. */
export const TRUST_STATES: Record<string, GameState> = {
  'no honesty report owed': { ...played, credited: 42 },
  'an honesty report owed': owingReport,
};

/** Stored or imported text that is not a readable save. */
export const UNREADABLE: Record<string, string> = {
  'not JSON': '{"version":1,',
  'not an object': '"hello"',
  'missing its state': JSON.stringify({ version: 1, revision: 1, savedAt: 0 }),
  'from an unknown version': JSON.stringify({ version: 99, revision: 1, savedAt: 0, state: {} }),
  'a state of the wrong shape': JSON.stringify({ version: 1, revision: 1, savedAt: 0, state: { honey: 5 } }),
  'a corrupt number': JSON.stringify({
    version: 1,
    revision: 1,
    savedAt: 0,
    state: { honey: { $num: [1, 'x', 2] }, session: { mode: 'tending', since: null } },
  }),
};
