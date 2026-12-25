import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, layOut, mapCells, shellById, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { army, lastCell, oneMoreHers, unscouted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { begunAgain, BUILT_V30, fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen in a 15-minute session on Writing (☽), nothing scouted and a cell of hers left, the report dismissed: fallen, in tending, as version 26 would have left her before the swarm. */
const fell = (): GameState => {
  const habited = acted(advanceTo(army(oneMoreHers(unscouted(lastCell()), D(1e12))), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });
  const s = acted(habited, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/**
 * `state` as version 26 saved it, in the pause between attempts when
 * `pause` is given: no scout, re-attuning or vows for the next attempt;
 * the planets held since named for the pause; no completions or reliquaries
 * on the ladder or in the hive, and none of version 27's counts in a tally;
 * and the Grimoire's Bivouac and Tribute read, Tribute flagged.
 */
function v26(state: GameState, pause: { shell: string; vows: string[] } | null): string {
  const { scout: _s, attuning: _a, nextVows: _n, heldSinceSwarm, ...rest } = state;
  const { completions: _c, reliquaries: _r, ...ladder } = state.ladder;
  const { reliquaries: _hr, ...hive } = state.hive;
  const tally = (t: GameState['hive']['tally']) => (({ reliquaries: _1, reliquaryJelly: _2, reliquaryHoney: _3, completionJelly: _4, ...kept }) => kept)(t);
  const old = {
    ...rest,
    ladder,
    hive: { ...hive, tally: tally(hive.tally) },
    heldSinceBivouac: heldSinceSwarm,
    bivouac: pause,
    grimoire: { seen: [...state.grimoire.seen, 'Bivouac', 'Tribute'], flagged: [...state.grimoire.flagged, 'Tribute', 'Vow'] },
  };
  return JSON.stringify({ format: 'hive', version: 26, revision: 1, savedAt: 0, state: encode(old) });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 27 of the save: the next attempt planned in tending (spec 06, Between shells; #443)', () => {
  it('keeps a save in an attempt, the scout following the highest open shell and no vows taken for the next', () => {
    const state = fell();
    const loaded = load(v26(state, null));
    expect(loaded).toEqual({ ...begunAgain(state), scout: 'highest' });
    expect(loaded.nextVows).toEqual({});
    expect(loaded.heldSinceSwarm).toEqual(state.heldSinceSwarm);
  });

  it('swarms a save in the pause at once, on load, to the shell it had chosen, with its purchases, on the layout it showed', () => {
    const state = { ...fell(), queen: { fecund: 1, viaticum: 1, quickening: 0 }, jelly: D(3) };
    const loaded = load(v26(state, { shell: 'gamaliel', vows: ['adamant'] }));
    expect(loaded.ladder).toEqual({ ...state.ladder, shell: 'gamaliel' });
    expect(loaded.map.seed).toBe(state.map.seed);
    // Lilith fallen, Regnum begins it on a cell more (version 37), hers in the layout.
    expect(loaded.regnum).toHaveLength(1);
    const [granted] = loaded.regnum;
    const layout = layOut(state.map.seed, shellById('gamaliel'));
    expect(loaded.map.cells[granted!]!.side).toBe('hive');
    expect({ ...loaded.map, cells: { ...loaded.map.cells, [granted!]: layout.cells[granted!] } }).toEqual(layout);
    expect(Object.keys(loaded.map.cells)).toHaveLength(mapCells(shellById('gamaliel')).length);
    // Version 37 begins every attempt again bound to no vow; those taken for the next are kept.
    expect(loaded.vows).toEqual({});
    expect(loaded.nextVows).toEqual({ adamant: 1 });
    // Fecund 1 and Viaticum 1: 54 bees, and Gamaliel's 780 + 500 honey.
    expect(loaded.hive.brood).toBe(54);
    expect(loaded.honey).toEqual(D(1280));
    expect(loaded.jelly).toEqual(D(3));
    expect(loaded.scout).toBe('highest');
    // In the Tree's order.
    expect(loaded.heldSinceSwarm).toEqual(['Mars', 'Moon']);
    expect(loaded.habits).toEqual(state.habits);
  });

  it('drops the Grimoire’s retired entries and flags', () => {
    const loaded = load(v26(fell(), null));
    expect(loaded.grimoire.seen).not.toContain('Bivouac');
    expect(loaded.grimoire.seen).not.toContain('Tribute');
    expect(loaded.grimoire.flagged).not.toContain('Tribute');
    expect(loaded.grimoire.flagged).not.toContain('Vow');
  });

  it('round-trips the scout, the vows taken, the habits waiting to re-attune, completions, reliquaries and a report’s first half exactly', () => {
    const begun = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const halves = acted(advanceTo(begun, 30 * MIN), { type: 'endFocus', at: 30 * MIN });
    expect(halves.report?.half).toBeDefined();
    const acting = acted(fell(), { type: 'scout', shell: 'lilith', at: AT }, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: AT });
    // A completion and a reliquary recorded by hand: no short play reaches both.
    const planned = { ...acting, ladder: { ...acting.ladder, completions: [{ shell: 'lilith' as const, vows: {}, credited: 600 }], reliquaries: { lilith: [1] } }, hive: { ...acting.hive, reliquaries: [1] } };
    const store = createSaveStore(fakeStorage());
    for (const state of [halves, planned]) {
      const text = store.exportText(state);
      expect(JSON.parse(text).version).toBe(SAVE_VERSION);
      expect(store.importText(text)).toEqual({ ok: true, state });
    }
  });

  it('refuses a scout off the ladder, a re-attunement to no planet, and reliquaries that are not places in a list', () => {
    const s = fell();
    const wrong: GameState[] = [
      { ...s, scout: 'kether' as never },
      { ...s, scout: undefined as never },
      { ...s, attuning: { h1: 'Pluto' } as never },
      { ...s, ladder: { ...s.ladder, reliquaries: { lilith: [-1] } } },
      { ...s, ladder: { ...s.ladder, reliquaries: { kether: [0] } as never } },
      { ...s, hive: { ...s.hive, reliquaries: [0.5] } },
      { ...s, nextVows: undefined as never },
    ];
    const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('starts a built save’s import following the highest open shell', () => {
    const imported = importBuilt(JSON.parse(BUILT_V30));
    expect(imported.scout).toBe('highest');
  });
});
