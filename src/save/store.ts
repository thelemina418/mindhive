import type { GameState } from '../engine/engine';
import { decode, encode, Unreadable } from './codec';
import { FORMAT, MIGRATIONS, SAVE_VERSION, type SaveBlob } from './migrations';
import { BuiltTooOld, importBuilt, isBuiltBlob } from './built-import';
import { isGameState, isPlain } from './shape';

/** The slice of the Web Storage API the store needs; localStorage satisfies it. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type { SaveBlob } from './migrations';
export { SAVE_VERSION } from './migrations';

/** Where the rewrite saves (ADR 0017). */
export const SAVE_KEY = 'mindhive.hive';
/** Where the game as built saved. The rewrite reads it once, and never writes it. */
export const BUILT_KEY = 'mindhive.save';
/** Where saves this build could not read are set aside, as a JSON array of their texts, oldest first (#629). */
export const ASIDE_KEY = 'mindhive.hive.aside';

/** Why save text was not taken: unreadable, a built save too old to import, or a newer save in storage. */
export type Refusal = 'unreadable' | 'builtTooOld' | 'stale';

class Refused extends Error {
  constructor(readonly refusal: Refusal) {
    super(refusal);
  }
}

/**
 * Parses save text: a rewrite save, migrated and shape-checked, or a built
 * save, imported (`importBuilt`). Throws `Refused` on any fault.
 */
function read(text: string): { revision: number; state: GameState } {
  let blob: unknown;
  try {
    blob = JSON.parse(text);
  } catch {
    throw new Refused('unreadable');
  }
  try {
    if (isBuiltBlob(blob)) return { revision: 0, state: importBuilt(blob) };
    if (!isPlain(blob) || blob.format !== FORMAT || typeof blob.version !== 'number' || !('state' in blob)) throw new Unreadable('not a save');
    let b = blob as unknown as SaveBlob;
    while (b.version < SAVE_VERSION) {
      const step = MIGRATIONS[b.version];
      if (!step) throw new Unreadable(`no migration from version ${b.version}`);
      b = step(b);
    }
    if (b.version !== SAVE_VERSION) throw new Unreadable(`unknown version ${b.version}`);
    const state = decode(b.state);
    if (!isGameState(state)) throw new Unreadable('wrong shape');
    return { revision: revisionOf(b.revision), state };
  } catch (e) {
    if (e instanceof BuiltTooOld) throw new Refused('builtTooOld');
    if (e instanceof Unreadable) throw new Refused('unreadable');
    throw e;
  }
}

export interface SaveStoreOptions {
  /** Wall-clock ms, stamped on each write as `savedAt`. Defaults to Date.now. */
  now?: () => number;
}

export interface SaveStore {
  /**
   * The stored game; with none of its own, the game as built's save
   * imported, if storage holds one it can read (left as it was); else null.
   * A save of its own it can't read is set aside before anything is written
   * over it (#629).
   */
  load(): GameState | null;
  /**
   * Writes `state` as the next revision, unless storage holds a revision
   * newer than any this store has loaded or written: then the write is
   * refused and storage is left as it is. A state that differs from the one
   * last loaded or written only by its clock is not written.
   */
  save(state: GameState): SaveResult;
  /** `state` as save text, for the player to keep. */
  exportText(state: GameState): string;
  /** The texts of the saves set aside as unreadable, oldest first. */
  setAside(): readonly string[];
  /**
   * Reads save text, the rewrite's or the game as built's. If it is readable,
   * writes it as the next revision and returns its state. A failed write
   * still returns the state; the next save retries. Otherwise nothing is
   * written, and the refusal says why.
   */
  importText(text: string): ImportResult;
}

/** `failed`: storage threw (full, or blocked); nothing was claimed, so a later save retries. */
export type SaveResult = 'saved' | 'unchanged' | 'stale' | 'failed';

export type ImportResult = { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly refusal: Refusal };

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

/** The save texts set aside in storage, oldest first. */
function asideIn(storage: SaveStorage): readonly string[] {
  try {
    const kept: unknown = JSON.parse(storage.getItem(ASIDE_KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((t) => typeof t === 'string') : [];
  } catch {
    return [];
  }
}

export function createSaveStore(storage: SaveStorage, { now = Date.now }: SaveStoreOptions = {}): SaveStore {
  /** The revision this store last read or wrote. */
  let revision = 0;
  /** The state last read or written, but for its clock, as text: a save that matches it writes nothing. */
  let last: string | null = null;
  /** An unreadable save found in storage and not yet set aside: nothing is written over it until it is. */
  let unread: string | null = null;
  const content = (state: GameState): string => JSON.stringify(encode({ ...state, clock: null }));

  const blobText = (state: GameState, rev: number): string => {
    const blob: SaveBlob = { format: FORMAT, version: SAVE_VERSION, revision: rev, savedAt: now(), state: encode(state) };
    return JSON.stringify(blob);
  };

  /** Sets the unreadable save aside, once however often it is met. Throws when storage has no room for it. */
  const keepUnread = (): void => {
    if (unread === null) return;
    const kept = asideIn(storage);
    if (!kept.includes(unread)) storage.setItem(ASIDE_KEY, JSON.stringify([...kept, unread]));
    unread = null;
  };

  /** Writes the next revision, claiming it only once storage accepts it. */
  const write = (state: GameState): boolean => {
    try {
      keepUnread();
      storage.setItem(SAVE_KEY, blobText(state, revision + 1));
    } catch {
      return false;
    }
    revision += 1;
    last = content(state);
    return true;
  };

  /** The game as built's save, imported, or null when there is none it can read. Its key is only read. */
  const loadBuilt = (): GameState | null => {
    const text = storage.getItem(BUILT_KEY);
    if (text === null) return null;
    try {
      return read(text).state;
    } catch (e) {
      if (e instanceof Refused) return null;
      throw e;
    }
  };

  return {
    load() {
      const text = storage.getItem(SAVE_KEY);
      if (text === null) return loadBuilt();
      try {
        const loaded = read(text);
        revision = loaded.revision;
        last = content(loaded.state);
        return loaded.state;
      } catch (e) {
        if (!(e instanceof Refused)) throw e;
        // This tab has seen that revision, so starting fresh may write past it.
        revision = revisionIn(text);
        unread = text;
        return null;
      }
    },
    save(state) {
      if (revisionIn(storage.getItem(SAVE_KEY)) > revision) return 'stale';
      if (content(state) === last) return 'unchanged';
      return write(state) ? 'saved' : 'failed';
    },
    exportText: (state) => blobText(state, revision),
    setAside: () => asideIn(storage),
    importText(text) {
      let state: GameState;
      try {
        state = read(text).state;
      } catch (e) {
        if (e instanceof Refused) return { ok: false, refusal: e.refusal };
        throw e;
      }
      if (revisionIn(storage.getItem(SAVE_KEY)) > revision) return { ok: false, refusal: 'stale' };
      write(state);
      return { ok: true, state };
    },
  };
}
