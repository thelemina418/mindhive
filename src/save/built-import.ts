/**
 * A save of the game as built, imported (ADR 0017, spec 01): what real time
 * earned crosses over, the rest is dropped. Read straight from the built
 * save's JSON, so nothing of the game as built is kept to read it.
 */
import { attempt, carriedDeedsOn, carriedOn, initialState, isPlanet, type Deeds, type GameState, type HistoryEntry, type Planet } from '../engine/engine';
import { Unreadable } from './codec';
import { envelopeSeed } from './envelope-seed';
import { planetIntentions, planetPlan } from './planet-migration';
import { habitsFit, isPlain, type Plain } from './shape';

/** The game as built's final save version: the last one imported. */
export const BUILT_VERSION = 30;

/** The save version of v0.1.0, the first the public could play: the first one imported (#686). */
export const FIRST_PUBLIC_VERSION = 19;

/** A built save from before `FIRST_PUBLIC_VERSION`. */
export class BuiltTooOld extends Error {}

/** Whether parsed JSON is an envelope of the game as built: a version and a state, and no `format`. */
export const isBuiltBlob = (blob: unknown): blob is Plain => isPlain(blob) && !('format' in blob) && typeof blob.version === 'number' && isPlain(blob.state);

const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
const isSeconds = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);

/**
 * The built history's sessions and breathers as the rewrite keeps them: the
 * Hour and honey dropped, swarms counted in the deeds instead. The built game
 * kept no session's planet, so each records its habit's (`habits`) as
 * imported, ☉ for none.
 */
function historyOf(history: unknown, habits: GameState['habits']): HistoryEntry[] {
  const planetOf = (habit: string | null): Planet => habits.find((h) => h.id === habit)?.planet ?? 'Sun';
  if (!Array.isArray(history)) throw new Unreadable('built history');
  return history.flatMap((e): HistoryEntry[] => {
    if (!isPlain(e) || typeof e.at !== 'number') throw new Unreadable('built history entry');
    if (e.kind === 'session') {
      if (!(e.habit === null || typeof e.habit === 'string') || !isSeconds(e.credited)) throw new Unreadable('built session');
      return [{ kind: 'session', at: e.at, ...(typeof e.start === 'number' ? { start: e.start } : {}), habit: e.habit, planet: planetOf(e.habit), credited: e.credited }];
    }
    if (e.kind === 'breather') {
      if (!isSeconds(e.seconds)) throw new Unreadable('built breather');
      return [{ kind: 'breather', at: e.at, seconds: e.seconds }];
    }
    return [];
  });
}

/** The planet time kept exactly: each planet's credited seconds. */
function planetTimeOf(planetTime: unknown): Partial<Record<Planet, number>> {
  if (!isPlain(planetTime)) throw new Unreadable('built planet time');
  const out: Partial<Record<Planet, number>> = {};
  for (const [p, s] of Object.entries(planetTime)) {
    if (!isPlanet(p) || !isSeconds(s)) throw new Unreadable('built planet time');
    out[p] = s;
  }
  return out;
}

/** The built habits; one from before habits could be archived (version 23) is in use. */
function habitsOf(habits: unknown): GameState['habits'] {
  const kept = Array.isArray(habits) ? habits.map((h: unknown) => (isPlain(h) ? { ...h, archived: h.archived ?? false } : h)) : habits;
  if (!habitsFit(kept)) throw new Unreadable('built habits');
  return kept as GameState['habits'];
}

/** Each planet's intention, from its active habits' as built. */
function intentionsOf(intentions: unknown, habits: GameState['habits']): GameState['intentions'] {
  if (!isPlain(intentions) || !Object.values(intentions).every(isCount)) throw new Unreadable('built intentions');
  return planetIntentions(intentions as Record<string, number>, habits);
}

/** The shells fallen in the built save's last hive: each planetary and zodiacal shell whose cell is open. */
function shellsFallen(hive: unknown): string[] {
  if (!isPlain(hive) || !isPlain(hive.cells)) return [];
  const cells = hive.cells;
  const fallen = (shells: unknown): string[] =>
    isPlain(shells) ? Object.entries(shells).flatMap(([name, key]) => (typeof key === 'string' && isPlain(cells[key]) && cells[key].kind === 'open' ? [name] : [])) : [];
  return [...fallen(hive.shells), ...fallen(hive.signShells)];
}

/** What the built save had done, for chunk 08 to turn into achievements. */
function deedsOf(s: Plain): Deeds {
  const vows = isPlain(s.vows) ? s.vows : {};
  return {
    swarms: isCount(s.swarms) ? s.swarms : 0,
    abyssCrossed: s.abyssCrossed === true,
    stonesMade: isCount(s.stonesMade) ? s.stonesMade : 0,
    unsealed: Array.isArray(s.unsealed) ? s.unsealed.filter(isPlanet) : [],
    vowsFulfilled: strings(vows.fulfilled),
    shellsFallen: shellsFallen(s.hive),
  };
}

/** The built plan's planet, its habit's, and its length; its Hour is dropped. Before there was a plan (version 20), the last habit's. */
function planOf({ plan, lastHabit }: Plain, habits: GameState['habits']): GameState['plan'] {
  if (!isPlain(plan)) return { ...planetPlan(typeof lastHabit === 'string' ? lastHabit : null, habits), length: null };
  const length = plan.length === 'untimed' || typeof plan.length === 'number' ? plan.length : null;
  return { ...planetPlan(typeof plan.habit === 'string' ? plan.habit : null, habits), length };
}

/**
 * The rewrite's game from a built save's envelope: real time's progress kept
 * exactly, the deeds recorded, everything else dropped. It starts in tending
 * with its own Opening unseen, the carried plate owed if its planet time
 * reaches a level or its deeds award an achievement, and a fresh Lilith seeded from the envelope
 * (`envelopeSeed`), so the import stays pure. Throws `BuiltTooOld` for a version before
 * `FIRST_PUBLIC_VERSION`, and `Unreadable` for anything else it cannot read.
 */
export function importBuilt(blob: Plain): GameState {
  if (typeof blob.version !== 'number' || blob.version > BUILT_VERSION) throw new Unreadable('not a built save');
  if (blob.version < FIRST_PUBLIC_VERSION) throw new BuiltTooOld(`built save version ${blob.version}`);
  const s = blob.state;
  if (!isPlain(s) || !isSeconds(s.credited) || !isCount(s.habitCount)) throw new Unreadable('built state');
  const fresh = initialState();
  const habits = habitsOf(s.habits);
  const planetTime = planetTimeOf(s.planetTime);
  const deeds = deedsOf(s);
  return {
    ...fresh,
    credited: s.credited,
    planetTime,
    carried: carriedOn({ planetTime }),
    habits,
    habitCount: s.habitCount,
    intentions: intentionsOf(s.intentions, habits),
    history: historyOf(s.history, habits),
    plan: planOf(s, habits),
    mute: s.mute === true,
    // The game as built had one sheet: its import follows the system.
    sheet: 'system',
    overrun: s.overrun !== false,
    deeds,
    carriedDeeds: carriedDeedsOn(deeds),
    // Its hive laid out on the rules now (#350): the attempt as a new game begins one, from the envelope's seed.
    ...attempt(envelopeSeed(blob.savedAt, blob.revision), fresh.ladder.shell),
  };
}
