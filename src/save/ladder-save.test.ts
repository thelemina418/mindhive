import { NO_HEROES } from '../engine/state';
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advance, advanceTo, initialState, NO_QUEEN, type GameState } from '../engine/engine';
import { army, lastCell as lastCellOf, lastHeart, oneMoreOnShell } from '../engine/ground.test-helper';
import { acted, habited } from '../engine/cadence.test-helper';
import { begunAgainUnsheeted, BUILT_V30, fakeStorage, KEY } from './store.test-helper';
import { SAVE_VERSION } from './migrations';

const MIN = 60_000;

/** A return report's start as version 8 kept it: no royal jelly. */
const startV8 = <T,>(from: T): T => {
  if (from === null || from === undefined) return from;
  const { jelly: _, ...rest } = from as T & { jelly: unknown };
  return rest as T;
};

/** A history entry as version 8 kept it: a session with no planet. */
const entryV8 = (e: GameState['history'][number]) => {
  if (e.kind !== 'session') return e;
  const { planet: _, ...rest } = e;
  return rest;
};

/** `state` as version 8 saved it: no ladder, no royal jelly, no Queen powers, no vows, no royal jelly in a report's start, and no planet on a session in the history. */
const v8 = (state: GameState) => {
  const { ladder: _, jelly: __, queen: _____, vow: ___, ...rest } = state;
  const old = {
    ...rest,
    history: rest.history.map(entryV8),
    session: { ...rest.session, from: startV8(rest.session.from) },
    report: rest.report && { ...rest.report, from: startV8(rest.report.from) },
  };
  return JSON.stringify({ format: 'hive', version: 8, revision: 1, savedAt: 0, state: encode(old) });
};

/** A game on `shell` (seed 5, a shape no play reaches yet), focused for 20 minutes and ended. */
const playedOn = (shell: GameState['ladder']['shell']): GameState => {
  const start = acted({ ...habited(), map: initialState(5, shell).map, ladder: { shell, defeats: [], completions: [], reliquaries: {} } }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
  return acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
};

/** Lilith's last cell (`lastCell`) with 600 credited seconds: she falls in the first second played. */
const lastCell = (): GameState => ({ ...lastCellOf('lilith'), credited: 600 });

describe('version 9 of the save: the ladder', () => {
  it('migrates a version 8 save to attempting Lilith, the rest as it was', () => {
    const ended = playedOn('lilith');
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(ended) })).load()!;
    expect(loaded.ladder).toEqual({ shell: 'lilith', defeats: [], completions: [], reliquaries: {} });
    expect(loaded.jelly.toNumber()).toBe(0);
    expect(loaded.queen).toEqual(NO_QUEEN);
    expect(loaded.vow).toBe(0);
    // Version 19 begins the attempt again (#350).
    expect(loaded).toEqual(begunAgainUnsheeted(ended));
  });

  it('records on each session in a version 8 history its habit’s planet, ☉ for none: no habit had been re-attuned', () => {
    const ended = acted(playedOn('lilith'), { type: 'dismiss', at: 20 * MIN }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 20 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(acted(advanceTo(ended, 30 * MIN), { type: 'endFocus', at: 30 * MIN })) })).load()!;
    expect(loaded.history.map((e) => e.kind === 'session' && e.planet)).toEqual(['Moon', 'Sun']);
  });

  it('round-trips a game on a later shell exactly, its map and the shell attempted', () => {
    const state = playedOn('ghagsheblah');
    expect(Object.keys(state.map.cells)).toHaveLength(101);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('round-trips a game on Choronzon and one on Thaumiel exactly (spec 08)', () => {
    for (const shell of ['choronzon', 'thaumiel'] as const) {
      const state = playedOn(shell);
      const text = createSaveStore(fakeStorage()).exportText(state);
      expect(createSaveStore(fakeStorage()).importText(text), shell).toEqual({ ok: true, state });
    }
  });

  it('round-trips a game on a numbered shell exactly, and refuses a malformed numbered id (spec 08)', () => {
    for (const shell of ['shell-11', 'shell-40'] as const) {
      const state = { ...playedOn(shell), ladder: { shell, defeats: [{ shell: 'thaumiel' as const, vow: 0, credited: 0 }, { shell: 'shell-11' as const, vow: 0, credited: 0 }], completions: [], reliquaries: {} } };
      const text = createSaveStore(fakeStorage()).exportText(state);
      expect(createSaveStore(fakeStorage()).importText(text), shell).toEqual({ ok: true, state });
    }
    const fresh = initialState();
    for (const bad of ['shell-10', 'shell-011', 'shell-11.5', 'shell-1e3', 'Shell 11']) {
      const wrong: GameState[] = [
        { ...fresh, ladder: { shell: bad as never, defeats: [], completions: [], reliquaries: {} } },
        { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: bad as never, vow: 0, credited: 0 }], completions: [], reliquaries: {} } },
      ];
      for (const state of wrong) {
        const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });
        expect(createSaveStore(fakeStorage()).importText(text), bad).toEqual({ ok: false, refusal: 'unreadable' });
      }
    }
  });

  it('refuses a shell off the ladder, or a map that is not the shell’s', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, ladder: { shell: 'kether' as never, defeats: [], completions: [], reliquaries: {} } },
      { ...fresh, ladder: undefined as never },
      // Lilith's ground is too small for Gha'agsheblah's.
      { ...fresh, ladder: { shell: 'ghagsheblah', defeats: [], completions: [], reliquaries: {} } },
      { ...fresh, ladder: { shell: 'lilith', defeats: undefined as never, completions: [], reliquaries: {} } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'kether' as never, vow: 0, credited: 0 }], completions: [], reliquaries: {} } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vow: 'x' as never, credited: 0 }], completions: [], reliquaries: {} } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vow: 0, credited: -1 }], completions: [], reliquaries: {} } },
      { ...fresh, jelly: undefined as never },
      { ...fresh, vow: 'x' as never },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });

  it('starts a built save’s import on Propylaia, as a new game, with no defeats and no royal jelly (#305)', () => {
    const imported = importBuilt(JSON.parse(BUILT_V30));
    expect(imported.ladder).toEqual({ shell: 'propylaia', defeats: [], completions: [], reliquaries: {} });
    expect(imported.jelly.toNumber()).toBe(0);
    expect(imported.vow).toBe(0);
  });

  it('records a version 8 save’s fallen Lilith as her defeat, with no vows, and pays her first bounty', () => {
    // Nothing marked and a cell of hers left, so the hive stays on her and her fall is not her completion.
    const fell = advance(army(oneMoreOnShell(lastCell())), 1, 'breather');
    expect(fell.ladder.defeats).toHaveLength(1);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(fell) })).load()!;
    expect(loaded.ladder).toEqual({ shell: 'lilith', defeats: [{ shell: 'lilith', vow: 0, credited: 600, hero: 'every' }], completions: [], reliquaries: {} });
    expect(loaded.jelly.toNumber()).toBe(30);
    // Version 37 begins the attempt again on Lilith, her defeat and bounty kept (#475).
    expect(loaded).toEqual({ ...begunAgainUnsheeted(fell), heroes: NO_HEROES, told: ['lilith-after'] });
  });

  it('round-trips a session’s start with its royal jelly', () => {
    const fell = acted(advance(advanceTo(lastHeart(), 0), 1, 'breather'), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    expect(fell.session.from?.jelly.toNumber()).toBe(30);
    const text = createSaveStore(fakeStorage()).exportText(fell);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: fell });
  });

  it('round-trips the defeats and royal jelly exactly', () => {
    const fell = advance(lastCell(), 1, 'breather');
    const text = createSaveStore(fakeStorage()).exportText(fell);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: fell });
  });
});
