/** What would move a stalled front (spec 02, The front's word; #525). */
import { describe, expect, it } from 'vitest';
import { advance, front, initialState, NO_QUEEN, strikePlanOf, TUNING, unstall, workingNow, type ByCaste, type GameState } from './engine';
import { alsoHeld, broodOf, crafted, raised, trained } from './ground.test-helper';

/** Whether any cell of the front is worn faster than it recovers. */
const falls = (s: GameState): boolean => strikePlanOf(s).front.some((c) => c.strike + c.magic > c.recovery);
const more = (s: GameState, caste: keyof ByCaste, n: number): GameState => ({ ...s, hive: { ...s.hive, trained: { ...s.hive.trained, [caste]: s.hive.trained[caste] + n } } });

/** Gamaliel with its rim held and both arms' buildings at `levels`; `POWERS` give each arm what a hive that beats the shell's cells one by one has. */
const POWERS = { ...NO_QUEEN, Mars: 2, Moon: 2 };
const gamaliel = (levels: { armoury: number; shrine: number }, arms: Partial<ByCaste> = {}, ...ground: string[]): GameState => ({ ...trained(raised(alsoHeld(crafted({}, 400, 'gamaliel'), ...ground), levels), arms), queen: POWERS });
const RIM = ['2,-1', '2,-2', '1,1', '0,2', '3,-2', '3,-3', '1,2', '0,3'];

/** A new game on Propylaia with 60 bees and an armoury at `level`. */
const propylaia = (level: number, soldiers = 0): GameState => {
  const s = initialState(5);
  const many = { ...s, hive: { ...s.hive, ...broodOf(60) } };
  return level === 0 ? many : trained(raised(many, { armoury: level }), { soldiers });
};

describe('what would move the front', () => {
  it('is the fewest more bees with which a cell of it falls: so many do, and one fewer don’t', () => {
    for (const s of [propylaia(1), propylaia(1, 1), gamaliel({ armoury: 6, shrine: 6 }, {}, ...RIM), gamaliel({ armoury: 1, shrine: 8 }, { soldiers: 1 }, ...RIM)]) {
      expect(falls(s)).toBe(false);
      const by = unstall(s)!;
      if (!('caste' in by)) throw new Error('named a building');
      expect(falls(more(s, by.caste, by.more))).toBe(true);
      expect(falls(more(s, by.caste, by.more - 1))).toBe(false);
    }
  });

  it('is true to the play: with as many trained a cell is taken, and with one fewer none is', () => {
    const s = propylaia(1);
    const kept = (x: GameState): GameState => ({ ...x, orders: { ...x.orders, wants: { ...x.orders.wants, soldiers: x.hive.trained.soldiers } } });
    const by = unstall(s) as { caste: 'soldiers'; more: number };
    expect(by.caste).toBe('soldiers');
    expect(advance(kept(more(s, 'soldiers', by.more)), 3600, 'focus').hive.cellsTaken).toBeGreaterThan(0);
    expect(advance(kept(more(s, 'soldiers', by.more - 1)), 3600, 'focus').hive.cellsTaken).toBe(0);
  });

  it('asks for melissae where the shell’s ground turns strike away, and magic doesn’t', () => {
    // The author's stall before Gamaliel's heart (#514): soldiers enough, and a few melissae short.
    const s = gamaliel({ armoury: 4, shrine: 8 }, { soldiers: workingNow(gamaliel({ armoury: 4, shrine: 8 })).armoury.room }, ...RIM);
    const by = unstall({ ...s, queen: { ...POWERS, Mars: 0 } });
    expect(by).toMatchObject({ caste: 'melissae' });
  });

  it('is nothing while a cell of the front is falling', () => {
    const s = propylaia(1, 5);
    expect(falls(s)).toBe(true);
    expect(unstall(s)).toBeNull();
  });

  it('names the building to raise, and by how few levels, where it has no room for bees enough', () => {
    const s = propylaia(0);
    expect(workingNow(s).armoury.room).toBe(0);
    expect(unstall(s)).toEqual({ raise: 'armoury', levels: 1 });
    // The shell's cells harder to beat: more levels, and one fewer would not do.
    const hard: GameState = { ...propylaia(1, workingNow(propylaia(1)).armoury.room), vows: { adamant: 8 } };
    const by = unstall(hard) as { raise: 'armoury'; levels: number };
    expect(by.raise).toBe('armoury');
    const full = (levels: number): GameState => {
      const up = { ...hard, buildings: { ...hard.buildings, armoury: { level: 1 + levels } } };
      return trained(up, { soldiers: workingNow(up).armoury.room });
    };
    expect([falls(full(by.levels)), falls(full(by.levels - 1))]).toEqual([true, false]);
  });

  it('never names the Shrine before Gamaliel', () => {
    for (const level of [0, 1]) expect(unstall(propylaia(level))).not.toMatchObject({ raise: 'shrine' });
  });

  it('is nothing where no number near would do it', () => {
    const s = { ...propylaia(0), vows: { adamant: 60 } };
    expect(front(s).length).toBeGreaterThan(0);
    expect(unstall(s)).toBeNull();
    expect(TUNING.stall.levels).toBeGreaterThan(0);
  });
});
