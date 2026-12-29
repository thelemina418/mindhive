import { signal, type ReadonlySignal } from '@preact/signals';
import { keepingFocus, plannedEndReached, secondsToAnnouncedEnd, type Action, type GameState } from '../engine/engine';
import { createSaveStore, type Refusal, type SaveStorage } from '../save/store';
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

/** What the holding tab announces: a planned session's end reached, or a breather's end. */
export type Notice = 'sessionEnd' | 'breatherEnd';

/**
 * The page a tab runs in: its document (visibility) and window (`pagehide`),
 * and how it tells the player a session or breather has ended (in the
 * browser, a system notification and a chime unless muted).
 */
export interface TabPage {
  readonly doc: EventTarget & { readonly visibilityState: DocumentVisibilityState };
  readonly win: EventTarget;
  notify(kind: Notice): void;
  /** Asks the player's leave to notify, if needed: called on every Begin focus. */
  askToNotify?: () => void;
  /** Sounds the chime once, as it will at an end: called as it is turned on, so the player hears whether it can be heard. */
  soundChime?: () => void;
  /** Asks the browser to keep the save when it is short of space (#629): called as a report is closed, so never before there is a session to keep nor during one. */
  askToKeep?: () => void;
}

/**
 * What passing time from `before` to `after` announces: a planned session
 * whose running time reached its plan (once: a session already past it, in
 * overrun, announces nothing more), or a breather that ended by itself.
 */
function noticeOf(before: GameState, after: GameState): Notice | null {
  const planned = before.session.mode === 'focus' && before.session.minutes !== null && !plannedEndReached(before);
  if (planned && (plannedEndReached(after) || after.session.mode !== 'focus')) return 'sessionEnd';
  if (before.session.mode === 'breather' && after.session.mode !== 'breather') return 'breatherEnd';
  return null;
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
  /** The texts of the saves this browser holds that the game could not read (#629), oldest first. */
  setAside(): readonly string[];
  /** Imports save text, the rewrite's or the game as built's: true, or why it was refused (a frozen tab refuses as `stale`). */
  importText(text: string): true | Refusal;
  /** Starts a new game, the Opening unseen, and saves it over the old: false while frozen. With `keepFocus` the new game keeps what real time earned (`keepingFocus`). */
  clearSave(keepFocus?: boolean): boolean;
}

/** Whether `x` is a claim: what either carrier hears is checked before it is believed. */
export const isClaim = (x: unknown): x is Claim =>
  typeof x === 'object' && x !== null && typeof (x as Claim).tab === 'string' && typeof (x as Claim).at === 'number';

export function createTab({ storage, claims, page, now, fresh, id = Math.random().toString(36).slice(2) }: TabOptions): Tab {
  const store = createSaveStore(storage, { now });
  const host = createHost(store.load() ?? fresh(), now());
  const held = signal(true);
  let mine: Claim = { tab: id, at: now() };

  /**
   * One one-shot timer for the next end the engine plans, so a hidden tab,
   * whose frames stop and whose intervals the browser throttles, still
   * announces it on time. Set again only when that end moves, so a timer
   * set while visible is not replaced by one set from a throttled interval.
   */
  let timer: ReturnType<typeof setTimeout> | undefined;
  let due: number | null = null;
  const schedule = (at: number) => {
    const left = held.value ? secondsToAnnouncedEnd(host.state.value) : null;
    const next = left === null ? null : at + Math.ceil(left * 1000);
    if (next !== null && due !== null && Math.abs(next - due) < 1000) return;
    clearTimeout(timer);
    due = next;
    if (next !== null)
      timer = setTimeout(() => {
        due = null;
        frame(now());
      }, next - at);
  };

  const freeze = () => {
    held.value = false;
    schedule(now());
  };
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
  // A game the store imported from the game as built, or a new one, is written at once (ADR 0017).
  save();
  // A save reopened mid-session or mid-breather has its end ahead already.
  schedule(now());

  /** Brings the held hive up to `at`, announcing an end it passes, and saving one that changed the mode. */
  const frame = (at: number) => {
    if (!held.value) return;
    const before = host.state.value;
    host.frame(at);
    const after = host.state.value;
    const notice = noticeOf(before, after);
    if (notice) page.notify(notice);
    // A session that ends by itself changes the cadence as End does.
    if (after.session.mode !== before.session.mode) save();
    schedule(at);
  };

  return {
    state: host.state,
    held,
    frame,
    dispatch(action) {
      if (!held.value) return;
      // Time passes first, so an end it reaches is announced before the action applies (an End after the plan, say).
      frame(action.at);
      if (action.type === 'beginFocus') page.askToNotify?.();
      if (action.type === 'dismiss') page.askToKeep?.();
      const before = host.state.value;
      host.dispatch(action);
      // Every action that changed the game is saved at once, so a takeover never loses it.
      if (host.state.value !== before) save();
      if (action.type === 'setMute' && !action.on) page.soundChime?.();
      schedule(action.at);
    },
    useHere() {
      host.restart(store.load() ?? host.state.value, now());
      claim();
      reportVisibility();
      schedule(now());
    },
    exportText: () => store.exportText(host.state.value),
    setAside: store.setAside,
    importText(text) {
      if (!held.value) return 'stale';
      const result = store.importText(text);
      if (!result.ok) {
        if (result.refusal === 'stale') freeze();
        return result.refusal;
      }
      host.replace(result.state);
      schedule(now());
      return true;
    },
    clearSave(keepFocus = false) {
      if (!held.value) return false;
      // As a freshly opened tab with no save starts: a new game from `fresh`, through the host's restart path.
      host.restart(keepFocus ? keepingFocus(host.state.value, fresh()) : fresh(), now());
      save();
      schedule(now());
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
