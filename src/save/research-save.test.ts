import { describe, expect, it } from 'vitest';
import { initialState, NO_RESEARCH, reportStart, type GameState } from '../engine/engine';
import { withSecond } from '../engine/ground.test-helper';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';

const load = (state: unknown, version: number): GameState | null => {
  const store = createSaveStore(fakeStorage());
  return store.importText(JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) })).ok ? store.load() : null;
};

/** Two hives, the one on Samael with a breather's report, and research in both. */
const two = (): GameState => {
  const s = withSecond({ ...initialState(3, 'samael'), abilities: ['rams'], research: { queue: ['choir', 'armoury'], spent: { choir: 12.5 }, endless: { armoury: 2 }, last: ['rams'] } }, 'gamaliel');
  return { ...s, report: { kind: 'breather', at: 0, seconds: 60, from: reportStart(s) }, second: { ...s.second!, hive: { ...s.second!.hive!, research: { ...NO_RESEARCH, last: ['foundations'] } } } };
};
/** `s` as version 67 had it: no research, nothing of it counted, and the Grimoire's page under its old name. */
const older = (s: GameState): unknown => {
  const bare = ({ research: _, hive, ...rest }: any) => ({ ...rest, hive: uncounted(hive) });
  const uncounted = ({ tally: { researched: _, ...tally }, ...kept }: any) => ({ ...kept, tally });
  const report = s.report as any;
  return { ...bare(s), report: { ...report, from: uncounted(report.from) }, second: { ...s.second, hive: bare(s.second!.hive) }, grimoire: { ...s.grimoire, seen: ['The map', 'Pollen and abilities'] } };
};

describe('version 68 of the save: research (#716)', () => {
  it('gives each hive of an older save none, its abilities, its pollen and all else kept', () => {
    const s = two();
    expect(load(older(s), 67)).toEqual({ ...s, research: NO_RESEARCH, second: { ...s.second, hive: { ...s.second!.hive, research: NO_RESEARCH } }, grimoire: { ...s.grimoire, seen: ['The map', 'Pollen and research'] } });
  });

  it('round-trips that of both hives exactly', () => {
    expect(load(two(), SAVE_VERSION)).toEqual(two());
  });

  it.each([
    ['queue', ['warCry']],
    ['queue', ['rams', 'rams']],
    ['spent', { rams: -1 }],
    ['spent', { warCry: 1 }],
    ['endless', { rams: 1 }],
    ['endless', { heart: 1.5 }],
    ['last', 'rams'],
  ])('refuses one whose %s is %o', (field, value) => {
    const s = two();
    expect(load({ ...s, research: { ...s.research, [field]: value } }, SAVE_VERSION)).toBeNull();
  });
});
