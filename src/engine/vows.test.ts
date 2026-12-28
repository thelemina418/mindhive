import { describe, expect, it } from 'vitest';
import { advance, advanceTo, hatchingNow, workingNow, unrest, unrestReadout, bees, grimoireEntries, ladderReadout, permits, showsVows, vowedShell, vowReadout, type Defeat, type GameState, type ShellId, type VowId, type Vows } from './engine';
import { D } from './num';
import { powersHeld } from './queen-readout';
import { boundQueen } from './vows';
import { acted } from './cadence.test-helper';
import { fallAndSwarm } from './climb.test-helper';
import { lastCell, lastHeart } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;


/** Lilith fallen and swarmed from, nothing beaten before it: the first tending on Gamaliel, which is marked. */
const firstFall = (): GameState => fallAndSwarm(lastCell());

/** `firstFall()` with Lilith marked again: vows may be taken. */
const again = (): GameState => acted(firstFall(), { type: 'mark', shell: 'lilith', at: AT });

/** `s` swarmed by hand, to the shell marked. */
const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: s.clock! });

/** Each vow in `vows` taken at its level. */
const take = (s: GameState, vows: Vows): GameState => acted(s, ...Object.entries(vows).map(([vow, level]) => ({ type: 'takeVow' as const, vow: vow as VowId, level: level!, at: s.clock! })));

/** `again()` as though Lilith had also fallen once under `vows`. */
const fulfilled = (vows: Vows, shell: ShellId = 'lilith'): GameState => {
  const s = again();
  return { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell, vows, credited: 0 }] } };
};

/** A fresh Lilith bound to `vows`, those under `by` fulfilled before. */
const leftAt = (vows: Vows, by: Vows = {}): GameState => swarmed(take(fulfilled(by), vows));
const leftUnder = (...vows: VowId[]): GameState => leftAt(Object.fromEntries(vows.map((v) => [v, 1])));

/** `s` played for `seconds` of a focus session. */
const played = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: s.clock! }), seconds, 'focus');

/** The jelly Lilith pays falling under `vows` with `defeats` before. */
const pays = (vows: Vows, defeats: readonly Defeat[]): number => {
  const last = { ...lastHeart(), ladder: { ...lastHeart().ladder, defeats }, vows };
  return played(advanceTo(last, 0), 1).jelly.toNumber();
};
const beaten = (vows: Vows = {}): Defeat => ({ shell: 'lilith', vows, credited: 0 });

describe('the vows offered (spec 09, What lasts)', () => {
  it('are shown once a shell has fallen, and taken only while the shell marked is one already beaten', () => {
    expect(showsVows(lastCell())).toBe(false);
    const once = firstFall();
    expect(showsVows(once)).toBe(true);
    // Samael, never beaten, is marked.
    expect(vowedShell(once)).toBeNull();
    // They are read there all the same (#586): what each would do, nothing it would pay.
    expect(vowReadout(once)).toMatchObject({ shell: 'Acherontia', beaten: false, vows: [{ level: 0, figure: '×1.4', pays: null }, { figure: '+2', pays: null }, { figure: '×0.65', pays: null }] });
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 1 })).toEqual({ refused: true });
    expect(vowedShell(again())).toBe('lilith');
    expect(permits(again(), { type: 'takeVow', vow: 'adamant', level: 1 })).toBe(true);
  });

  it('are taken and set aside for the next attempt at any time, a session’s too (#586)', () => {
    const b = again();
    const taken = take(b, { adamant: 1 });
    expect(taken.nextVows).toEqual({ adamant: 1 });
    expect(taken.vows).toEqual({});
    expect(permits(taken, { type: 'takeVow', vow: 'adamant', level: 1 })).toEqual({ refused: true });
    const aside = acted(taken, { type: 'setAsideVow', vow: 'adamant', at: AT });
    expect(aside.nextVows).toEqual({});
    expect(permits(aside, { type: 'setAsideVow', vow: 'adamant' })).toEqual({ refused: true });
    const focus = acted(b, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: AT });
    const during = acted(focus, { type: 'takeVow', vow: 'adamant', level: 1, at: AT });
    expect(during.nextVows).toEqual({ adamant: 1 });
    expect(during.vows).toEqual({});
    expect(during.session.mode).toBe('focus');
    expect(acted(during, { type: 'setAsideVow', vow: 'adamant', at: AT }).nextVows).toEqual({});
    // A shell is marked then as well; the swarm by hand still waits.
    expect(acted(during, { type: 'mark', shell: 'propylaia', at: AT }).mark).toBe('propylaia');
    expect(permits(during, { type: 'swarm' })).toEqual({ waits: 'focus' });
  });

  it('are bound at the swarm until the next, and taken no longer once bound', () => {
    const left = leftUnder('vigil');
    expect(left.vows).toEqual({ vigil: 1 });
    expect(left.nextVows).toEqual({});
    expect(swarmed(left).vows).toEqual({});
  });

  it('bind nothing on a shell never beaten, and wait there for one that is', () => {
    const strayed = swarmed(acted(take(again(), { adamant: 1 }), { type: 'mark', shell: 'gamaliel', at: AT }));
    expect(strayed.ladder.shell).toBe('gamaliel');
    expect(strayed.vows).toEqual({});
    expect(strayed.nextVows).toEqual({ adamant: 1 });
  });

  it('offers no Vigil on Propylaia, who sends no surges, and binds none there', () => {
    const base = fulfilled({}, 'propylaia');
    const s = acted(take(base, { vigil: 1 }), { type: 'mark', shell: 'propylaia', at: AT });
    expect(permits(s, { type: 'takeVow', vow: 'vigil', level: 1 })).toEqual({ refused: true });
    expect(vowReadout(s).vows.map((v) => v.acts)).toEqual([true, false, true]);
    expect(swarmed(take(s, { adamant: 1 })).vows).toEqual({ adamant: 1 });
  });

  it('reads each vow on the shell: the level taken and bound, what it does, what it pays, and when its next level opens', () => {
    const next = 'II opens after I';
    expect(vowReadout(take(again(), { ascesis: 1 }))).toEqual({
      shell: 'Galleria',
      beaten: true,
      vows: [
        { vow: 'adamant', name: 'Adamant', level: 0, bound: 0, open: 1, acts: true, word: 'shell recovery', figure: '×1.4', takes: [], pays: 8, next },
        { vow: 'vigil', name: 'Vigil', level: 0, bound: 0, open: 1, acts: true, word: 'unrest', figure: '+2', takes: [], pays: 8, next },
        { vow: 'ascesis', name: 'Ascesis', level: 1, bound: 0, open: 1, acts: true, word: 'brood', figure: '×0.65', takes: [], pays: 8, next },
      ],
    });
  });
});

describe('the vows in levels (spec 06, Vows in levels)', () => {
  it('offers only level I until a shell falls under it', () => {
    expect(permits(again(), { type: 'takeVow', vow: 'adamant', level: 2 })).toEqual({ refused: true });
    expect(permits(again(), { type: 'takeVow', vow: 'adamant', level: 0 })).toEqual({ refused: true });
  });

  it('opens a level once the one below has been fulfilled on any shell, a vow at a time, up to III', () => {
    const once = fulfilled({ adamant: 1 }, 'propylaia');
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 2 })).toBe(true);
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 3 })).toEqual({ refused: true });
    expect(permits(once, { type: 'takeVow', vow: 'vigil', level: 2 })).toEqual({ refused: true });
    expect(permits(fulfilled({ adamant: 2 }), { type: 'takeVow', vow: 'adamant', level: 3 })).toBe(true);
    expect(permits(fulfilled({ adamant: 3 }), { type: 'takeVow', vow: 'adamant', level: 4 })).toEqual({ refused: true });
  });

  it('changes a vow taken to another open level', () => {
    const at2 = take(fulfilled({ adamant: 1 }), { adamant: 2 });
    expect(at2.nextVows).toEqual({ adamant: 2 });
    expect(take(at2, { adamant: 1 }).nextVows).toEqual({ adamant: 1 });
  });

  it('reads what a level pays: each not yet fulfilled on the shell, whatever fell elsewhere', () => {
    const paid = (s: GameState, vows: Vows) => vowReadout(take(s, vows)).vows[0]!.pays;
    // Adamant I fulfilled on Propylaia opens II, and pays for both on Lilith.
    expect(paid(fulfilled({ adamant: 1 }, 'propylaia'), { adamant: 2 })).toBe(30);
    expect(paid(fulfilled({ adamant: 1 }), { adamant: 2 })).toBe(23);
    expect(paid(fulfilled({ adamant: 2 }), { adamant: 3 })).toBe(60);
    expect(paid(fulfilled({ adamant: 1 }), { adamant: 1 })).toBe(0);
    expect(vowReadout(fulfilled({ adamant: 3 })).vows[0]).toMatchObject({ open: 3, next: null });
  });

  it('brings the Grimoire’s Vow with the first shell fallen', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Vow');
    expect(has(lastCell())).toBe(false);
    expect(has(firstFall())).toBe(true);
  });
});

describe('the bounty under vows (spec 09, What lasts)', () => {
  it('pays a quarter, three quarters and two of the shell’s first bounty for levels I to III first fulfilled on it, over what a retake pays (#608)', () => {
    // A second fall pays 30 / 4, rounded to 8, and the third 30 / 16.
    expect(pays({ adamant: 1 }, [beaten()])).toBe(8 + 8);
    expect(pays({ adamant: 1, vigil: 1, ascesis: 1 }, [beaten()])).toBe(8 + 3 * 8);
    expect(pays({ adamant: 2 }, [beaten({ adamant: 1 })])).toBe(8 + 23);
    expect(pays({ adamant: 3 }, [beaten({ adamant: 2 })])).toBe(8 + 60);
    // The same level again is a retake like any other: a quarter for each defeat before.
    expect(pays({ adamant: 1 }, [beaten(), beaten({ adamant: 1 })])).toBe(Math.round(30 / 16));
    expect(pays({}, [beaten()])).toBe(Math.round(30 / 4));
  });

  it('is the bounty the Tree shows for the shell while they are taken', () => {
    const lilith = (s: GameState) => ladderReadout(s).find((r) => r.shell === 'lilith')!.bounty;
    expect(lilith(again())).toBe(8);
    expect(lilith(take(again(), { adamant: 1 }))).toBe(16);
    expect(lilith(take(again(), { adamant: 1, ascesis: 1 }))).toBe(24);
  });

  it('records the vows on the defeat, which opens the next level and pays no level twice', () => {
    const left = leftUnder('adamant', 'ascesis');
    const last = { ...lastCell(), ladder: left.ladder, vows: left.vows, mark: 'lilith' as const, jelly: left.jelly };
    const fell = played(advanceTo(last, 0), 1);
    expect(fell.ladder.defeats.at(-1)).toEqual({ shell: 'lilith', vows: { adamant: 1, ascesis: 1 }, credited: expect.any(Number) });
    expect(fell.jelly.toNumber() - left.jelly.toNumber()).toBe(2 + 2 * 8);
    const tending = acted(fell, { type: 'endFocus', at: fell.clock! + MIN });
    expect(permits(tending, { type: 'takeVow', vow: 'adamant', level: 2 })).toBe(true);
    expect(vowReadout(tending)!.vows[0]!.pays).toBe(0);
  });
});

describe('what a vow takes from the Queen powers (#608)', () => {
  const held = { ...again().queen, Venus: 4, Mars: 6, Moon: 2, Saturn: 4, Sun: 2 };

  it('gives up a quarter of the levels it binds for each of its own, and no other power’s', () => {
    expect(boundQueen(held, {})).toEqual(held);
    expect(boundQueen(held, { adamant: 1 })).toEqual({ ...held, Mars: 4.5, Moon: 1.5 });
    expect(boundQueen(held, { vigil: 2, ascesis: 3 })).toEqual({ ...held, Saturn: 2, Venus: 1 });
  });

  it('acts on what the hive does while it is bound, and leaves the levels held', () => {
    const plain = { ...leftUnder(), queen: held };
    const bound = { ...leftUnder('adamant', 'ascesis'), queen: held };
    const each = (s: GameState) => workingNow(s).armoury.each;
    expect(each(bound) / each(plain)).toBeCloseTo(3 ** -1.5, 9);
    expect(hatchingNow(bound) / hatchingNow(plain)).toBeCloseTo(0.65 / 3, 9);
    const hatched = (s: GameState) => played(s, 1).hive.brood - s.hive.brood;
    expect(hatched(bound) / hatched(plain)).toBeCloseTo(0.65 / 3, 6);
    expect(bound.queen).toEqual(held);
    expect([powersHeld(plain), powersHeld(bound)]).toEqual([expect.stringContaining('hatching ×81'), expect.stringContaining('hatching ×27')]);
  });

  it('is read beside the vow, a lever at a time, of the powers held', () => {
    const takes = (s: GameState) => vowReadout(s).vows.map((v) => v.takes);
    expect(takes(again())).toEqual([[], [], []]);
    expect(takes({ ...again(), queen: held })[2]).toEqual([{ word: 'hatching', figure: '÷3' }]);
    expect(takes(take({ ...fulfilled({ ascesis: 2 }), queen: held }, { ascesis: 3 }))[2]).toEqual([{ word: 'hatching', figure: '÷27' }]);
  });
});

describe('what each vow does to the glance (spec 06, Vows)', () => {
  it('Adamant: the shell’s ground recovers ×1.4', () => {
    const recovered = (s: GameState) => {
      const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
      const struck = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(1) } } } };
      return played(struck, 1).map.cells[key]!.hold.toNumber() - 1;
    };
    const plain = recovered(leftUnder());
    expect(plain).toBeGreaterThan(0);
    expect(recovered(leftUnder('adamant')) / plain).toBeCloseTo(1.4, 9);
  });

  it('Adamant: × 1.4 a level, compounding', () => {
    const recovered = (s: GameState) => {
      const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
      const struck = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(1) } } } };
      return played(struck, 1).map.cells[key]!.hold.toNumber() - 1;
    };
    expect(recovered(leftAt({ adamant: 3 }, { adamant: 2 })) / recovered(leftUnder())).toBeCloseTo(1.4 ** 3, 9);
  });

  it('Vigil: the shell’s unrest starts 2 steps higher a level, so a husk takes more wax and wax costs more', () => {
    const plain = leftUnder();
    expect(unrest(plain)).toBe(0);
    expect(unrest(leftUnder('vigil'))).toBe(2);
    const two = leftAt({ vigil: 2 }, { vigil: 1 });
    expect(unrest(two)).toBe(4);
    const [a, b] = [unrestReadout(plain)!, unrestReadout(two)!];
    expect(b.price).toBeGreaterThan(a.price);
    expect(b.takes).toBeGreaterThan(a.takes);
  });

  it('Ascesis: the brood starts and hatches ×0.65', () => {
    // 36 × 0.65 = 23.4 bees, counted whole.
    expect(bees(leftUnder()).total).toBe(36);
    expect(bees(leftUnder('ascesis')).total).toBe(23);
    const hatched = (s: GameState) => played(s, 60).hive.brood - s.hive.brood;
    expect(hatched(leftUnder('ascesis')) / hatched(leftUnder())).toBeCloseTo(0.65, 9);
    // × 0.65 a level: 36 × 0.4225 = 15.21.
    expect(bees(leftAt({ ascesis: 2 }, { ascesis: 1 })).total).toBe(15);
  });
});
