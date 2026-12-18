import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advance, advanceTo, heartOf, initialState, mapCells, returnReport, shellById, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { crafted } from '../engine/ground.test-helper';
import { acted, habited } from '../engine/cadence.test-helper';
import { BUILT_V30, fakeStorage, KEY } from './store.test-helper';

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

/** `state` as version 8 saved it: no ladder, no royal jelly, no Queen powers, no vows, no bivouac, no royal jelly in a report's start, and no planet on a session in the history. */
const v8 = (state: GameState) => {
  const { ladder: _, jelly: __, queen: _____, vows: ___, bivouac: ____, ...rest } = state;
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
  const start = acted({ ...habited(), map: initialState(5, shell).map, ladder: { shell, defeats: [] } }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
  return acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
};

/** Lilith (seed 5) with 600 credited seconds and the hive holding every cell but her heart, struck down to a hold of 1: she falls in the first second played. */
const lastCell = (): GameState => {
  const lilith = shellById('lilith');
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(lilith).map(({ key }) => [key, key === heartOf(lilith) ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return { ...crafted(cells, 400), credited: 600 };
};

describe('version 9 of the save: the ladder', () => {
  it('migrates a version 8 save to attempting Lilith, the rest as it was', () => {
    const ended = playedOn('lilith');
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(ended) })).load()!;
    expect(loaded.ladder).toEqual({ shell: 'lilith', defeats: [] });
    expect(loaded.jelly.toNumber()).toBe(0);
    expect(loaded.queen).toEqual({ fecund: 0, viaticum: 0, quickening: 0, temenos: 0 });
    expect(loaded.vows).toEqual([]);
    expect(loaded.bivouac).toBeNull();
    // Version 15 keeps no cell levels.
    expect(loaded).toEqual({ ...ended, levels: {} });
  });

  it('records on each session in a version 8 history its habit’s planet, ☉ for none: no habit had been re-attuned', () => {
    const ended = acted(playedOn('lilith'), { type: 'dismiss', at: 20 * MIN }, { type: 'beginFocus', habit: null, minutes: 25, at: 20 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(acted(advanceTo(ended, 30 * MIN), { type: 'endFocus', at: 30 * MIN })) })).load()!;
    expect(loaded.history.map((e) => e.kind === 'session' && e.planet)).toEqual(['Moon', 'Sun']);
  });

  it('round-trips a game on a later shell exactly, its map and the shell attempted', () => {
    const state = playedOn('ghagsheblah');
    expect(Object.keys(state.map.cells)).toHaveLength(101);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(16);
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
      const state = { ...playedOn(shell), ladder: { shell, defeats: [{ shell: 'thaumiel' as const, vows: [], credited: 0 }, { shell: 'shell-11' as const, vows: [], credited: 0 }] } };
      const text = createSaveStore(fakeStorage()).exportText(state);
      expect(createSaveStore(fakeStorage()).importText(text), shell).toEqual({ ok: true, state });
    }
    const fresh = initialState();
    for (const bad of ['shell-10', 'shell-011', 'shell-11.5', 'shell-1e3', 'Shell 11']) {
      const wrong: GameState[] = [
        { ...fresh, ladder: { shell: bad as never, defeats: [] } },
        { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: bad as never, vows: [], credited: 0 }] } },
      ];
      for (const state of wrong) {
        const text = JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });
        expect(createSaveStore(fakeStorage()).importText(text), bad).toEqual({ ok: false, refusal: 'unreadable' });
      }
    }
  });

  it('refuses a shell off the ladder, or a map that is not the shell’s', () => {
    const fresh = initialState();
    const wrong: GameState[] = [
      { ...fresh, ladder: { shell: 'kether' as never, defeats: [] } },
      { ...fresh, ladder: undefined as never },
      // Lilith's ground is too small for Gha'agsheblah's.
      { ...fresh, ladder: { shell: 'ghagsheblah', defeats: [] } },
      { ...fresh, ladder: { shell: 'lilith', defeats: undefined as never } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'kether' as never, vows: [], credited: 0 }] } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vows: [3 as never], credited: 0 }] } },
      { ...fresh, ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vows: [], credited: -1 }] } },
      { ...fresh, jelly: undefined as never },
      { ...fresh, vows: [3 as never] },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });

  it('starts a built save’s import on Propylaia, as a new game, with no defeats and no royal jelly (#305)', () => {
    const imported = importBuilt(JSON.parse(BUILT_V30));
    expect(imported.ladder).toEqual({ shell: 'propylaia', defeats: [] });
    expect(imported.jelly.toNumber()).toBe(0);
    expect(imported.vows).toEqual([]);
  });

  it('records a version 8 save’s fallen Lilith as her defeat, with no vows, and pays her first bounty', () => {
    const fell = advance(lastCell(), 1, 'breather');
    expect(fell.ladder.defeats).toHaveLength(1);
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(fell) })).load()!;
    expect(loaded.ladder).toEqual({ shell: 'lilith', defeats: [{ shell: 'lilith', vows: [], credited: 600 }] });
    expect(loaded.jelly.toNumber()).toBe(10);
    expect(loaded).toEqual(fell);
  });

  it('keeps a version 8 report of Lilith’s fall showing her bounty and no tribute', () => {
    const start = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
    const ended = acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
    const loaded = createSaveStore(fakeStorage({ [KEY]: v8(ended) })).load()!;
    expect(loaded.report?.from?.jelly.toNumber()).toBe(0);
    const kinds = returnReport(loaded).map((l) => l.kind);
    expect(kinds).toContain('bounty');
    expect(kinds).not.toContain('tribute');
  });

  it('round-trips a session’s start with its royal jelly', () => {
    const fell = acted(advance(advanceTo(lastCell(), 0), 1, 'breather'), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
    expect(fell.session.from?.jelly.toNumber()).toBe(10);
    const text = createSaveStore(fakeStorage()).exportText(fell);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: fell });
  });

  it('round-trips the defeats and royal jelly exactly', () => {
    const fell = advance(lastCell(), 1, 'breather');
    const text = createSaveStore(fakeStorage()).exportText(fell);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: fell });
  });
});
