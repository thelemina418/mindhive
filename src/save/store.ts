import { anySignAffordable, FIRST_SEED, generateHive, OPENING_ALLOWANCE, reveal, session as freshSession, type GameState } from '../engine/engine';
import { add, fromParts, isNum, toParts, ZERO, type Num } from '../engine/num';
import { isGameState, isPlain, type Plain } from './shape';

/** The slice of the Web Storage API the store needs; localStorage satisfies it. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * What is written to storage and exported, as JSON. `state` is the GameState
 * with every `Num` replaced by `{ "$num": [sign, layer, mag] }`. `revision`
 * rises by one with every write, so a newer save can be told from an older.
 */
export interface SaveBlob {
  readonly version: number;
  readonly revision: number;
  /** Wall-clock ms of the write. */
  readonly savedAt: number;
  readonly state: unknown;
}

export const SAVE_KEY = 'mindhive.save';
export const SAVE_VERSION = 15;

const NUM_TAG = '$num';


/**
 * Migrations, keyed by the version they upgrade from: `MIGRATIONS[n]` turns a
 * version-n blob into a version-(n+1) blob. Add an entry here, and bump
 * SAVE_VERSION, whenever the shape of a saved state changes in a way old saves
 * cannot load. A migration may meet a malformed state; it passes it on and the
 * shape check rejects it.
 */
const MIGRATIONS: Record<number, (blob: SaveBlob) => SaveBlob> = {
  // v2: the session records its trusted and provisional seconds, and the state
  // carries its clock. A v1 save's clock is its write time.
  1: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 2 };
    const { provisional, session, ...rest } = blob.state;
    const clock = typeof blob.savedAt === 'number' && Number.isFinite(blob.savedAt) ? blob.savedAt : null;
    return {
      ...blob,
      version: 2,
      state: { ...rest, session: isPlain(session) ? { ...session, trusted: 0, provisional } : session, clock },
    };
  },
  // v3: the state carries the hive and the Tide store. A v2 save gets the
  // first hive (laid out again at v13) and no Tide.
  2: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 3 };
    return { ...blob, version: 3, state: { ...blob.state, tide: encode(ZERO), hive: encode(generateHive(FIRST_SEED, 0)) } };
  },
  // v4: provisional time and the honesty report hold the Tide fixed in hidden
  // flow alongside its honey. A v3 save held none.
  3: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 4 };
    const { session, honesty } = blob.state;
    const noTide = (away: unknown) => (isPlain(away) ? { ...away, tide: encode(ZERO) } : away);
    return {
      ...blob,
      version: 4,
      state: {
        ...blob.state,
        session: isPlain(session) ? { ...session, provisional: noTide(session.provisional) } : session,
        honesty: noTide(honesty),
      },
    };
  },
  // v5: the state carries habits, and a flow session records its habit and
  // planned length. A v4 save has no habits; one caught mid-flow has no habit
  // to credit, so its session is ended at its save time and credits nothing
  // new (its provisional time is dropped; any report already owed is kept).
  4: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 5 };
    const { session } = blob.state;
    const savedAt = typeof blob.savedAt === 'number' && Number.isFinite(blob.savedAt) ? blob.savedAt : null;
    const migrated = !isPlain(session)
      ? session
      : session.mode === 'flow'
        ? encode(freshSession('tending', savedAt))
        : { ...session, habit: null, minutes: null };
    return { ...blob, version: 5, state: { ...blob.state, session: migrated, habits: [], habitCount: 0, lastHabit: null } };
  },
  // v6: the state carries the session history, the banked breather and the
  // end-of-session report, and a session counts the honey its trusted time
  // made. A v5 save has no history, breather or report; one caught mid-flow
  // counts its honey from the load on.
  5: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 6 };
    const { session } = blob.state;
    const counted = isPlain(session) ? { ...session, made: encode(ZERO) } : session;
    return { ...blob, version: 6, state: { ...blob.state, session: counted, history: [], banked: null, report: null } };
  },
  // v7: a flow session records whether it is paused. No v6 session was.
  6: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 7 };
    const { session } = blob.state;
    return { ...blob, version: 7, state: { ...blob.state, session: isPlain(session) ? { ...session, paused: false } : session } };
  },
  // v8: the state carries credited flow time per planet, and provisional time
  // remembers the planet it would credit. A v7 save starts every planet at
  // zero; its session's provisional time is held for the session habit's
  // planet, and a report already owed credits no planet.
  7: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 8 };
    const { session, honesty, habits } = blob.state;
    const planetOf = (habit: unknown) =>
      (Array.isArray(habits) ? habits.find((h) => isPlain(h) && h.id === habit)?.planet : undefined) ?? null;
    const held = (away: unknown, planet: unknown) => (isPlain(away) ? { ...away, planet } : away);
    return {
      ...blob,
      version: 8,
      state: {
        ...blob.state,
        planetTime: {},
        session: isPlain(session) ? { ...session, provisional: held(session.provisional, planetOf(session.habit)) } : session,
        honesty: held(honesty, null),
      },
    };
  },
  // v9: the state carries the running breather. A v8 save had none running.
  8: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 9 };
    return { ...blob, version: 9, state: { ...blob.state, breather: null } };
  },
  // v10: the state carries the Almanac's daily intentions. A v9 save set none.
  9: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 10 };
    return { ...blob, version: 10, state: { ...blob.state, intentions: {} } };
  },
  // v11: the state carries the Grimoire. A v10 save starts with nothing seen
  // and nothing appeared; `read` then reveals what its state shows, by the
  // same predicates as play (GRIMOIRE_FROM).
  10: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 11 };
    return { ...blob, version: 11, state: { ...blob.state, grimoire: { appeared: [], seen: [] } } };
  },
  // v12: three shape changes.
  // - Allowance is derived from planet level, so the hive keeps only its base:
  //   a v11 hive stored ☉ and ☽ as opening base plus level, and gets back the
  //   opening base (the only way either could have grown).
  // - Provisional time keeps each planet's seconds apart (`planets`) instead
  //   of one `planet` for the whole stretch: a v11 stretch credits its one
  //   planet with all of it, as v11 did.
  // - History entries and the report carry a `kind`, told from the shape
  //   (a breather's has `released`).
  11: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 12 };
    const { hive, session, honesty, history, report } = blob.state;
    const base = (h: unknown) => {
      if (!isPlain(h) || !isPlain(h.allowance)) return h;
      return { ...h, allowance: { ...h.allowance, planets: { ...(isPlain(h.allowance.planets) ? h.allowance.planets : {}), ...OPENING_ALLOWANCE } } };
    };
    const split = (away: unknown) => {
      if (!isPlain(away)) return away;
      const { planet, ...rest } = away;
      // An earlier migration may have written the current shape already.
      if (isPlain(away.planets)) return rest;
      return { ...rest, planets: typeof planet === 'string' ? { [planet]: away.awaySeconds } : {} };
    };
    const kinded = (e: unknown) => (isPlain(e) ? { ...e, kind: 'released' in e ? 'breather' : 'session' } : e);
    return {
      ...blob,
      version: 12,
      state: {
        ...blob.state,
        hive: base(hive),
        session: isPlain(session) ? { ...session, provisional: split(session.provisional) } : session,
        honesty: split(honesty),
        history: Array.isArray(history) ? history.map(kinded) : history,
        report: kinded(report),
      },
    };
  },
  // v13: the hive is generated from a seed (spec 04), its qliphoth carrying
  // resistance and locks. A v12 hive was the fixed opening ring, so it is
  // laid out again from the first seed, before any swarm, and its contents
  // carried over: before v13 only the opening cells, which stay open, could
  // be occupied. Nothing had been absorbed, conquered or unsealed yet, nor any
  // diversion held in provisional time or an owed honesty report, so the
  // session has diverted nothing and a session report shown has no conquest.
  12: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 13 };
    const { hive, session, honesty, report } = blob.state;
    const generated = encode(generateHive(FIRST_SEED, 0)) as Plain;
    const contents = isPlain(hive) ? hive.contents : undefined;
    const undiverted = (away: unknown) => (isPlain(away) ? { ...away, diverted: encode(ZERO) } : away);
    return {
      ...blob,
      version: 13,
      state: {
        ...blob.state,
        seed: FIRST_SEED,
        swarms: 0,
        absorbed: {},
        unsealed: [],
        hive: { ...generated, contents },
        session: isPlain(session)
          ? { ...session, provisional: undiverted(session.provisional), diverted: encode(ZERO), conquered: [], unsealed: [] }
          : session,
        honesty: undiverted(honesty),
        report: isPlain(report) && report.kind === 'session' ? { ...report, conquest: null } : report,
      },
    };
  },
  // v14: the state carries the zodiac's sign levels (spec 05). No v13 sign
  // had been bought, so every sign starts at level 0. `read` then reveals the
  // Zodiac if the save holds honey enough for an open sign (ZODIAC_FROM).
  13: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 14 };
    return { ...blob, version: 14, state: { ...blob.state, zodiac: {} } };
  },
  // v15: the state carries royal jelly, the Queen row's levels, the honey
  // made by this hive and, on the hive, the cell of each sanctum (spec 06).
  // No v14 save had swarmed, so it has no jelly, nothing bought, and its
  // first hive is its only hive: hive honey is all the
  // honey it made, read from what it recorded (sanctumSites, hiveHoneyOf).
  14: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 15 };
    const { hive } = blob.state;
    return {
      ...blob,
      version: 15,
      state: {
        ...blob.state,
        royalJelly: encode(ZERO),
        queen: {},
        hiveHoney: hiveHoneyOf(blob.state),
        hive: isPlain(hive) ? { ...hive, sanctums: sanctumSites(blob.state, hive) } : hive,
      },
    };
  },
};

/** A tagged number's value, or zero for anything else (the shape check rejects what matters). */
const numOf = (x: unknown) => (isPlain(x) && NUM_TAG in x ? (fromParts(x[NUM_TAG]) ?? ZERO) : ZERO);

/**
 * The honey a v14 save's one hive made: every history entry's, the trusted
 * part of a report still owed (not yet in the history), and what a running
 * session or breather has made so far. Honey held for an owed report is not
 * made until it is answered Working, which then counts it.
 */
function hiveHoneyOf(state: Plain): unknown {
  const { history, report, honesty, session, breather } = state;
  const parts = [
    ...(Array.isArray(history) ? history.map((e) => (isPlain(e) ? e.honey : null)) : []),
    honesty && isPlain(report) && report.kind === 'session' ? report.honey : null,
    isPlain(session) && session.mode === 'flow' ? session.made : null,
    isPlain(breather) ? breather.made : null,
  ];
  return encode(parts.reduce<Num>((sum, p) => add(sum, numOf(p)), ZERO));
}

/**
 * The cell of each sanctum of a v14 hive: a sealed sanctum where one stands,
 * and, for a planet already unsealed, the cell its seed's generator placed it
 * on, if that cell was conquered. A hive laid out before #58 moved the
 * sanctums may not match: its conquered sanctum then counts as an ordinary
 * conquest.
 */
function sanctumSites(state: Plain, hive: Plain): Record<string, string> {
  const sites: Record<string, string> = {};
  if (isPlain(hive.cells)) {
    for (const [k, c] of Object.entries(hive.cells)) if (isPlain(c) && c.kind === 'sealed' && typeof c.sanctum === 'string') sites[c.sanctum] = k;
  }
  const conquered = Array.isArray(hive.conquered) ? hive.conquered : [];
  const seed = typeof state.seed === 'number' ? state.seed : FIRST_SEED;
  for (const [planet, k] of Object.entries(generateHive(seed, 0).sanctums)) {
    if (!(planet in sites) && Array.isArray(state.unsealed) && state.unsealed.includes(planet) && conquered.includes(k)) sites[planet] = k!;
  }
  return sites;
}

/** The first version that saved the Grimoire; an older save's appeared set is recomputed on load. */
const GRIMOIRE_FROM = 11;

/** The first version that knew the Zodiac; an older save reveals it on load if its honey covers an open sign. */
const ZODIAC_FROM = 14;

/** `game`, read from version `from`, with the Grimoire concepts its version could not have recorded revealed. */
function revealUnrecorded(game: GameState, from: number): GameState {
  if (from < GRIMOIRE_FROM) return reveal(game);
  if (from < ZODIAC_FROM && anySignAffordable(game) && !game.grimoire.appeared.includes('Zodiac')) {
    return { ...game, grimoire: { ...game.grimoire, appeared: [...game.grimoire.appeared, 'Zodiac'] } };
  }
  return game;
}

/** Plain JSON with every `Num` replaced by its tagged components. */
function encode(value: unknown): unknown {
  if (isNum(value)) return { [NUM_TAG]: toParts(value) };
  if (Array.isArray(value)) return value.map(encode);
  if (isPlain(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]));
  return value;
}

class Unreadable extends Error {}

/** Undoes `encode`, throwing Unreadable on a malformed tagged number. */
function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (isPlain(value)) {
    if (NUM_TAG in value) {
      const n = fromParts(value[NUM_TAG]);
      if (n === null) throw new Unreadable('corrupt number');
      return n;
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
  }
  return value;
}

/** Parses, migrates and checks a blob's text, throwing Unreadable on any fault. */
function read(text: string): { revision: number; state: GameState } {
  let blob: unknown;
  try {
    blob = JSON.parse(text);
  } catch {
    throw new Unreadable('not JSON');
  }
  if (!isPlain(blob) || typeof blob.version !== 'number' || !('state' in blob)) throw new Unreadable('not a save');
  let b = blob as unknown as SaveBlob;
  const from = b.version;
  while (b.version < SAVE_VERSION) {
    const step = MIGRATIONS[b.version];
    if (!step) throw new Unreadable(`no migration from version ${b.version}`);
    b = step(b);
  }
  if (b.version !== SAVE_VERSION) throw new Unreadable(`unknown version ${b.version}`);
  const state = decode(b.state);
  if (!isGameState(state)) throw new Unreadable('wrong shape');
  const game = state as GameState;
  return { revision: revisionOf(b.revision), state: revealUnrecorded(game, from) };
}

export interface SaveStoreOptions {
  /** Wall-clock ms, stamped on each write as `savedAt`. Defaults to Date.now. */
  now?: () => number;
}

export interface SaveStore {
  /** The stored game, or null when storage holds no save or an unreadable one. */
  load(): GameState | null;
  /**
   * Writes `state` as the next revision, unless storage holds a revision
   * newer than any this store has loaded or written: then the write is
   * refused, storage is left as it is, and the store turns stale.
   */
  save(state: GameState): SaveResult;
  /** True once a write was refused because another tab saved a newer revision. */
  readonly stale: boolean;
  /** `state` as save text, for the player to keep. */
  exportText(state: GameState): string;
  /**
   * Reads save text. If it is a readable save, writes it as the newest
   * revision, whatever storage holds (clearing any stale status), and returns
   * its state. A failed write still returns the state; the next save retries. Otherwise returns
   * `{ ok: false }` and writes nothing.
   */
  importText(text: string): ImportResult;
}

/** `failed`: storage threw (full, or blocked); nothing was claimed, so a later save retries. */
export type SaveResult = 'saved' | 'stale' | 'failed';

export type ImportResult = { readonly ok: true; readonly state: GameState } | { readonly ok: false };

/** A blob's `revision` field as a number, or 0 if it is missing or not one. */
const revisionOf = (r: unknown): number => (typeof r === 'number' && Number.isFinite(r) ? r : 0);

/** The revision of whatever blob storage holds, or 0 if none can be read. */
function revisionIn(text: string | null): number {
  if (text === null) return 0;
  try {
    return revisionOf(JSON.parse(text)?.revision);
  } catch {
    return 0;
  }
}

export function createSaveStore(storage: SaveStorage, { now = Date.now }: SaveStoreOptions = {}): SaveStore {
  /** The revision this store last read or wrote. */
  let revision = 0;
  let stale = false;

  const blobText = (state: GameState, rev: number): string => {
    const blob: SaveBlob = { version: SAVE_VERSION, revision: rev, savedAt: now(), state: encode(state) };
    return JSON.stringify(blob);
  };

  /** Writes the next revision, claiming it only once storage accepts it. */
  const write = (state: GameState): boolean => {
    try {
      storage.setItem(SAVE_KEY, blobText(state, revision + 1));
    } catch {
      return false;
    }
    revision += 1;
    stale = false;
    return true;
  };

  return {
    load() {
      const text = storage.getItem(SAVE_KEY);
      if (text === null) return null;
      try {
        const loaded = read(text);
        revision = loaded.revision;
        return loaded.state;
      } catch (e) {
        if (!(e instanceof Unreadable)) throw e;
        // This tab has seen that revision, so starting fresh may write past it.
        revision = revisionIn(text);
        return null;
      }
    },
    save(state) {
      if (revisionIn(storage.getItem(SAVE_KEY)) > revision) {
        stale = true;
        return 'stale';
      }
      return write(state) ? 'saved' : 'failed';
    },
    get stale() {
      return stale;
    },
    exportText: (state) => blobText(state, revision),
    importText(text) {
      let state: GameState;
      try {
        state = read(text).state;
      } catch (e) {
        if (e instanceof Unreadable) return { ok: false };
        throw e;
      }
      revision = Math.max(revision, revisionIn(storage.getItem(SAVE_KEY)));
      write(state);
      return { ok: true, state };
    },
  };
}
