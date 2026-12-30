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
  it('loads a version 32 save with the Elite entry read, everything earned kept (version 65 forgets the entries read)', () => {
    const read = { ...habited(), grimoire: { ...habited().grimoire, seen: ['Heart', 'Demon'] } } as unknown as GameState;
    expect(load(v32(read))).toEqual(begunAgain(habited()));
  });

  it('round-trips the demons’ page read, a demon\'s husk in flight and its spell', () => {
    const h = habited();
    const [from, target] = Object.keys(h.map.cells);
    const state: GameState = { ...h, grimoire: { ...h.grimoire, seen: ['Ground and demons'] }, husks: { next: 30, flying: [{ target: target!, left: 4, from: from! }], demons: { [from!]: 120 } } };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(33);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });
});
