import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { decode, encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { HEART, initialState, permits, apply, showsBeganAgain, beganAgainLines, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { BUILT_V30, fakeStorage, KEY } from './store.test-helper';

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

/** What nothing that begins again may touch (spec 04, The tended hive, Not settled by the prototype). */
const PERMANENT = ['planetTime', 'credited', 'habits', 'habitCount', 'history', 'intentions', 'plan', 'jelly', 'queen', 'deeds', 'carried', 'carriedDeeds', 'openingSeen', 'mute', 'overrun'] as const;

/** `field` as version 36 holds it: the save's own, but the Queen's powers without Temenos, held by neither fixture (#474). */
const kept = (before: Record<string, unknown>, field: (typeof PERMANENT)[number]): unknown => {
  if (field !== 'queen') return before[field];
  const { temenos, ...queen } = before.queen as Record<string, number>;
  expect(temenos).toBe(0);
  return queen;
};

/** A list of vows as version 28 holds it: each at level I (none here is Vigil's old name). */
const leveled = (vows: readonly string[]) => Object.fromEntries(vows.map((v) => [v, 1]));

/** The ladder as version 28 holds it: no completion or reliquary recorded before version 27, each defeat's vows at level I. */
const laddered = (ladder: unknown) => {
  const { defeats, ...rest } = ladder as { defeats: { vows: string[] }[] };
  return { ...rest, defeats: defeats.map((d) => ({ ...d, vows: leveled(d.vows) })), completions: [], reliquaries: {} };
};

describe('version 19 of the save: the tended hive (#350)', () => {
  it('opens a save made mid-attempt on the same shell at its first tending, every permanent field kept', () => {
    const before = saved(MID);
    const loaded = load(MID);
    for (const field of PERMANENT) expect(loaded[field], field).toEqual(kept(before, field));
    expect(loaded.ladder).toEqual(laddered(before.ladder));
    expect(loaded.heldSinceSwarm).toEqual(before.heldSinceBivouac);
    expect(loaded.ladder.shell).toBe('lilith');
    expect(loaded.vows).toEqual({ adamant: 1 });
    expect(loaded.session.mode).toBe('tending');
    // Nothing standing, marked, levelled or bought: the attempt has played no second.
    expect(loaded.buildings).toEqual({});
    expect(loaded.sites).toEqual({});
    expect(loaded.buildingLevels).toEqual({});
    expect(loaded.levels).toEqual({});
    expect(loaded.strength).toEqual({ levels: { foragers: 0, craft: 0, stingers: 0, brood: 0, waxProcessing: 0 }, propolis: 0 });
    expect(loaded.hive.played).toBe(0);
    expect(loaded.hive.cellsTaken).toBe(0);
    expect(loaded.hive.deployed).toEqual({ nursery: 0, lodge: 0, armoury: 0, chandlery: 0 });
    expect(loaded.combs).toEqual({});
  });

  it('begins it again as the swarm would: the Queen’s brood and honey, the attempt’s vows, a new caste mix with the push kept, as the aim', () => {
    const loaded = load(MID);
    // Fecund 1: 12 starting bees ×1.5 is 18, Adamant leaves the brood alone; 160 honey and no starting honey bought.
    expect(loaded.hive.brood).toBe(18);
    expect(loaded.honey).toEqual(D(160));
    expect(loaded.orders).toEqual({ ...initialState().orders, aim: 'heart' });
    // Lilith sends husks: the Heart's ring walled full, her first husk due.
    expect(loaded.walls['1,0']).toEqual({ wax: 300, scaffolds: 3 });
    expect(loaded.walls[HEART]).toBeUndefined();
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
    expect(beganAgainLines(loaded)).toEqual(['Lilith · the attempt begins again under the hive’s new rules', 'Nothing lasting was lost · planet time, habits, royal jelly, Queen powers, achievements, shells defeated, vows']);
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

  it('migrates a save in the bivouac with no plate, swarming on load to the shell it had chosen (version 27), everything else kept', () => {
    const before = saved(BIVOUAC);
    const loaded = load(BIVOUAC);
    for (const field of PERMANENT) expect(loaded[field], field).toEqual(kept(before, field));
    expect(loaded.ladder).toEqual(laddered({ ...(before.ladder as object), shell: 'gamaliel' }));
    expect(loaded.vows).toEqual(leveled(before.vows as string[]));
    expect(loaded.map.seed).toBe((before.map as { seed: number }).seed);
    expect(loaded.scout).toBe('highest');
    expect(loaded.beganAgain).toBe('never');
    expect(showsBeganAgain(loaded)).toBe(false);
    expect(loaded.grimoire.seen).toEqual(['Wax', 'Comb', 'Propylaia']);
  });

  it('a new game and the built game’s import never owe the plate; the import lays its hive out on the new rules', () => {
    expect(initialState().beganAgain).toBe('never');
    const imported = importBuilt(JSON.parse(BUILT_V30));
    expect(imported.beganAgain).toBe('never');
    expect(imported.ladder.shell).toBe('propylaia');
    expect(imported.hive.builders).toBe(initialState().hive.builders);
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
      expect(loaded.buildings).toEqual({});
    }
  });
});
