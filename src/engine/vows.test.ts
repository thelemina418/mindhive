import { describe, expect, it } from 'vitest';
import { advance, bees, grimoireEntries, ladderReadout, permits, showsVows, vowReadout, type GameState, type VowId } from './engine';
import { D } from './num';
import { acted } from './cadence.test-helper';
import { fallAndSwarm } from './climb.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;


/** Lilith fallen and swarmed from: the first tending on Gamaliel, one shell defeated. */
const firstFall = (): GameState => fallAndSwarm(lastCell());

/**
 * Gamaliel on her last cell after a defeat of Lilith (the ladder a first
 * climb leaves; no cheap play reaches her heart), fallen and swarmed from:
 * the first tending on Samael, two shells defeated.
 */
const secondFall = (): GameState => fallAndSwarm({ ...lastCell('gamaliel'), ladder: { shell: 'gamaliel', defeats: [{ shell: 'lilith', vows: [], credited: 0 }], completions: [], reliquaries: {} } });

/** `s` swarmed by hand, to the shell scouted. */
const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: AT });

/** `secondFall()` with each vow in `vows` taken, then swarmed by hand to a fresh Samael: the first frame of an attempt bound to them. */
const leftUnder = (...vows: VowId[]): GameState => swarmed(acted(secondFall(), ...vows.map((vow) => ({ type: 'takeVow' as const, vow, at: AT }))));

describe('the vows offered (spec 06, Vows)', () => {
  it('are not shown until two shells have fallen', () => {
    const once = firstFall();
    expect(showsVows(once)).toBe(false);
    expect(permits(once, { type: 'takeVow', vow: 'adamant' })).toEqual({ refused: true });
    expect(showsVows(secondFall())).toBe(true);
  });

  it('counts shells, not defeats: Lilith fallen twice shows none', () => {
    const twice = fallAndSwarm(acted({ ...lastCell(), ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vows: [], credited: 0 }], completions: [], reliquaries: {} }, scout: 'lilith' }));
    expect(twice.ladder.defeats).toHaveLength(2);
    expect(showsVows(twice)).toBe(false);
  });

  it('are taken and set aside for the next attempt in any tending, and wait in focus', () => {
    const b = secondFall();
    expect(permits(b, { type: 'takeVow', vow: 'adamant' })).toBe(true);
    const taken = acted(b, { type: 'takeVow', vow: 'adamant', at: AT });
    expect(taken.nextVows).toEqual(['adamant']);
    expect(taken.vows).toEqual([]);
    expect(permits(taken, { type: 'takeVow', vow: 'adamant' })).toEqual({ refused: true });
    const aside = acted(taken, { type: 'setAsideVow', vow: 'adamant', at: AT });
    expect(aside.nextVows).toEqual([]);
    expect(permits(aside, { type: 'setAsideVow', vow: 'adamant' })).toEqual({ refused: true });
    const focus = acted(b, { type: 'beginFocus', habit: null, minutes: null, at: AT });
    expect(permits(focus, { type: 'takeVow', vow: 'adamant' })).toEqual({ waits: 'focus' });
  });

  it('are bound at the swarm until the next, and kept for the attempts after until set aside', () => {
    const left = leftUnder('unwalled');
    expect(left.vows).toEqual(['unwalled']);
    expect(left.nextVows).toEqual(['unwalled']);
    const aside = acted(left, { type: 'setAsideVow', vow: 'unwalled', at: AT });
    expect(aside.vows).toEqual(['unwalled']);
    expect(aside.nextVows).toEqual([]);
    expect(vowReadout(aside)[1]).toMatchObject({ vow: 'unwalled', taken: false, bound: true });
    expect(swarmed(aside).vows).toEqual([]);
  });

  it('reads each vow as name, effect, taken and bounty factor', () => {
    const taken = acted(secondFall(), { type: 'takeVow', vow: 'ascesis', at: AT });
    expect(vowReadout(taken)).toEqual([
      { vow: 'adamant', name: 'Adamant', effect: 'shell recovery ×1.5', taken: false, bound: false, bountyFactor: 1.5 },
      { vow: 'unwalled', name: 'Unwalled', effect: 'no walls on a cell just taken', taken: false, bound: false, bountyFactor: 1.5 },
      { vow: 'ascesis', name: 'Ascesis', effect: 'brood ×0.75', taken: true, bound: false, bountyFactor: 1.5 },
    ]);
  });

  it('brings the Grimoire’s Vow with the second shell fallen', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Vow');
    expect(has(firstFall())).toBe(false);
    expect(has(secondFall())).toBe(true);
  });
});

describe('the bounty under vows (spec 06, Bounty)', () => {
  it('multiplies by 1.5 a vow, and the shell readout shows it before the swarm', () => {
    const b = secondFall();
    const samael = (s: GameState) => ladderReadout(s).find((r) => r.shell === 'samael')!.bounty;
    // Samael's first: 10 × 1.8², 32.4, rounded.
    expect(samael(b)).toBe(32);
    const two = acted(b, { type: 'takeVow', vow: 'adamant', at: AT }, { type: 'takeVow', vow: 'ascesis', at: AT });
    // × 1.5²: 72.9, rounded.
    expect(samael(two)).toBe(73);
  });
});


/** `s` played for `seconds` of a focus session begun at `AT`. */
const played = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', habit: null, minutes: null, at: AT }), seconds, 'focus');

describe('the defeat under vows (spec 06, Defeat)', () => {
  it('records the vows and pays the bounty × 1.5 each', () => {
    const left = leftUnder('adamant', 'ascesis');
    // Samael on her last cell, the attempt's ladder, vows and jelly carried onto it.
    const last = { ...lastCell('samael'), ladder: left.ladder, vows: left.vows, jelly: left.jelly };
    const fell = played(last, 1);
    expect(fell.ladder.defeats.at(-1)).toEqual({ shell: 'samael', vows: ['adamant', 'ascesis'], credited: expect.any(Number) });
    expect(fell.jelly.toNumber() - left.jelly.toNumber()).toBe(73);
  });
});

describe('what each vow does to the glance (spec 06, Vows)', () => {
  it('Adamant: the shell’s ground recovers ×1.5', () => {
    const recovered = (s: GameState) => {
      const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
      const struck = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(1) } } } };
      return played(struck, 1).map.cells[key]!.hold.toNumber() - 1;
    };
    const plain = recovered(leftUnder());
    expect(plain).toBeGreaterThan(0);
    expect(recovered(leftUnder('adamant')) / plain).toBeCloseTo(1.5, 9);
  });

  it('Unwalled: forbids no building kind; its rule is the walls of a cell just taken (walls.test.ts)', () => {
    for (const kind of ['nursery', 'lodge', 'armoury', 'chandlery'] as const) expect(permits(leftUnder('unwalled'), { type: 'place', kind, cell: '1,0' })).toBe(true);
  });

  it('Ascesis: the brood starts and hatches ×0.75', () => {
    // 12 × 0.75 = 9 bees; the builders in proportion, 2 × 0.75 = 1.5.
    expect(bees(leftUnder()).total).toBe(12);
    expect(bees(leftUnder('ascesis')).total).toBe(9);
    const hatched = (s: GameState) => played(s, 60).hive.brood - s.hive.brood;
    expect(hatched(leftUnder('ascesis')) / hatched(leftUnder())).toBeCloseTo(0.75, 9);
  });
});
