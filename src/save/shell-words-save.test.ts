import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import type { GameState } from '../engine/engine';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const load = (state: unknown): GameState | null =>
  createSaveStore(fakeStorage({ [KEY]: JSON.stringify({ format: 'hive', version: 47, revision: 1, savedAt: 0, state: encode(state as GameState) }) })).load();

/** `kept`, a hive or a report's start of one, as version 47 counted: its surges as raids. */
function asRaids<T extends { tally: { surges: number } }>(kept: T): unknown {
  const { surges, ...tally } = kept.tally;
  return { ...kept, tally: { ...tally, raids: surges } };
}

describe('version 48 of the save: a shell’s raids are its surges (spec 10, The shells’ words; #532)', () => {
  const now = saved(50);
  const s: GameState = { ...now, hive: { ...now.hive, tally: { ...now.hive.tally, surges: 7 } }, grimoire: { ...now.grimoire, seen: ['Wax', 'Surge', 'Husk'] } };

  it('keeps the count and the page read, and leaves all the rest as it was', () => {
    const from = s.session.from;
    const v47 = { ...s, hive: asRaids(s.hive), session: { ...s.session, ...(from ? { from: asRaids(from) } : {}) }, grimoire: { ...s.grimoire, seen: ['Wax', 'Raid', 'Husk'] } };
    expect(load(v47)).toEqual(s);
  });
});
