/** Fake browsers for the tab tests: a shared storage, channel and clock, and tabs opened on them. */
import { vi } from 'vitest';
import { createTab, type Claim, type Claims, type Notice, type TabPage } from './tab';
import { apply, initialState, newGame, type GameState } from '../engine/engine';
import { createSaveStore } from '../save/store';
import { fakeStorage, KEY } from '../save/store.test-helper';

/** A fake BroadcastChannel: every tab on the bus hears every other tab's claims, never its own. */
export function fakeBus() {
  const listeners = new Set<{ hear: (c: Claim) => void }>();
  return {
    claims(): Claims {
      const me = { hear: (_: Claim) => {} };
      listeners.add(me);
      return {
        post: (c) => listeners.forEach((l) => l !== me && l.hear(c)),
        listen: (hear) => void (me.hear = hear),
      };
    },
  };
}

/** A fake document and window for one tab: visibility, and the events the tab listens for. */
export function fakePage(): TabPage & { hide(): void; show(): void; pagehide(): void; notices: Notice[] } {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
  const win = new EventTarget();
  const notices: Notice[] = [];
  return {
    doc,
    win,
    notices,
    notify: (kind) => void notices.push(kind),
    hide() {
      doc.visibilityState = 'hidden';
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    show() {
      doc.visibilityState = 'visible';
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    pagehide: () => void win.dispatchEvent(new Event('pagehide')),
  };
}

/** The opening hive with a Writing · ☉ habit (h1) and Sol beside the Heart. */
export const hived = (): GameState =>
  apply(apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

/** One browser: a shared storage and channel, a shared fake clock, and tabs opened on it. */
export function browser(seed: GameState = hived()) {
  const storage = fakeStorage();
  createSaveStore(storage).save(seed);
  const bus = fakeBus();
  let t = 1_000;
  const now = () => t;
  const open = () => {
    const page = fakePage();
    const tab = createTab({ storage, claims: bus.claims(), page, now, fresh: () => newGame() });
    return Object.assign(tab, { page });
  };
  return {
    storage,
    open,
    now,
    /** Moves the clock on, firing the autosave timers due. */
    pass(ms: number) {
      t += ms;
      vi.advanceTimersByTime(ms);
    },
    revision: () => JSON.parse(storage.data.get(KEY)!).revision as number,
    stored: () => createSaveStore(storage).load()!,
  };
}
