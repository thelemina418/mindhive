import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, bees, grimoireEntries, ladderReadout, permits, showsVows, vowReadout, type GameState, type VowId } from './engine';
import { D } from './num';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** `s` falling in the first second of a 15-minute untimed session, the report dismissed, and the hive swarmed: the bivouac. */
const fallAndSwarm = (s: GameState): GameState => {
  const focus = acted(advanceTo(s, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(focus, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** Lilith fallen and swarmed from: the first bivouac, one shell defeated. */
const firstBivouac = (): GameState => fallAndSwarm(lastCell());

/**
 * Gamaliel on her last cell after a defeat of Lilith (the ladder a first
 * climb leaves; no cheap play reaches her heart), fallen and swarmed from:
 * the bivouac with two shells defeated, Samael chosen.
 */
const secondBivouac = (): GameState => fallAndSwarm({ ...lastCell('gamaliel'), ladder: { shell: 'gamaliel', defeats: [{ shell: 'lilith', vows: [], credited: 0 }] } });

describe('the vows offered (spec 06, Vows)', () => {
  it('are not shown until two shells have fallen', () => {
    const once = firstBivouac();
    expect(showsVows(once)).toBe(false);
    expect(permits(once, { type: 'takeVow', vow: 'adamant' })).toEqual({ refused: true });
    expect(showsVows(secondBivouac())).toBe(true);
  });

  it('counts shells, not defeats: Lilith fallen twice shows none', () => {
    const twice = fallAndSwarm(acted({ ...lastCell(), ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vows: [], credited: 0 }] } }));
    expect(twice.ladder.defeats).toHaveLength(2);
    expect(showsVows(twice)).toBe(false);
  });

  it('are taken and set aside in the bivouac', () => {
    const b = secondBivouac();
    expect(permits(b, { type: 'takeVow', vow: 'adamant' })).toBe(true);
    const taken = acted(b, { type: 'takeVow', vow: 'adamant', at: AT });
    expect(taken.bivouac?.vows).toEqual(['adamant']);
    expect(permits(taken, { type: 'takeVow', vow: 'adamant' })).toEqual({ refused: true });
    const aside = acted(taken, { type: 'setAsideVow', vow: 'adamant', at: AT });
    expect(aside.bivouac?.vows).toEqual([]);
    expect(permits(aside, { type: 'setAsideVow', vow: 'adamant' })).toEqual({ refused: true });
  });

  it('are refused outside the bivouac, and bound until the swarm once it is left', () => {
    const left = acted(secondBivouac(), { type: 'takeVow', vow: 'unwalled', at: AT }, { type: 'leaveBivouac', at: AT });
    expect(left.vows).toEqual(['unwalled']);
    expect(permits(left, { type: 'setAsideVow', vow: 'unwalled' })).toEqual({ refused: true });
    expect(permits(left, { type: 'takeVow', vow: 'ascesis' })).toEqual({ refused: true });
    expect(apply(left, { type: 'setAsideVow', vow: 'unwalled', at: AT })).toBe(left);
  });

  it('reads each vow as name, effect, taken and bounty factor', () => {
    const taken = acted(secondBivouac(), { type: 'takeVow', vow: 'ascesis', at: AT });
    expect(vowReadout(taken)).toEqual([
      { vow: 'adamant', name: 'Adamant', effect: 'shell recovery ×1.5', taken: false, bountyFactor: 1.5 },
      { vow: 'unwalled', name: 'Unwalled', effect: 'no fort deploys', taken: false, bountyFactor: 1.5 },
      { vow: 'ascesis', name: 'Ascesis', effect: 'brood ×0.75', taken: true, bountyFactor: 1.5 },
    ]);
  });

  it('brings the Grimoire’s Vow with the first bivouac that shows them', () => {
    const has = (s: GameState) => grimoireEntries(s).some((e) => e.concept === 'Vow');
    expect(has(firstBivouac())).toBe(false);
    const b = secondBivouac();
    expect(has(b)).toBe(true);
    expect(has(acted(b, { type: 'leaveBivouac', at: AT }))).toBe(true);
  });
});

describe('the bounty under vows (spec 06, Bounty)', () => {
  it('multiplies by 1.5 a vow, and the shell readout shows it before leaving', () => {
    const b = secondBivouac();
    const samael = (s: GameState) => ladderReadout(s).find((r) => r.shell === 'samael')!.bounty;
    // Samael's first: 10 × 1.8², 32.4, rounded.
    expect(samael(b)).toBe(32);
    const two = acted(b, { type: 'takeVow', vow: 'adamant', at: AT }, { type: 'takeVow', vow: 'ascesis', at: AT });
    // × 1.5²: 72.9, rounded.
    expect(samael(two)).toBe(73);
  });
});

/** `secondBivouac()` with each vow in `vows` taken, then left: the first frame of the attempt on Samael. */
const leftUnder = (...vows: VowId[]): GameState =>
  acted(secondBivouac(), ...vows.map((vow) => ({ type: 'takeVow' as const, vow, at: AT })), { type: 'leaveBivouac', at: AT });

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

  it('Unwalled: no fort deploys, and the plan passes over its forts', () => {
    // The plan fort, comb; honey enough for both.
    const rich = (s: GameState) => ({ ...acted(s, { type: 'removeFromPlan', index: 0, at: AT }), honey: D(1e6) });
    const kinds = (s: GameState) => Object.values(played(rich(s), 2).buildings).sort();
    expect(kinds(leftUnder())).toEqual(['comb', 'fort']);
    expect(kinds(leftUnder('unwalled'))).toEqual(['comb', 'comb']);
  });

  it('Unwalled with Temenos: the plan’s first kind that may deploy stands', () => {
    const b = acted({ ...secondBivouac(), jelly: D(1000) }, { type: 'buyPower', power: 'temenos', at: AT });
    // The plan fort, comb.
    const withFortFirst = (s: GameState) => ({ ...s, buildPlan: { kinds: ['fort', 'comb'] as const, next: 0 } });
    const left = (s: GameState) => Object.values(acted(withFortFirst(s), { type: 'leaveBivouac', at: AT }).buildings);
    expect(left(b)).toEqual(['fort']);
    expect(left(acted(b, { type: 'takeVow', vow: 'unwalled', at: AT }))).toEqual(['comb']);
  });

  it('Ascesis: the brood starts and hatches ×0.75', () => {
    expect(bees(leftUnder()).total).toBe(400);
    expect(bees(leftUnder('ascesis')).total).toBe(300);
    const hatched = (s: GameState) => played(s, 60).hive.brood - s.hive.brood;
    expect(hatched(leftUnder('ascesis')) / hatched(leftUnder())).toBeCloseTo(0.75, 9);
  });
});
