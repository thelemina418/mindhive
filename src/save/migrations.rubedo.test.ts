/** Saves across spec 08 (Rubedo): a version-18 save with the Abyss crossed loads straight into Rubedo (#50), and v18 → v19 (the Stone, #52). */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, owingReport, played } from './store.test-helper';
import { arcOf, goal, initialState, type GameState } from '../engine/engine';
import { D, eq } from '../engine/num';
import { besideSupernals } from '../engine/abyss.test-helper';

/**
 * A game just past the crossing, as version 18 wrote it. A field a later
 * version adds is filled in by its migration, so the blob is marked 18.
 */
function crossedV18(): string {
  const state = { ...besideSupernals().state, abyssCrossed: true };
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  return JSON.stringify({ ...blob, version: 18 });
}

describe('a version-18 save with the Abyss crossed', () => {
  it('loads straight into Rubedo, its Goal read from the Rubedo list', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: crossedV18() })).load()!;
    expect(arcOf(loaded)).toBe('Rubedo');
    expect(loaded.hive.maxRadius).toBe(4);
    expect(goal(loaded)).toBe('Place Sol where its qi reaches the Heart');
  });

  it('imports into Rubedo', () => {
    const imported = createSaveStore(fakeStorage()).importText(crossedV18());
    expect(imported.ok && arcOf(imported.state)).toBe('Rubedo');
  });
});

/** `state` exported, then put back as version 18 wrote it: with none of the fields version 19 adds (the Stone, #52). */
function v18(state: GameState): string {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  const { stone: _stone, stonesMade: _made, finaleSeen: _seen, ...older } = blob.state;
  delete older.session.stone;
  delete older.session.provisional.stone;
  if (older.honesty) delete older.honesty.stone;
  if (older.breather) delete older.breather.stone;
  if (older.report) delete older.report.stone;
  return JSON.stringify({ ...blob, version: 18, state: older });
}

/** `state` saved and loaded back through a fresh store, or null when the load refuses it. */
const roundTrip = (state: GameState): GameState | null => {
  const storage = fakeStorage();
  createSaveStore(storage).save(state);
  return createSaveStore(storage).load();
};

describe('save version 19', () => {
  it('is what a save writes', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    expect(JSON.parse(storage.data.get(KEY)!).version).toBe(19);
    expect(SAVE_VERSION).toBe(19);
  });

  describe('a version-18 save', () => {
    it('loads with an empty Stone and no Stones made, mid-focus with a report owed included', () => {
      const loaded = createSaveStore(fakeStorage({ [KEY]: v18(owingReport) })).load()!;
      expect(loaded).toEqual(owingReport);
      expect(eq(loaded.stone, 0)).toBe(true);
      expect(loaded.stonesMade).toBe(0);
    });

    it('loads a running breather and a shown report with no Stone filled', () => {
      const breathing: GameState = {
        ...played,
        session: { ...initialState().session, mode: 'breather', since: 5_000 },
        breather: { length: 720, elapsed: 300, tide: D(1800), released: D(750), made: D('3e300'), stone: 0 },
        report: { kind: 'breather', at: 4_000, seconds: 600, honey: D(5100), released: D(1800), stone: 0 },
      };
      expect(createSaveStore(fakeStorage({ [KEY]: v18(breathing) })).load()).toEqual(breathing);
    });
  });

  it('round-trips the Stone exactly, past e308, and Stones made', () => {
    const s: GameState = { ...besideSupernals().state, abyssCrossed: true, stone: D('1.2345678901234567e400'), stonesMade: 3 };
    expect(roundTrip(s)).toEqual(s);
  });

  it('round-trips the finale seen (#53), through save and through export and import', () => {
    const s: GameState = { ...besideSupernals().state, abyssCrossed: true, stonesMade: 1, finaleSeen: true };
    expect(roundTrip(s)).toEqual(s);
    const store = createSaveStore(fakeStorage());
    const imported = store.importText(store.exportText(s));
    expect(imported.ok && imported.state).toEqual(s);
  });

  it('loads a version-18 save with the finale not seen', () => {
    expect(createSaveStore(fakeStorage({ [KEY]: v18(played) })).load()!.finaleSeen).toBe(false);
  });

  it('is refused when the finale seen is not true or false', () => {
    expect(roundTrip({ ...initialState(), finaleSeen: 'yes' } as unknown as GameState)).toBeNull();
  });

  it('is refused when Stones made is not a whole non-negative number, or the Stone not a Num', () => {
    const s = initialState();
    expect(roundTrip({ ...s, stonesMade: 1.5 })).toBeNull();
    expect(roundTrip({ ...s, stonesMade: -1 })).toBeNull();
    expect(roundTrip({ ...s, stone: 5 } as unknown as GameState)).toBeNull();
  });

  it('cannot be overwritten by a stale tab once a Stone is made', () => {
    const storage = fakeStorage();
    createSaveStore(storage).save(initialState());
    const older = createSaveStore(storage);
    const newer = createSaveStore(storage);
    older.load();
    newer.load();
    const made: GameState = { ...besideSupernals().state, abyssCrossed: true, stonesMade: 1 };
    newer.save(made);
    expect(older.save(initialState())).toBe('stale');
    expect(createSaveStore(storage).load()).toEqual(made);
  });
});
