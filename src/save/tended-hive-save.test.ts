import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { decode, encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { initialState, permits, apply, showsBeganAgain, beganAgainLines, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { BUILT_V30, fakeStorage, KEY } from './store.test-helper';
import { withPlanets } from './planet-migration';

/**
 * Version 14 saves written by the game before the tended hive (master at
 * `SAVE_VERSION = 14`): one on Lilith mid-attempt, a session played, the soldiers'
 * share at 50% and the push at `heart`, a fort standing on 1,0 and a comb on
 * 0,1, a spur marked on 9,1, wax at level 2, brood at 1 and a point bought;
 * Propylaia fallen, 9 royal jelly, fecund at 1, bound to Adamant, and the
 * Grimoire's Fort, Spur, Wax, Comb and Propylaia read. The other in the
 * bivouac, Gamaliel chosen. Both past the Opening, as a game played is.
 */
const fixture = (name: string): string => readFileSync(join(import.meta.dirname, `fixtures/${name}.save.json`), 'utf8');
const MID = fixture('v14-mid-attempt');
const BIVOUAC = fixture('v14-bivouac');

/** The fixture's state as version 14 held it, its numbers decoded. */
const saved = (text: string): Record<string, unknown> => decode(JSON.parse(text).state) as Record<string, unknown>;
const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

/** What nothing that begins again may touch (spec 04, Disclosure); the jelly and the Queen's powers are version 41's to pay back (`queen-save.test.ts`). */
const PERMANENT = ['planetTime', 'credited', 'habits', 'habitCount', 'history', 'intentions', 'plan', 'deeds', 'carried', 'carriedDeeds', 'openingSeen', 'mute', 'overrun'] as const;

/** What a save keeps, as version 47 gives its sessions to planets (`planet-save.test.ts`). */
const kept = (before: unknown) => withPlanets(before) as Record<string, unknown>;

/** A list of vows as version 28 holds it: each at level I (none here is Vigil's old name). */
const leveled = (vows: readonly string[]) => Object.fromEntries(vows.map((v) => [v, 1]));

/** The ladder as version 28 holds it: no completion or reliquary recorded before version 27, each defeat's vows at level I and, from version 52, counted for every Hero. */
const laddered = (ladder: unknown) => {
  const { defeats, ...rest } = ladder as { defeats: { shell: string; vows: string[] }[] };
  return { ...rest, defeats: defeats.map((d) => ({ ...d, vows: leveled(d.vows), ...(d.shell === 'propylaia' ? {} : { hero: 'every' }) })), completions: [], reliquaries: {} };
};

describe('version 19 of the save: the tended hive (#350)', () => {
  it('opens a save made mid-attempt on the same shell at its first tending, every permanent field kept', () => {
    const before = saved(MID);
    const loaded = load(MID);
    for (const field of PERMANENT) expect(loaded[field], field).toEqual(kept(before)[field]);
    expect(loaded.ladder).toEqual(laddered(before.ladder));
    expect(loaded.ladder.shell).toBe('lilith');
    // Version 37 begins it bound to no vow.
    expect(loaded.vows).toEqual({});
    expect(loaded.session.mode).toBe('tending');
    // Nothing raised or built up: the attempt has played no second.
    expect(loaded.buildings).toEqual(initialState().buildings);
    expect(loaded.levels).toEqual({});
    expect(loaded.hive.played).toBe(0);
    expect(loaded.hive.cellsTaken).toBe(0);
    expect(loaded.combs).toEqual({});
  });

  it('begins it again as the swarm would: the shell’s bees and honey, a new attempt’s orders with the push kept, as the aim', () => {
    const loaded = load(MID);
    // Lilith's 36 starting bees and her 540 honey; Fecund, which began it on more, is gone and paid back (version 41).
    expect(loaded.hive.brood).toBe(36);
    // 9 in hand and 5 for Fecund's first level, made up to Propylaia's 15.
    expect(loaded.jelly).toEqual(D(15));
    expect(loaded.honey).toEqual(D(540));
    expect(loaded.orders).toEqual({ ...initialState().orders, aim: 'heart' });
    // Lilith sends surges, and none strikes the first ground: no wax on it, none on their way.
    expect(loaded.wax).toEqual({});
    expect(loaded.husks.flying).toEqual([]);
  });

  it('lays the shell out again from the same seed', () => {
    expect(load(MID).map.seed).toBe((saved(MID).map as { seed: number }).seed);
  });

  it('loads the retired kinds and the Grimoire entries read of them: Fort and Spur dropped, Wax kept', () => {
    expect(load(MID).grimoire.seen).toEqual(['Wax', 'Comb', 'Propylaia']);
  });

  it('owes one plate, which says what began again and that nothing lasting was lost', () => {
    const loaded = load(MID);
    expect(loaded.beganAgain).toBe('owed');
    expect(showsBeganAgain(loaded)).toBe(true);
    expect(beganAgainLines(loaded)).toEqual(['Galleria · the attempt begins again under the hive’s new rules', 'Nothing lasting was lost · planet time, habits, royal jelly, Queen powers, achievements, shells defeated, vows']);
  });

  it('shows the plate once: dismissed, it is seen, and a reload keeps it seen', () => {
    const loaded = load(MID);
    const action = { type: 'seeBeganAgain', at: loaded.clock ?? 0 } as const;
    expect(permits(loaded, action)).toBe(true);
    const seen = apply(loaded, action);
    expect(seen.beganAgain).toBe('seen');
    expect(showsBeganAgain(seen)).toBe(false);
    expect(permits(seen, action)).not.toBe(true);
    const reloaded = createSaveStore(fakeStorage()).importText(createSaveStore(fakeStorage()).exportText(seen));
    expect(reloaded).toEqual({ ok: true, state: seen });
  });

  it('migrates a save in the bivouac, swarming on load to the shell it had chosen (version 27), everything lasting kept', () => {
    const before = saved(BIVOUAC);
    const loaded = load(BIVOUAC);
    for (const field of PERMANENT) expect(loaded[field], field).toEqual(kept(before)[field]);
    expect(loaded.ladder).toEqual(laddered({ ...(before.ladder as object), shell: 'gamaliel' }));
    expect(loaded.nextVows).toEqual(leveled(before.vows as string[]));
    expect(loaded.map.seed).toBe((before.map as { seed: number }).seed);
    expect(loaded.mark).toBe('highest');
    // Version 37 begins every attempt again, and says so.
    expect(loaded.beganAgain).toBe('owed');
    expect(loaded.grimoire.seen).toEqual(['Wax', 'Comb', 'Propylaia']);
  });

  it('a new game and the built game’s import never owe the plate; the import lays its hive out on the new rules', () => {
    expect(initialState().beganAgain).toBe('never');
    const imported = importBuilt(JSON.parse(BUILT_V30));
    expect(imported.beganAgain).toBe('never');
    expect(imported.ladder.shell).toBe('propylaia');
    expect(imported.hive.trained).toEqual(initialState().hive.trained);
  });

  it('writes at the version now, and refuses a plate of the wrong value', () => {
    const text = createSaveStore(fakeStorage()).exportText(load(MID));
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    const wrong = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode({ ...initialState(), beganAgain: 'maybe' as never }) });
    expect(createSaveStore(fakeStorage()).importText(wrong)).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('begins again a save the tended hive’s branch wrote before this version, at 15 to 18', () => {
    const state = JSON.parse(MID);
    for (const version of [15, 16, 17, 18]) {
      const loaded = load(JSON.stringify({ ...state, version }));
      expect(loaded.beganAgain).toBe('owed');
      expect(loaded.buildings).toEqual(initialState().buildings);
    }
  });
});
