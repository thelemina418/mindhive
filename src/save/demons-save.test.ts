import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** `state` as version 32 saved it: the Grimoire's Demon entry read under its old name. */
function v32(state: GameState): string {
  const encoded = encode(state) as Record<string, unknown> & { grimoire: { seen: string[] } };
  const seen = encoded.grimoire.seen.map((c) => (c === 'Demon' ? 'Elite' : c));
  return JSON.stringify({ format: 'hive', version: 32, revision: 1, savedAt: 0, state: { ...encoded, grimoire: { ...encoded.grimoire, seen } } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 33 of the save: elites renamed demons (spec 02, Demons; #454)', () => {
  it('loads a version 32 save that read the Elite entry as having read the Demon entry, everything earned kept', () => {
    const state: GameState = { ...habited(), grimoire: { ...habited().grimoire, seen: ['Heart', 'Demon'] } };
    expect(load(v32(state))).toEqual(state);
  });

  it('round-trips the Demon entry read', () => {
    const state: GameState = { ...habited(), grimoire: { ...habited().grimoire, seen: ['Demon'] } };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBe(33);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });
});
