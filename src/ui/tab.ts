import { signal, type ReadonlySignal } from '@preact/signals';
import type { Action, GameState } from '../engine/engine';
import { createSaveStore, type SaveStorage } from '../save/store';
import { startAutosave } from '../save/autosave';
import { createHost } from './host';

/**
 * One tab holds the hive (ADR 0009). The holder alone runs the clock,
 * advances the engine and writes the save. A tab claims the hive when it opens
 * and on `Use here`; every other tab hears the claim and freezes.
 */

/** A tab's announcement that it holds the hive. The latest claim wins. */
export interface Claim {
  readonly tab: string;
  readonly at: number;
}

/** How tabs hear each other's claims: a BroadcastChannel, or the `storage` event. */
export interface Claims {
  /** Tells every other tab. A tab never hears its own claims. */
  post(claim: Claim): void;
  listen(hear: (claim: Claim) => void): void;
}

/** The page a tab runs in: its document (visibility) and window (`pagehide`). */
export interface TabPage {
  readonly doc: EventTarget & { readonly visibilityState: DocumentVisibilityState };
  readonly win: EventTarget;
}

export interface TabOptions {
  storage: SaveStorage;
  claims: Claims;
  page: TabPage;
  /** Wall-clock ms: the only clock the game reads. */
  now: () => number;
  /** The state a tab starts from when storage holds no readable save. */
  fresh: () => GameState;
  /** This tab's id among its siblings. Defaults to a random one. */
  id?: string;
}

export interface Tab {
  readonly state: ReadonlySignal<GameState>;
  /** True while this tab holds the hive; false while it is frozen. */
  readonly held: ReadonlySignal<boolean>;
  /** A rendered frame at wall-clock `now`. A frozen tab's clock stands still. */
  frame(now: number): void;
  /** Applies a player's action. A frozen tab ignores it. */
  dispatch(action: Action): void;
  /** Re-reads the save, then holds the hive from that state. */
  useHere(): void;
  /** The current state as save text, for the player to keep. */
  exportText(): string;
  /** Imports save text: false if it is unreadable, or the tab is (or turns) frozen. */
  importText(text: string): boolean;
  /** Starts a new game, the Opening unseen, and saves it over the old: false while frozen. */
  clearSave(): boolean;
}

/** Whether `x` is a claim: what either carrier hears is checked before it is believed. */
export const isClaim = (x: unknown): x is Claim =>
  typeof x === 'object' && x !== null && typeof (x as Claim).tab === 'string' && typeof (x as Claim).at === 'number';

export function createTab({ storage, claims, page, now, fresh, id = Math.random().toString(36).slice(2) }: TabOptions): Tab {
  const store = createSaveStore(storage, { now });
  const host = createHost(store.load() ?? fresh(), now());
  const held = signal(true);
  let mine: Claim = { tab: id, at: now() };

  const freeze = () => void (held.value = false);
  const save = () => {
    if (held.value && store.save(host.state.value) === 'stale') freeze();
  };
  const claim = () => {
    mine = { tab: id, at: now() };
    held.value = true;
    claims.post(mine);
  };
  /**
   * A claim heard was made after this tab's own, unless the two crossed: then
   * the later one wins, and two in the same millisecond freeze both tabs.
   */
  claims.listen((c) => {
    if (c.tab !== id && c.at >= mine.at) freeze();
  });

  const reportVisibility = () => {
    if (!held.value) return;
    host.dispatch({ type: page.doc.visibilityState === 'hidden' ? 'hide' : 'show', at: now() });
  };
  reportVisibility();
  page.doc.addEventListener('visibilitychange', reportVisibility);
  // Registered after reportVisibility so the save on hiding includes the hide.
  startAutosave(save, page.doc);
  page.win.addEventListener('pagehide', save);
  claim();

  return {
    state: host.state,
    held,
    frame(at) {
      if (!held.value) return;
      const mode = host.state.value.session.mode;
      host.frame(at);
      // A session that ends by itself changes the cadence as End does.
      if (host.state.value.session.mode !== mode) save();
    },
    dispatch(action) {
      if (!held.value) return;
      const before = host.state.value;
      host.dispatch(action);
      // Every action that changed the game is saved at once, so a takeover never loses it.
      if (host.state.value !== before) save();
    },
    useHere() {
      host.restart(store.load() ?? host.state.value, now());
      claim();
      reportVisibility();
    },
    exportText: () => store.exportText(host.state.value),
    importText(text) {
      if (!held.value) return false;
      const result = store.importText(text);
      if (!result.ok) {
        if (result.stale) freeze();
        return false;
      }
      host.replace(result.state);
      return true;
    },
    clearSave() {
      if (!held.value) return false;
      // As a freshly opened tab with no save starts: a new game from `fresh`, through the host's restart path.
      host.restart(fresh(), now());
      save();
      return held.value;
    },
  };
}

/** The key a claim is written under when there is no BroadcastChannel. */
export const CLAIM_KEY = 'mindhive.claim';

/** Claims carried by the `storage` event: another tab's write to CLAIM_KEY. */
export function storageClaims(storage: SaveStorage, win: EventTarget): Claims {
  return {
    post: (claim) => {
      try {
        storage.setItem(CLAIM_KEY, JSON.stringify(claim));
      } catch {
        // Storage refused it: the revision guard still stops a stale write.
      }
    },
    listen: (hear) =>
      win.addEventListener('storage', (e) => {
        const { key, newValue } = e as StorageEvent;
        if (key !== CLAIM_KEY || newValue === null) return;
        try {
          const claim: unknown = JSON.parse(newValue);
          if (isClaim(claim)) hear(claim);
        } catch {
          // Not a claim.
        }
      }),
  };
}

/** The browser's claims: a BroadcastChannel where there is one, else the `storage` event. */
export function browserClaims(): Claims {
  if (typeof BroadcastChannel === 'undefined') return storageClaims(localStorage, window);
  const channel = new BroadcastChannel('mindhive.hold');
  return {
    post: (claim) => channel.postMessage(claim),
    listen: (hear) =>
      channel.addEventListener('message', (e) => {
        if (isClaim(e.data)) hear(e.data);
      }),
  };
}
