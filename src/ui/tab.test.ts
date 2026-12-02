import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserClaims, CLAIM_KEY, createTab, storageClaims, type Claim, type Claims, type Notice, type TabPage } from './tab';
import { apply, initialState, newGame, type Action, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { createSaveStore } from '../save/store';
import { fakeStorage, KEY } from '../save/store.test-helper';

/** A fake BroadcastChannel: every tab on the bus hears every other tab's claims, never its own. */
function fakeBus() {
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
function fakePage(): TabPage & { hide(): void; show(): void; pagehide(): void; notices: Notice[] } {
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
const hived = (): GameState =>
  apply(apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

/** One browser: a shared storage and channel, a shared fake clock, and tabs opened on it. */
function browser(seed: GameState = hived()) {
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

describe('one tab holds the hive', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('begin in A, open B, end in B, reload: tending, with no Away prompt', () => {
    const b = browser();
    const A = b.open();
    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    b.pass(5_000);
    A.frame(b.now());

    const B = b.open();
    expect(A.held.value).toBe(false);
    expect(B.held.value).toBe(true);
    expect(B.state.value.session.mode).toBe('focus');

    b.pass(30_000);
    A.page.hide();
    b.pass(60_000);
    B.dispatch({ type: 'endFocus', at: b.now() });
    b.pass(60_000);

    const reloaded = b.open();
    expect(reloaded.state.value.session.mode).toBe('tending');
    expect(reloaded.state.value.honesty).toBeNull();
  });

  it('a hidden A never overwrites B', () => {
    const b = browser();
    const A = b.open();
    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    b.pass(5_000);
    const B = b.open();
    B.dispatch({ type: 'endFocus', at: b.now() });
    const written = b.storage.data.get(KEY);

    A.page.hide();
    b.pass(60_000);
    A.frame(b.now());
    A.page.show();
    A.page.pagehide();

    expect(b.storage.data.get(KEY)).toBe(written);
    expect(B.held.value).toBe(true);
  });

  it('a frozen tab never writes, ignores the player, and its clock stands still', () => {
    const b = browser();
    const A = b.open();
    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    b.open();
    const frozen = A.state.value;
    const written = b.storage.data.get(KEY);

    b.pass(30_000);
    A.frame(b.now());
    A.dispatch({ type: 'pause', at: b.now() });
    A.page.hide();
    A.page.pagehide();

    expect(A.state.value).toBe(frozen);
    expect(b.storage.data.get(KEY)).toBe(written);
  });

  it('Use here re-reads the save, then holds the hive', () => {
    const b = browser();
    const A = b.open();
    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    b.pass(5_000);
    const B = b.open();
    b.pass(5_000);
    B.dispatch({ type: 'endFocus', at: b.now() });

    b.pass(1_000);
    A.useHere();

    expect(A.held.value).toBe(true);
    expect(B.held.value).toBe(false);
    expect(A.state.value.session.mode).toBe('tending');
    expect(A.state.value.credited).toBe(B.state.value.credited);
    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    expect(b.stored().session.mode).toBe('focus');
  });

  describe('saves at once', () => {
    /** Play before the action under test: each step dispatched at the time its offset (ms) has passed. */
    type Step = [number, (at: number) => Action];
    const begin: Step = [0, (at) => ({ type: 'beginFocus', habit: 'h1', minutes: 25, at })];
    const end: Step = [5_000, (at) => ({ type: 'endFocus', at })];
    const whole: Step = [25 * 60_000, (at) => ({ type: 'endFocus', at })];
    // Hidden past the plan, so the time is away time.
    const away: Step[] = [begin, [1_000, (at) => ({ type: 'hide', at })], [26 * 60_000, (at) => ({ type: 'show', at })], end];
    const breather: Step = [1_000, (at) => ({ type: 'takeBreather', at })];

    const cases: Record<string, [Step[], (at: number) => Action]> = {
      'on Begin': [[], (at) => ({ type: 'beginFocus', habit: 'h1', minutes: 25, at })],
      'on End': [[begin], (at) => ({ type: 'endFocus', at })],
      'on pause': [[begin], (at) => ({ type: 'pause', at })],
      'on resume': [[begin, [1_000, (at) => ({ type: 'pause', at })]], (at) => ({ type: 'resume', at })],
      'on the honesty answer': [away, (at) => ({ type: 'answerHonesty', working: true, at })],
      'on taking a breather': [[begin, whole], (at) => ({ type: 'takeBreather', at })],
      'on returning early': [[begin, whole, breather], (at) => ({ type: 'endBreather', at })],
    };
    for (const [name, [steps, action]] of Object.entries(cases)) {
      it(name, () => {
        const b = browser();
        const tab = b.open();
        for (const [after, step] of steps) {
          b.pass(after);
          tab.dispatch(step(b.now()));
        }
        b.pass(1_000);
        tab.frame(b.now());
        const before = b.revision();
        tab.dispatch(action(b.now()));
        expect(b.revision()).toBe(before + 1);
        expect(b.stored().session).toEqual(tab.state.value.session);
      });
    }

    it('on pagehide', () => {
      const b = browser();
      const tab = b.open();
      tab.dispatch(begin[1](b.now()));
      b.pass(1_000);
      tab.frame(b.now());
      const before = b.revision();
      tab.page.pagehide();
      expect(b.revision()).toBe(before + 1);
      expect(b.stored().honey).toEqual(tab.state.value.honey);
    });
  });

  describe('keeps the tending a takeover would otherwise lose', () => {
    const cases: Record<string, [Action, (s: GameState) => unknown]> = {
      'a placement': [{ type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 }, (s) => s.hive.contents['2,0']],
      'a purchase': [{ type: 'buySign', sign: 'Leo', max: false, at: 0 }, (s) => s.zodiac.Leo],
    };
    for (const [name, [action, read]] of Object.entries(cases)) {
      it(`${name} in A, then B opens: B sees it`, () => {
        const b = browser({ ...hived(), honey: D(1_000) });
        const A = b.open();
        b.pass(1_000);
        A.dispatch({ ...action, at: b.now() } as Action);
        expect(read(A.state.value)).toBeDefined();

        const B = b.open();
        expect(read(B.state.value)).toEqual(read(A.state.value));
      });
    }
  });

  it('refuses an import while frozen', () => {
    const b = browser();
    const A = b.open();
    b.open();
    const written = b.storage.data.get(KEY);
    expect(A.importText(createSaveStore(fakeStorage()).exportText({ ...hived(), credited: 99 }))).toBe(false);
    expect(b.storage.data.get(KEY)).toBe(written);
  });

  it('clears the save to a new game, the Opening unseen, and writes it at once', () => {
    const b = browser({ ...hived(), credited: 99, openingSeen: true });
    const A = b.open();
    expect(A.clearSave()).toBe(true);
    expect(A.state.value.habits).toEqual([]);
    expect(A.state.value.credited).toBe(0);
    expect(A.state.value.openingSeen).toBe(false);
    expect(b.stored()).toMatchObject({ habits: [], credited: 0, openingSeen: false });
  });

  it('refuses to clear the save while frozen', () => {
    const b = browser();
    const A = b.open();
    b.open();
    const written = b.storage.data.get(KEY);
    expect(A.clearSave()).toBe(false);
    expect(A.state.value.habits).toHaveLength(1);
    expect(b.storage.data.get(KEY)).toBe(written);
  });

  it('a tick that changes nothing does not bump the revision', () => {
    const b = browser();
    const A = b.open();
    const before = b.revision();
    for (let i = 0; i < 3; i++) {
      b.pass(10_000);
      A.frame(b.now());
    }
    expect(b.revision()).toBe(before);
  });

  it('freezes instead of writing when it finds a newer save it never heard claimed', () => {
    const b = browser();
    const A = b.open();
    // Another holder wrote a newer revision, but its claim never reached A.
    const other = createSaveStore(b.storage);
    other.load();
    other.save({ ...hived(), credited: 7 });
    const written = b.storage.data.get(KEY);

    A.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });

    expect(A.held.value).toBe(false);
    expect(b.storage.data.get(KEY)).toBe(written);
    expect(A.importText(createSaveStore(fakeStorage()).exportText(hived()))).toBe(false);
  });
});

describe('the holding tab announces the end of a session or breather', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const MIN = 60_000;

  /** A tab of a fresh browser in a 25-minute session begun now. */
  function focusing() {
    const b = browser();
    const tab = b.open();
    tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    /** Passes `ms` in frames a minute apart, as the clock would. */
    const run = (ms: number) => {
      for (let left = ms; left > 0; left -= MIN) {
        b.pass(Math.min(MIN, left));
        tab.frame(b.now());
      }
    };
    return { b, tab, run };
  }

  it('once at the planned end, not again while the session runs on past it', () => {
    const { tab, run } = focusing();
    run(24 * MIN);
    expect(tab.page.notices).toEqual([]);
    run(MIN);
    expect(tab.page.notices).toEqual(['sessionEnd']);
    run(30 * MIN);
    expect(tab.state.value.session.mode).toBe('focus');
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('at the planned end with Overrun off, as the session ends by itself', () => {
    const { tab, run, b } = focusing();
    tab.dispatch({ type: 'setOverrun', on: false, at: b.now() });
    run(26 * MIN);
    expect(tab.state.value.session.mode).toBe('tending');
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('at the planned end reached while the tab is hidden', () => {
    const { tab, run } = focusing();
    tab.page.hide();
    run(26 * MIN);
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('on time in a hidden tab whose frames have stopped: one timer, set for the end the engine plans', () => {
    const { b, tab, run } = focusing();
    tab.page.hide();
    // No frame at all from here: only the tab's own timer can announce.
    b.pass(25 * MIN - 1_000);
    expect(tab.page.notices).toEqual([]);
    b.pass(1_000);
    expect(tab.page.notices).toEqual(['sessionEnd']);

    tab.page.show();
    run(MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    const length = tab.state.value.breather!.length * 1000;
    tab.page.hide();
    b.pass(length - 1_000);
    expect(tab.page.notices).toEqual(['sessionEnd']);
    b.pass(1_000);
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd']);
  });

  it('never for a session ended before its plan', () => {
    const { b, tab, run } = focusing();
    run(10 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    run(30 * MIN);
    expect(tab.page.notices).toEqual([]);
  });

  it('once when a breather ends by itself, never when it is returned from early', () => {
    const { b, tab, run } = focusing();
    run(25 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    run(6 * MIN);
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd']);

    tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    run(25 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    run(MIN);
    tab.dispatch({ type: 'endBreather', at: b.now() });
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd', 'sessionEnd']);
  });

  it('never from a frozen tab', () => {
    const { b, tab, run } = focusing();
    b.open();
    run(30 * MIN);
    expect(tab.page.notices).toEqual([]);
  });

  it('asks to notify on Begin', () => {
    const b = browser();
    const tab = b.open();
    const asked: number[] = [];
    tab.page.askToNotify = () => void asked.push(1);
    tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
    expect(asked).toEqual([1]);
  });
});

describe('claims by the storage event, where there is no BroadcastChannel', () => {
  /** A storage event as the browser fires it in every other tab. */
  const event = (key: string, newValue: string | null) => Object.assign(new Event('storage'), { key, newValue });

  it('writes each claim, and hears another tab’s', () => {
    const storage = fakeStorage();
    const win = new EventTarget();
    const claims = storageClaims(storage, win);
    const heard: Claim[] = [];
    claims.listen((c) => heard.push(c));

    claims.post({ tab: 'a', at: 5 });
    win.dispatchEvent(event(CLAIM_KEY, storage.data.get(CLAIM_KEY)!));

    expect(heard).toEqual([{ tab: 'a', at: 5 }]);
  });

  it('ignores the save and anything that is not a claim', () => {
    const win = new EventTarget();
    const heard: Claim[] = [];
    storageClaims(fakeStorage(), win).listen((c) => heard.push(c));
    win.dispatchEvent(event(KEY, '{"tab":"a","at":5}'));
    win.dispatchEvent(event(CLAIM_KEY, '{"tab":'));
    win.dispatchEvent(event(CLAIM_KEY, null));
    expect(heard).toEqual([]);
  });
});

describe('claims by BroadcastChannel', () => {
  afterEach(() => void vi.unstubAllGlobals());

  it('hears another tab’s claim, and ignores any message that is not a claim, as the storage event does', () => {
    const channels: EventTarget[] = [];
    vi.stubGlobal(
      'BroadcastChannel',
      class extends EventTarget {
        constructor() {
          super();
          channels.push(this);
        }
        postMessage() {}
      },
    );
    const heard: Claim[] = [];
    browserClaims().listen((c) => heard.push(c));
    const message = (data: unknown) => channels[0]!.dispatchEvent(Object.assign(new Event('message'), { data }));

    message({ tab: 'a', at: 5 });
    message({ tab: 'b' });
    message('a claim');
    message(null);

    expect(heard).toEqual([{ tab: 'a', at: 5 }]);
  });
});
