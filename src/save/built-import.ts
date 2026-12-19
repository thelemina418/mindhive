/**
 * A save of the game as built, imported (ADR 0017, spec 01): what real time
 * earned crosses over, the rest is dropped. Read straight from the built
 * save's JSON, so nothing of the game as built is kept to read it.
 */
import { attempt, carriedDeedsOn, carriedOn, initialState, isPlanet, type Deeds, type GameState, type HistoryEntry, type Planet } from '../engine/engine';
import { Unreadable } from './codec';
import { envelopeSeed } from './migrations';
import { habitsFit, isPlain, type Plain } from './shape';

/** The game as built's final save version: the only one imported. */
export const BUILT_VERSION = 30;

/** A built save at a version older than `BUILT_VERSION`: the game as built migrates it the first time it opens it. */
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

/** The intentions kept exactly: minutes per habit id. */
function intentionsOf(intentions: unknown): Record<string, number> {
  if (!isPlain(intentions) || !Object.values(intentions).every(isCount)) throw new Unreadable('built intentions');
  return intentions as Record<string, number>;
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

/** The built plan's habit and length; its Hour is dropped. */
function planOf(plan: unknown): GameState['plan'] {
  if (!isPlain(plan)) return { habit: null, length: null };
  const habit = typeof plan.habit === 'string' ? plan.habit : null;
  const length = plan.length === 'untimed' || typeof plan.length === 'number' ? plan.length : null;
  return { habit, length };
}

/**
 * The rewrite's game from a built save's envelope: real time's progress kept
 * exactly, the deeds recorded, everything else dropped. It starts in tending
 * with its own Opening unseen, the carried plate owed if its planet time
 * grants an option or its deeds award an achievement, and a fresh Lilith seeded from the envelope
 * (`envelopeSeed`), so the import stays pure. Throws `BuiltTooOld` for a version before
 * `BUILT_VERSION`, and `Unreadable` for anything else it cannot read.
 */
export function importBuilt(blob: Plain): GameState {
  if (typeof blob.version !== 'number' || blob.version > BUILT_VERSION) throw new Unreadable('not a built save');
  if (blob.version < BUILT_VERSION) throw new BuiltTooOld(`built save version ${blob.version}`);
  const s = blob.state;
  if (!isPlain(s) || !isSeconds(s.credited) || !habitsFit(s.habits) || !isCount(s.habitCount)) throw new Unreadable('built state');
  const fresh = initialState();
  const planetTime = planetTimeOf(s.planetTime);
  const deeds = deedsOf(s);
  return {
    ...fresh,
    credited: s.credited,
    planetTime,
    carried: carriedOn({ planetTime }),
    habits: s.habits as GameState['habits'],
    habitCount: s.habitCount,
    heldSinceBivouac: Array.isArray(s.heldSinceBivouac) ? s.heldSinceBivouac.filter(isPlanet) : [],
    intentions: intentionsOf(s.intentions),
    history: historyOf(s.history, s.habits as GameState['habits']),
    plan: planOf(s.plan),
    mute: s.mute === true,
    // The game as built had one sheet: its import follows the system, as a new game does.
    sheet: 'system',
    overrun: s.overrun !== false,
    deeds,
    carriedDeeds: carriedDeedsOn(deeds),
    // Its hive laid out on the rules now (#350): the attempt as a new game begins one, from the envelope's seed.
    ...attempt(envelopeSeed(blob.savedAt, blob.revision), fresh.ladder.shell),
  };
}
