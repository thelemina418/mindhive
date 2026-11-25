/** Saves across spec 07 (Citrinitas): the v15 → v16 migration, and a save after ♄ is unsealed. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, owingReport } from './store.test-helper';
import { apply, arcOf, hexOf, initialState, keyOf, neighbours, ring, type GameState } from '../engine/engine';
import { besideSaturn } from '../engine/saturn.test-helper';

/** `state` exported, then put back as version 15 wrote it: with none of the fields version 16 adds (auto-buy, decans, crystals). */
const v15 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const { autoBuy: _autoBuy, decans: _decans, revealedDecans: _revealed, ...older } = blob.state;
  delete older.hive.crystals;
  return JSON.stringify({ ...blob, version: 15, state: older });
};

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

/**
 * A game just past the ♄ sanctum: ♄ unsealed, its ring-4 cell conquered in an
 * Albedo hive, and a Kronos on the ring-3 cell beside it.
 */
function unsealedSaturn(): GameState {
  const { cell, state } = besideSaturn();
  const k = keyOf(cell);
  const won: GameState = {
    ...state,
    unsealed: [...state.unsealed, 'Saturn'],
    hive: { ...state.hive, cells: { ...state.hive.cells, [k]: { kind: 'open' } }, conquered: [...state.hive.conquered, k] },
  };
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  return apply(won, { type: 'place', variety: 'Kronos', cell: three, at: 0 });
}

describe('save version 16', () => {
  it('is the version written', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(16);
    expect(SAVE_VERSION).toBe(16);
  });

  describe('a version-15 save', () => {
    it('loads with no decan levels and no decans revealed', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v15({ ...unsealedSaturn(), zodiac: { Leo: 12 } }) })).load()!;
      expect(loaded.decans).toEqual({});
      expect(loaded.revealedDecans).toEqual([]);
    });

    it('fresh, loads unchanged', () => {
      expect(createSaveStore(fakeStorage({ [KEY]: v15(initialState()) })).load()).toEqual(initialState());
    });

    it('caught mid-flow with an honesty report owed, loads unchanged', () => {
      expect(createSaveStore(fakeStorage({ [KEY]: v15(owingReport) })).load()).toEqual(owingReport);
    });

    it('in Albedo with the ♄ sanctum mapped and reached, loads unchanged and can target it at once', () => {
      const { cell, state } = besideSaturn();
      const loaded = createSaveStore(fakeStorage({ [KEY]: v15(state) })).load()!;
      expect(loaded).toEqual(state);
      expect(apply(loaded, { type: 'target', cell, at: 0 }).hive.target).toEqual(cell);
    });
  });

  it('gives a version-15 save the auto-buy toggle, on', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v15({ ...initialState(), autoBuy: false }) })).load()!.autoBuy).toBe(true);
  });

  describe('a save after ♄ is unsealed', () => {
    it('keeps the auto-buy toggle off', () => {
      const s = { ...unsealedSaturn(), autoBuy: false };
      const storage = fakeStorage();
      createSaveStore(storage).save(s);
      expect(createSaveStore(storage).load()).toEqual(s);
    });


    it('round-trips exactly, Kronos and the open ♄ cell included', () => {
      const s = unsealedSaturn();
      expect(arcOf(s)).toBe('Citrinitas');
      expect(Object.values(s.hive.contents)).toContainEqual({ kind: 'glyph', planet: 'Saturn', variety: 'Kronos' });
      expect(s.hive.cells[s.hive.sanctums.Saturn!]).toEqual({ kind: 'open' });
      const storage = fakeStorage();
      createSaveStore(storage).save(s);
      const loaded = createSaveStore(storage).load()!;
      expect(loaded).toEqual(s);
      expect(hexOf(loaded.hive.sanctums.Saturn!)).toEqual(hexOf(s.hive.sanctums.Saturn!));
    });

    it('round-trips its crystals exactly, through save and through export and import', () => {
      const s = unsealedSaturn();
      const crystalled: GameState = { ...s, hive: { ...s.hive, crystals: [s.hive.sanctums.Saturn!, '1,0'] } };
      const storage = fakeStorage();
      createSaveStore(storage).save(crystalled);
      expect(createSaveStore(storage).load()).toEqual(crystalled);
      const text = createSaveStore(fakeStorage()).exportText(crystalled);
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: crystalled });
    });

    describe('is rejected when its crystals are', () => {
      const bad: Record<string, unknown> = { 'not a list': {}, 'not cell keys': [3], 'cells the hive does not hold': ['40,40'] };
      for (const [name, crystals] of Object.entries(bad)) {
        it(name, () => {
          const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(unsealedSaturn()));
          blob.state.hive.crystals = crystals;
          expect(createSaveStore(fakeStorage({ [KEY]: JSON.stringify(blob) })).load()).toBeNull();
        });
      }
    });

    it('round-trips decan levels and revealed decans exactly', () => {
      const s = { ...unsealedSaturn(), zodiac: { Leo: 10 }, decans: { 'Leo I': 3, 'Leo III': 1 }, revealedDecans: ['Leo I', 'Leo II', 'Leo III'] } as GameState;
      expect(roundTrip(s)).toEqual(s);
    });

    it('is refused with an unknown decan, a decan level not a whole number, or an unknown decan revealed', () => {
      const s = unsealedSaturn();
      expect(roundTrip({ ...s, decans: { 'Leo IV': 1 } } as unknown as GameState)).toBeNull();
      expect(roundTrip({ ...s, decans: { 'Leo I': 1.5 } })).toBeNull();
      expect(roundTrip({ ...s, revealedDecans: ['Leo'] } as unknown as GameState)).toBeNull();
    });

    it('cannot be overwritten by a stale tab', () => {
      const storage = fakeStorage();
      createSaveStore(storage).save(initialState());
      const older = createSaveStore(storage);
      const newer = createSaveStore(storage);
      older.load();
      newer.load();
      newer.save(unsealedSaturn());
      expect(older.save(initialState())).toBe('stale');
      expect(createSaveStore(storage).load()).toEqual(unsealedSaturn());
    });
  });
});
