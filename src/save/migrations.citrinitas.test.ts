/** Saves across spec 07 (Citrinitas): the v15 → v16 migration, and a save after ♄ is unsealed. */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY, owingReport } from './store.test-helper';
import { apply, arcOf, hexOf, initialState, keyOf, neighbours, ring, type GameState } from '../engine/engine';
import { besideSaturn } from '../engine/saturn.test-helper';
import { besideSupernals } from '../engine/abyss.test-helper';

/**
 * `state` as a version-15 game held it: no v15 hive drew the Supernals
 * sanctum, so its cell is unmapped and `sanctums` has no Supernals.
 */
const asV15Hive = (state: GameState): GameState => {
  const site = state.hive.sanctums.Supernals;
  if (!site) return state;
  const { Supernals: _site, ...sanctums } = state.hive.sanctums;
  return { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, [site]: { kind: 'unmapped' } }, sanctums } };
};

/** `state` exported, then put back as version 15 wrote it: with none of the fields versions 16 and 17 add (auto-buy, decans, crystals, the Abyss crossed, the Supernals, the shells). */
const v15 = (state: GameState): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(asV15Hive(state)));
  const { autoBuy: _autoBuy, decans: _decans, revealedDecans: _revealed, abyssCrossed: _crossed, ...older } = blob.state;
  delete older.hive.crystals;
  delete older.hive.shells;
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
  describe('a version-15 save', () => {
    it('loads with no decan levels and no decans revealed', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v15({ ...unsealedSaturn(), zodiac: { Leo: 12 } }) })).load()!;
      expect(loaded.decans).toEqual({});
      expect(loaded.revealedDecans).toEqual([]);
    });

    it('fresh, loads unchanged', () => {
      expect(createSaveStore(fakeStorage({ [KEY]: v15(initialState()) })).load()).toEqual(initialState());
    });

    it('caught mid-focus with an honesty report owed, loads unchanged', () => {
      expect(createSaveStore(fakeStorage({ [KEY]: v15(owingReport) })).load()).toEqual(owingReport);
    });

    it('in Albedo with the ♄ sanctum mapped and reached, loads unchanged and can target it at once', () => {
      const { cell, state } = besideSaturn();
      const loaded = createSaveStore(fakeStorage({ [KEY]: v15(state) })).load()!;
      // ☿ is unsealed, so v26 gives the hive its permanent Conduit (#111); nothing else changes.
      const expected = asV15Hive(state);
      expect(loaded).toEqual({ ...expected, hive: { ...expected.hive, allowance: { ...expected.hive.allowance, sigils: { Conduit: 1 } } } });
      expect(apply(loaded, { type: 'target', cell, at: 0 }).hive.target).toEqual(cell);
    });
  });

  it('gives a version-15 save the Abyss not crossed', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v15(unsealedSaturn()) })).load()!.abyssCrossed).toBe(false);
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

    it('round-trips the Supernals sanctum and the Abyss crossed exactly', () => {
      const { state } = besideSupernals();
      expect(state.hive.sanctums.Supernals).toBeDefined();
      expect(roundTrip(state)).toEqual(state);
      expect(roundTrip({ ...state, abyssCrossed: true })).toEqual({ ...state, abyssCrossed: true });
    });

    it('is refused when the Abyss crossed is not a boolean, or a sanctum holder is unknown', () => {
      const s = unsealedSaturn();
      expect(roundTrip({ ...s, abyssCrossed: 'yes' } as unknown as GameState)).toBeNull();
      expect(roundTrip({ ...s, hive: { ...s.hive, sanctums: { ...s.hive.sanctums, Kether: '1,0' } } } as unknown as GameState)).toBeNull();
    });

    it('cannot be overwritten by a stale tab once the Abyss is crossed', () => {
      const storage = fakeStorage();
      createSaveStore(storage).save(initialState());
      const older = createSaveStore(storage);
      const newer = createSaveStore(storage);
      older.load();
      newer.load();
      const crossed = { ...besideSupernals().state, abyssCrossed: true };
      newer.save(crossed);
      expect(older.save(initialState())).toBe('stale');
      expect(createSaveStore(storage).load()).toEqual(crossed);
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
