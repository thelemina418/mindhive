import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserClaims, CLAIM_KEY, storageClaims, type Claim } from './tab';
import type { Action } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { createSaveStore } from '../save/store';
import { fakeStorage, KEY } from '../save/store.test-helper';
import { browser, hived } from './tab.test-helper';

describe('one tab holds the hive', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('begin in A, open B, end in B, reload: tending, with no Away prompt', () => {
    const b = browser();
    const A = b.open();
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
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
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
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
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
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
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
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
    A.dispatch({ type: 'dismiss', at: b.now() });
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    expect(b.stored().session.mode).toBe('focus');
  });

  describe('saves at once', () => {
    /** Play before the action under test: each step dispatched at the time its offset (ms) has passed. */
    type Step = [number, (at: number) => Action];
    const begin: Step = [0, (at) => ({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at })];
    const end: Step = [5_000, (at) => ({ type: 'endFocus', at })];
    const whole: Step = [25 * 60_000, (at) => ({ type: 'endFocus', at })];
    // Hidden past the plan, so the time is away time.
    const away: Step[] = [begin, [1_000, (at) => ({ type: 'hide', at })], [26 * 60_000, (at) => ({ type: 'show', at })], end];
    const tend: Step = [1_000, (at) => ({ type: 'dismiss', at })];
    const breather: Step = [1_000, (at) => ({ type: 'takeBreather', at })];

    const cases: Record<string, [Step[], (at: number) => Action]> = {
      'on Begin': [[], (at) => ({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at })],
      'on End': [[begin], (at) => ({ type: 'endFocus', at })],
      'on pause': [[begin], (at) => ({ type: 'pause', at })],
      'on resume': [[begin, [1_000, (at) => ({ type: 'pause', at })]], (at) => ({ type: 'resume', at })],
      'on the honesty answer': [away, (at) => ({ type: 'answerHonesty', working: true, at })],
      'on Tend': [[begin, whole], (at) => ({ type: 'dismiss', at })],
      'on taking a breather': [[begin, whole, tend], (at) => ({ type: 'takeBreather', at })],
      'on returning early': [[begin, whole, tend, breather], (at) => ({ type: 'endBreather', at })],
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
      expect(b.stored().session).toEqual(tab.state.value.session);
    });
  });

  it('keeps a habit made in A when B opens: B sees it', () => {
    const b = browser();
    const A = b.open();
    b.pass(1_000);
    A.dispatch({ type: 'createHabit', name: 'Reading', planet: 'Mars', at: b.now() });
    const B = b.open();
    expect(B.state.value.habits.map((h) => h.name)).toEqual(['Writing', 'Reading']);
  });

  it('refuses an import while frozen', () => {
    const b = browser();
    const A = b.open();
    b.open();
    const written = b.storage.data.get(KEY);
    expect(A.importText(createSaveStore(fakeStorage()).exportText({ ...hived(), credited: 99 }))).toBe('stale');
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

  it('starts the game over with the focus kept: its time, habits and settings stay, the hive and all it won go', () => {
    const won = { ...hived(), credited: 99, planetTime: { Sun: 99 }, openingSeen: true, mute: true, jelly: D(40) };
    const b = browser({ ...won, ladder: { ...won.ladder, shell: 'lilith', defeats: [{ shell: 'propylaia', vows: {}, credited: 50 }] } });
    const A = b.open();
    expect(A.clearSave(true)).toBe(true);
    expect(A.state.value.habits.map((h) => h.name)).toEqual(['Writing']);
    expect(b.stored()).toMatchObject({ credited: 99, planetTime: { Sun: 99 }, openingSeen: true, mute: true, ladder: { shell: 'propylaia', defeats: [] } });
    expect(toNumber(A.state.value.jelly)).toBe(0);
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

  // An open page plays the hive (spec 02), so a frame in tending changes the game: only autosaves with no frame between them change nothing.
  it('an autosave that finds nothing changed does not bump the revision', () => {
    const b = browser();
    b.open();
    const before = b.revision();
    for (let i = 0; i < 3; i++) b.pass(10_000);
    expect(b.revision()).toBe(before);
  });

  it('saves the hive a focus session played', () => {
    const b = browser();
    const A = b.open();
    const before = b.revision();
    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    b.pass(10_000);
    A.frame(b.now());
    b.pass(10_000);
    expect(b.revision()).toBeGreaterThan(before);
    expect(b.stored().honey.toNumber()).toBeGreaterThan(0);
  });

  it('freezes instead of writing when it finds a newer save it never heard claimed', () => {
    const b = browser();
    const A = b.open();
    // Another holder wrote a newer revision, but its claim never reached A.
    const other = createSaveStore(b.storage);
    other.load();
    other.save({ ...hived(), credited: 7 });
    const written = b.storage.data.get(KEY);

    A.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });

    expect(A.held.value).toBe(false);
    expect(b.storage.data.get(KEY)).toBe(written);
    expect(A.importText(createSaveStore(fakeStorage()).exportText(hived()))).toBe('stale');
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
