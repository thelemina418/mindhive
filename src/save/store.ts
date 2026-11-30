import type { GameState } from '../engine/engine';
import { decode, encode, Unreadable } from './codec';
import { MIGRATIONS, revealUnrecorded, type SaveBlob } from './migrations';
import { isGameState, isPlain } from './shape';

/** The slice of the Web Storage API the store needs; localStorage satisfies it. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type { SaveBlob } from './migrations';

export const SAVE_KEY = 'mindhive.save';
export const SAVE_VERSION = 20;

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
   * refused, storage is left as it is, and the store turns stale. A state
   * that differs from the one last loaded or written only by its clock is
   * not written, and the revision stays as it is.
   */
  save(state: GameState): SaveResult;
  /** True once a write was refused because another tab saved a newer revision. */
  readonly stale: boolean;
  /** `state` as save text, for the player to keep. */
  exportText(state: GameState): string;
  /**
   * Reads save text. If it is a readable save, writes it as the next
   * revision and returns its state. A failed write still returns the state;
   * the next save retries. Unreadable text returns `{ ok: false }`, and a
   * newer revision in storage refuses the import as a save is refused
   * (`{ ok: false, stale: true }`); neither writes anything.
   */
  importText(text: string): ImportResult;
}

/** `failed`: storage threw (full, or blocked); nothing was claimed, so a later save retries. */
export type SaveResult = 'saved' | 'unchanged' | 'stale' | 'failed';

export type ImportResult = { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly stale?: true };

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
  /** The state last read or written, but for its clock, as text: a save that matches it writes nothing. */
  let last: string | null = null;
  const content = (state: GameState): string => JSON.stringify(encode({ ...state, clock: null }));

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
    last = content(state);
    return true;
  };

  return {
    load() {
      const text = storage.getItem(SAVE_KEY);
      if (text === null) return null;
      try {
        const loaded = read(text);
        revision = loaded.revision;
        last = content(loaded.state);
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
      if (content(state) === last) return 'unchanged';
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
      if (revisionIn(storage.getItem(SAVE_KEY)) > revision) {
        stale = true;
        return { ok: false, stale: true };
      }
      write(state);
      return { ok: true, state };
    },
  };
}
