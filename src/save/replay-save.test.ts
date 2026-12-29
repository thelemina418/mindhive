import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage } from './store.test-helper';
import { advanceTo, fallReplay, sessionReplay, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, withSecond } from '../engine/ground.test-helper';

const MIN = 60_000;

/** The report owed by a session in which the shell fell and the other hive took over. */
const twoHives = (): GameState => {
  const begun = acted(advanceTo(withSecond(lastCell(), 'gamaliel'), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 10 * MIN), { type: 'endFocus', at: 10 * MIN });
};
const imported = (s: GameState) => {
  const store = createSaveStore(fakeStorage());
  return store.importText(store.exportText(s));
};
const withHalf = (s: GameState, half: object): GameState => ({ ...s, report: { ...s.report!, half: { ...s.report!.half!, ...half } } });

describe('what a session of two hives is played back from, in the save (#594)', () => {
  it('is kept across a save and a load', () => {
    const s = twoHives();
    expect(s.report!.half!.held!.length).toBeGreaterThan(0);
    const back = imported(s);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(sessionReplay(back.state)).toEqual(sessionReplay(s));
    expect(fallReplay(back.state)).toEqual(fallReplay(s));
  });

  it('may be missing, from a save made before it was kept', () => {
    const s = twoHives();
    const { held: _, before: __, ...half } = s.report!.half!;
    expect(imported({ ...s, report: { ...s.report!, half } }).ok).toBe(true);
  });

  it('is refused where it is not what the hive keeps', () => {
    const s = twoHives();
    expect(imported(withHalf(s, { held: [7] })).ok).toBe(false);
    expect(imported(withHalf(s, { before: [{ step: s.report!.half!.to.played + 1, won: true }] })).ok).toBe(false);
  });
});
