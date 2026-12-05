/** Saves from before spec 19 (#210): the v31 → v32 migration clears sign and decan levels and refunds their honey. */
import { describe, expect, it } from 'vitest';
import { createSaveStore, SAVE_VERSION } from './store';
import { fakeStorage, KEY, played } from './store.test-helper';
import type { GameState } from '../engine/engine';
import { add } from '../engine/num';
import { withSigns } from '../engine/scenario.test-helper';

const load = (text: string): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** `state` exported, then put back as version 31 wrote it, with `zodiac` and a stray `decans` object as the old game bought them. */
const v31 = (state: GameState, zodiac: unknown, decans?: unknown): string => {
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  return JSON.stringify({ ...blob, version: 31, state: { ...blob.state, zodiac, ...(decans === undefined ? {} : { decans }) } });
};

describe('an old save loaded since spec 19', () => {
  it('is written at version 32 or later', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(32);
  });

  it('loads a version-31 save with no sign or decan levels unchanged', () => {
    expect(load(v31(played, {}))).toEqual(played);
    expect(load(v31(played, {}, {}))).toEqual(played);
  });

  it('clears every sign level and credits back what they cost', () => {
    // ♌ Leo levels 0 and 1 cost 50 + 80; ♋ Cancer level 0 costs 80.
    const loaded = load(v31(played, { Leo: 2, Cancer: 1 }))!;
    expect(loaded.zodiac).toEqual({});
    expect(loaded.honey.toNumber()).toBeCloseTo(add(played.honey, 210).toNumber(), 6);
  });

  it('drops the stray decan levels and credits back what they cost', () => {
    // ♌ Leo I's levels 0 and 1 cost 5,000 + 9,000; ♈ Aries III's level 0 costs 24,000,000.
    const loaded = load(v31(played, {}, { 'Leo I': 2, 'Aries III': 1 }))!;
    expect(loaded).not.toHaveProperty('decans');
    expect(loaded.honey.toNumber()).toBeCloseTo(add(played.honey, 24_014_000).toNumber(), 6);
  });

  it('keeps sign levels bought since (a version-32 save is not refunded)', () => {
    const levelled = withSigns({ Leo: 3 })(played);
    const storage = fakeStorage();
    createSaveStore(storage).save(levelled);
    expect(createSaveStore(storage).load()).toEqual(levelled);
  });
});
