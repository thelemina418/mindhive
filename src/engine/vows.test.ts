import { describe, expect, it } from 'vitest';
import { advance, advanceTo, demonAt, demonReadings, demonsOf, depthOf, fullShellHold, grimoireEntries, heartOf, ladderReadout, neighbours, permits, shellAt, shellById, shellOf, shellRecoveryOn, showsVows, TUNING, unrest, unrestReadout, vowedShell, vowReadout, type Defeat, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { fallAndSwarm } from './climb.test-helper';
import { lastCell, lastHeart } from './ground.test-helper';
import { D } from './num';
import { underVow } from './shells';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen and swarmed from, nothing beaten before it: the first tending on Gamaliel, whose next, Samael, is marked. */
const firstFall = (): GameState => fallAndSwarm(lastCell());

/** `firstFall()` with Lilith marked again: the vow may be taken. */
const again = (): GameState => acted(firstFall(), { type: 'mark', shell: 'lilith', at: AT });

/** `s` swarmed by hand, to the shell marked. */
const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: s.clock! });
const taken = (s: GameState): GameState => acted(s, { type: 'takeVow', at: s.clock! });

/** `s` as though `shell` had also fallen under the vow at `vow`. */
const kept = (s: GameState, vow: number, shell: ShellId = 'lilith'): GameState => ({ ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell, vow, credited: 0 }] } });

/** A fresh `shell` under the vow at `vow`, 0 for none. */
const under = (vow: number, shell: ShellId = 'lilith'): GameState => {
  const s = acted(kept(firstFall(), Math.max(0, vow - 1), shell), { type: 'mark', shell, at: AT });
  return swarmed(vow > 0 ? taken(s) : s);
};

/** `s` played for `seconds` of a focus session. */
const played = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: s.clock! }), seconds, 'focus');

/** The jelly Lilith pays falling under the vow at `vow`, with `defeats` before. */
const pays = (vow: number, defeats: readonly Defeat[]): number => {
  const s = lastHeart();
  return played(advanceTo({ ...s, ladder: { ...s.ladder, defeats }, vow }, 0), 1).jelly.toNumber();
};
const beaten = (vow = 0): Defeat => ({ shell: 'lilith', vow, credited: 0 });

describe('the vow offered (spec 09, Made exact: one vow; #623)', () => {
  it('is shown once a shell has fallen, and taken only on a shell already banished', () => {
    expect(showsVows(lastCell())).toBe(false);
    const once = firstFall();
    expect(showsVows(once)).toBe(true);
    // Samael, never beaten, is marked: the levels are read there all the same.
    expect(vowedShell(once)).toBeNull();
    expect(vowReadout(once)).toMatchObject({ shell: 'samael', beaten: false, next: 0, taken: false });
    expect(permits(once, { type: 'takeVow' })).toEqual({ refused: true });
    expect(vowedShell(again())).toBe('lilith');
    expect(permits(again(), { type: 'takeVow' })).toBe(true);
  });

  it('is taken and set aside at any time, a session’s too, and binds nothing until the swarm', () => {
    const s = taken(again());
    expect([s.vow, s.nextVow]).toEqual([0, true]);
    expect(permits(s, { type: 'takeVow' })).toEqual({ refused: true });
    const aside = acted(s, { type: 'setAsideVow', at: AT });
    expect(aside.nextVow).toBe(false);
    expect(permits(aside, { type: 'setAsideVow' })).toEqual({ refused: true });
    const during = taken(acted(again(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: AT }));
    expect([during.vow, during.nextVow, during.session.mode]).toEqual([0, true, 'focus']);
    expect(permits(during, { type: 'swarm' })).toEqual({ waits: 'focus' });
  });

  it('stands until it is set aside, binding each hive at the shell’s next level', () => {
    const first = swarmed(taken(again()));
    expect([first.vow, first.nextVow]).toEqual([1, true]);
    // Left before it falls: the same level again. Kept: the one after.
    expect(swarmed(first).vow).toBe(1);
    expect(swarmed(kept(first, 1)).vow).toBe(2);
    expect(swarmed(acted(first, { type: 'setAsideVow', at: AT })).vow).toBe(0);
  });

  it('binds nothing on a shell never beaten, and waits for one that is', () => {
    const strayed = swarmed(acted(taken(again()), { type: 'mark', shell: 'gamaliel', at: AT }));
    expect([strayed.ladder.shell, strayed.vow, strayed.nextVow]).toEqual(['gamaliel', 0, true]);
  });

  it('is kept a shell at a time, a level at a time, from I to VI', () => {
    const next = (s: GameState) => vowReadout(s).next;
    expect(next(again())).toBe(1);
    expect(next(kept(again(), 1))).toBe(2);
    expect(next(kept(again(), 5))).toBe(6);
    // Another shell's levels are its own.
    expect(next(kept(again(), 3, 'propylaia'))).toBe(1);
    const all = kept(again(), 6);
    expect(vowReadout(all)).toMatchObject({ beaten: true, next: 0 });
    expect(permits(all, { type: 'takeVow' })).toEqual({ refused: true });
    expect(swarmed({ ...all, nextVow: true }).vow).toBe(0);
  });

  it('reads every level on the shell: its rule, the shell it holds as once met, what it pays, and whether it is kept', () => {
    const r = vowReadout(kept(again(), 1));
    expect(r.steps.map((s) => [s.level, s.rule, s.as, s.pays, s.is])).toEqual([
      [1, 'demons', 'gamaliel', 30, 'kept'],
      [2, 'unrest', 'samael', 60, 'next'],
      [3, 'recovery', null, 120, 'later'],
      [4, 'awake', null, 240, 'later'],
      [5, 'bare', null, 480, 'later'],
      [6, 'returns', null, 960, 'later'],
    ]);
    expect([r.quiet, vowReadout(acted(kept(firstFall(), 0, 'propylaia'), { type: 'mark', shell: 'propylaia', at: AT })).quiet]).toEqual([false, true]);
  });

  it('brings the Grimoire’s Vow with the first shell fallen', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Vow');
    expect([has(lastCell()), has(firstFall())]).toEqual([false, true]);
  });
});

describe('the bounty under a vow (spec 09, What lasts; #623)', () => {
  it('pays half the first bounty of the shell held as, once, over what a retake pays, and nothing for the levels below', () => {
    // A second fall pays 30 / 4, rounded to 8, and the third 30 / 16.
    expect(pays(0, [beaten()])).toBe(8);
    expect(pays(1, [beaten()])).toBe(8 + 30);
    expect(pays(2, [beaten(1)])).toBe(8 + 60);
    expect(pays(1, [beaten(), beaten(1)])).toBe(2);
  });

  it('is the bounty Plan shows for the shell while it is taken, and the defeat records its level', () => {
    const lilith = (s: GameState) => ladderReadout(s).find((r) => r.shell === 'lilith')!.bounty;
    expect([lilith(again()), lilith(taken(again()))]).toEqual([8, 38]);
    const s = lastHeart();
    const fell = played(advanceTo({ ...s, ladder: { ...s.ladder, defeats: [beaten()] }, vow: 1 }, 0), 1);
    expect(fell.ladder.defeats.at(-1)).toMatchObject({ shell: 'lilith', vow: 1 });
  });
});

describe('what a vow makes of the shell', () => {
  const lilith = shellById('lilith');

  it('has it hold as the shell that many places up, from its first ground to its heart, on its own cells', () => {
    for (const vow of [1, 3, 6]) {
      const [s, as] = [underVow(lilith, vow), shellAt(vow)];
      expect(s.holds.base).toBe(as.holds.base);
      expect(fullShellHold(s, heartOf(s)).toNumber() / fullShellHold(as, heartOf(as)).toNumber()).toBeCloseTo(1, 6);
      expect(depthOf(s, heartOf(s))).toBe(depthOf(lilith, heartOf(lilith)));
      expect(s.surges!.takes).toBe(as.surges!.takes);
      expect([s.id, s.name, s.place]).toEqual([lilith.id, lilith.name, lilith.place]);
    }
    expect(underVow(lilith, 0)).toBe(lilith);
    expect(underVow(lilith, 2)).toBe(underVow(lilith, 2));
    expect(Object.keys(under(2).map.cells)).toEqual(Object.keys(under(0).map.cells));
  });

  it('I: two more demons stand; IV: two more again, and none is asleep', () => {
    const [plain, one, three, four] = [0, 1, 3, 4].map((vow) => Object.keys(demonsOf(underVow(lilith, vow))).length) as [number, number, number, number];
    expect([one - plain, three - plain, four - plain]).toEqual([2, 2, 4]);
    // Aarab Zaraq's Valefor sleeps until the hive's front is near.
    const asleep = (s: GameState) => demonReadings(s).filter((d) => !d.awake).length;
    expect(asleep(under(3, 'aarab-zaraq'))).toBeGreaterThan(0);
    expect(asleep(under(4, 'aarab-zaraq'))).toBe(0);
  });

  it('II: its unrest starts four steps higher, and the Gate, which sends no surges, sends them', () => {
    expect([unrest(under(1)), unrest(under(2)), unrest(under(6))]).toEqual([0, 4, 4]);
    expect([unrestReadout(under(1, 'propylaia')), unrestReadout(under(2, 'propylaia'))?.unrest]).toEqual([null, 4]);
    expect(under(2, 'propylaia').buildings.chandlery.level).toBe(1);
    expect(under(1, 'propylaia').buildings.chandlery.level).toBe(0);
  });

  it('III: its ground recovers half as fast again', () => {
    const share = (vow: number) => {
      const s = under(vow);
      const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell' && !demonAt(shellOf(s), s.map.cells, k) && neighbours(shellOf(s), k).every((n) => demonAt(shellOf(s), s.map.cells, n) !== 'buer'))!;
      return shellRecoveryOn(s, key) / fullShellHold(shellOf(s), key).toNumber();
    };
    expect(share(3) / share(2)).toBeCloseTo(TUNING.vows.recovery, 6);
  });

  /** `s` with one cell of its front worn open, played a second: the cell taken, and the state after. */
  const takesOne = (s: GameState): { readonly key: string; readonly after: GameState } => {
    const shell = shellOf(s);
    const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell' && neighbours(shell, k).some((n) => s.map.cells[n]?.side === 'hive'))!;
    const after = played({ ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(0) } } } }, 1);
    expect(after.map.cells[key]!.side).toBe('hive');
    return { key, after };
  };

  it('V: a cell taken starts with no wax, where it had a wall', () => {
    const walls = (vow: number) => {
      const { key, after } = takesOne(under(vow));
      return after.wax[key] ?? 0;
    };
    expect(walls(4)).toBeGreaterThan(0);
    expect(walls(5)).toBe(0);
  });

  it('takes nothing the hive has: its bees, honey and Queen powers are a plain hive’s', () => {
    const [plain, last] = [under(0), under(6)];
    expect([last.hive.brood, last.honey, last.queen]).toEqual([plain.hive.brood, plain.honey, plain.queen]);
  });
});
