import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { type GameState } from '../engine/engine';
import { habited } from '../engine/cadence.test-helper';
import { begunAgain, fakeStorage, KEY } from './store.test-helper';

/** `state` as version 32 saved it: the Grimoire's Demon entry read under its old name, and her husks keeping no demon's spell. */
function v32(state: GameState): string {
  const encoded = encode(state) as Record<string, unknown> & { grimoire: { seen: string[] }; husks: Record<string, unknown> };
  const seen = encoded.grimoire.seen.map((c) => (c === 'Demon' ? 'Elite' : c));
  const { demons: _, ...husks } = encoded.husks;
  return JSON.stringify({ format: 'hive', version: 32, revision: 1, savedAt: 0, state: { ...encoded, husks, grimoire: { ...encoded.grimoire, seen } } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 33 of the save: the demons named, and their husks (spec 02, Demons; #454)', () => {
  it('loads a version 32 save that read the Elite entry as having read the Demon entry, everything earned kept', () => {
    const state: GameState = { ...habited(), grimoire: { ...habited().grimoire, seen: ['Heart', 'Demon'] } };
    expect(load(v32(state))).toEqual(begunAgain(state));
  });

  it('round-trips the Demon entry read, a demon\'s husk in flight and its spell', () => {
    const h = habited();
    const [from, target] = Object.keys(h.map.cells);
    const state: GameState = { ...h, grimoire: { ...h.grimoire, seen: ['Demon'] }, husks: { next: 30, flying: [{ target: target!, left: 4, from: from! }], demons: { [from!]: 120 } } };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(33);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });
});
