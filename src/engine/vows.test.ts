import { describe, expect, it } from 'vitest';
import { advance, alarm, alarmReadout, bees, grimoireEntries, ladderReadout, permits, showsVows, vowReadout, type Defeat, type GameState, type VowId, type Vows } from './engine';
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
const secondFall = (): GameState => fallAndSwarm({ ...lastCell('gamaliel'), ladder: { shell: 'gamaliel', defeats: [{ shell: 'lilith', vows: {}, credited: 0 }], completions: [], reliquaries: {} } });

/** `s` swarmed by hand, to the shell scouted. */
const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: AT });

/** `secondFall()` with each vow in `vows` taken at level I, then swarmed by hand to a fresh Samael: the first frame of an attempt bound to them. */
const leftUnder = (...vows: VowId[]): GameState => swarmed(acted(secondFall(), ...vows.map((vow) => ({ type: 'takeVow' as const, vow, level: 1, at: AT }))));

/** `secondFall()` as though Lilith and Gamaliel had fallen under `vows`: the levels above them open. */
const fulfilled = (vows: Vows): GameState => {
  const s = secondFall();
  const under = (d: Defeat): Defeat => ({ ...d, vows });
  return { ...s, ladder: { ...s.ladder, defeats: s.ladder.defeats.map(under) } };
};

/** `fulfilled(by)` with `vows` taken at their levels, then swarmed by hand to a fresh Samael. */
const leftAt = (vows: Vows, by: Vows = vows): GameState =>
  swarmed(acted(fulfilled(by), ...Object.entries(vows).map(([vow, level]) => ({ type: 'takeVow' as const, vow: vow as VowId, level: level!, at: AT }))));

describe('the vows offered (spec 06, Vows)', () => {
  it('are not shown until two shells have fallen', () => {
    const once = firstFall();
    expect(showsVows(once)).toBe(false);
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 1 })).toEqual({ refused: true });
    expect(showsVows(secondFall())).toBe(true);
  });

  it('counts shells, not defeats: Lilith fallen twice shows none', () => {
    const twice = fallAndSwarm(acted({ ...lastCell(), ladder: { shell: 'lilith', defeats: [{ shell: 'lilith', vows: {}, credited: 0 }], completions: [], reliquaries: {} }, scout: 'lilith' }));
    expect(twice.ladder.defeats).toHaveLength(2);
    expect(showsVows(twice)).toBe(false);
  });

  it('are taken and set aside for the next attempt in any tending, and wait in focus', () => {
    const b = secondFall();
    expect(permits(b, { type: 'takeVow', vow: 'adamant', level: 1 })).toBe(true);
    const taken = acted(b, { type: 'takeVow', vow: 'adamant', level: 1, at: AT });
    expect(taken.nextVows).toEqual({ adamant: 1 });
    expect(taken.vows).toEqual({});
    expect(permits(taken, { type: 'takeVow', vow: 'adamant', level: 1 })).toEqual({ refused: true });
    const aside = acted(taken, { type: 'setAsideVow', vow: 'adamant', at: AT });
    expect(aside.nextVows).toEqual({});
    expect(permits(aside, { type: 'setAsideVow', vow: 'adamant' })).toEqual({ refused: true });
    const focus = acted(b, { type: 'beginFocus', habit: null, minutes: null, at: AT });
    expect(permits(focus, { type: 'takeVow', vow: 'adamant', level: 1 })).toEqual({ waits: 'focus' });
  });

  it('are bound at the swarm until the next, and kept for the attempts after until set aside', () => {
    const left = leftUnder('vigil');
    expect(left.vows).toEqual({ vigil: 1 });
    expect(left.nextVows).toEqual({ vigil: 1 });
    const aside = acted(left, { type: 'setAsideVow', vow: 'vigil', at: AT });
    expect(aside.vows).toEqual({ vigil: 1 });
    expect(aside.nextVows).toEqual({});
    expect(vowReadout(aside)[1]).toMatchObject({ vow: 'vigil', level: 0, bound: 1 });
    expect(swarmed(aside).vows).toEqual({});
  });

  it('reads each vow as its name, the level taken, the level bound, what it does and pays at that level (level I before one is taken), and when its next level opens', () => {
    const taken = acted(secondFall(), { type: 'takeVow', vow: 'ascesis', level: 1, at: AT });
    expect(vowReadout(taken)).toEqual([
      { vow: 'adamant', name: 'Adamant', level: 0, bound: 0, open: 1, fulfilled: 0, effect: 'shell recovery ×1.5', bountyFactor: 1.5, next: 'II opens when fulfilled at I' },
      { vow: 'vigil', name: 'Vigil', level: 0, bound: 0, open: 1, fulfilled: 0, effect: 'alarm starts at 3', bountyFactor: 1.5, next: 'II opens when fulfilled at I' },
      { vow: 'ascesis', name: 'Ascesis', level: 1, bound: 0, open: 1, fulfilled: 0, effect: 'brood ×0.75', bountyFactor: 1.5, next: 'II opens when fulfilled at I' },
    ]);
  });
});

describe('the vows in levels (spec 06, Vows in levels)', () => {
  it('offers only level I until a shell falls under it', () => {
    const b = secondFall();
    expect(permits(b, { type: 'takeVow', vow: 'adamant', level: 2 })).toEqual({ refused: true });
    expect(permits(b, { type: 'takeVow', vow: 'adamant', level: 0 })).toEqual({ refused: true });
  });

  it('opens a level once the one below has been fulfilled on any shell, a vow at a time, up to III', () => {
    const once = fulfilled({ adamant: 1 });
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 2 })).toBe(true);
    expect(permits(once, { type: 'takeVow', vow: 'adamant', level: 3 })).toEqual({ refused: true });
    expect(permits(once, { type: 'takeVow', vow: 'vigil', level: 2 })).toEqual({ refused: true });
    const twice = fulfilled({ adamant: 2 });
    expect(permits(twice, { type: 'takeVow', vow: 'adamant', level: 3 })).toBe(true);
    expect(permits(fulfilled({ adamant: 3 }), { type: 'takeVow', vow: 'adamant', level: 4 })).toEqual({ refused: true });
  });

  it('opens II on a fall under I, read from the defeat play records', () => {
    const left = leftUnder('adamant');
    const last = { ...lastCell('samael'), ladder: left.ladder, vows: left.vows, nextVows: left.nextVows, jelly: left.jelly };
    const fell = played(last, 1);
    expect(fell.ladder.defeats.at(-1)?.vows).toEqual({ adamant: 1 });
    expect(permits(acted(fell, { type: 'endFocus', at: AT + MIN }), { type: 'takeVow', vow: 'adamant', level: 2 })).toBe(true);
  });

  it('changes a vow taken to another open level', () => {
    const at2 = acted(fulfilled({ adamant: 1 }), { type: 'takeVow', vow: 'adamant', level: 2, at: AT });
    expect(at2.nextVows).toEqual({ adamant: 2 });
    expect(acted(at2, { type: 'takeVow', vow: 'adamant', level: 1, at: AT }).nextVows).toEqual({ adamant: 1 });
  });

  it('reads the level taken and what the next opens on, as the Tree shows it', () => {
    const s = acted(fulfilled({ adamant: 1, vigil: 2, ascesis: 3 }), { type: 'takeVow', vow: 'adamant', level: 2, at: AT }, { type: 'takeVow', vow: 'vigil', level: 3, at: AT }, { type: 'takeVow', vow: 'ascesis', level: 3, at: AT });
    expect(vowReadout(s)).toEqual([
      { vow: 'adamant', name: 'Adamant', level: 2, bound: 0, open: 2, fulfilled: 1, effect: 'shell recovery ×2.25', bountyFactor: 2.25, next: 'III opens when fulfilled at II' },
      { vow: 'vigil', name: 'Vigil', level: 3, bound: 0, open: 3, fulfilled: 2, effect: 'alarm starts at 9', bountyFactor: 3.375, next: null },
      { vow: 'ascesis', name: 'Ascesis', level: 3, bound: 0, open: 3, fulfilled: 3, effect: 'brood ×0.422', bountyFactor: 3.375, next: 'fulfilled at III' },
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
    const two = acted(b, { type: 'takeVow', vow: 'adamant', level: 1, at: AT }, { type: 'takeVow', vow: 'ascesis', level: 1, at: AT });
    // × 1.5²: 72.9, rounded.
    expect(samael(two)).toBe(73);
  });

  it('multiplies by 1.5 a level, across every vow taken: Adamant II with Vigil I is × 1.5³', () => {
    const s = acted(fulfilled({ adamant: 1 }), { type: 'takeVow', vow: 'adamant', level: 2, at: AT }, { type: 'takeVow', vow: 'vigil', level: 1, at: AT });
    // 32.4 × 3.375 = 109.35, rounded.
    expect(ladderReadout(s).find((r) => r.shell === 'samael')!.bounty).toBe(109);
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
    expect(fell.ladder.defeats.at(-1)).toEqual({ shell: 'samael', vows: { adamant: 1, ascesis: 1 }, credited: expect.any(Number) });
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

  it('Adamant: × 1.5 a level, compounding', () => {
    const recovered = (s: GameState) => {
      const key = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
      const struck = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(1) } } } };
      return played(struck, 1).map.cells[key]!.hold.toNumber() - 1;
    };
    expect(recovered(leftAt({ adamant: 3 }, { adamant: 2 })) / recovered(leftUnder())).toBeCloseTo(3.375, 9);
  });

  it('Vigil: her alarm starts 3 steps higher a level, so her husks come sooner and take more wax, and scaffolds cost more', () => {
    const plain = leftUnder();
    expect(alarm(plain)).toBe(0);
    expect(alarm(leftUnder('vigil'))).toBe(3);
    const two = leftAt({ vigil: 2 }, { vigil: 1 });
    expect(alarm(two)).toBe(6);
    const [a, b] = [alarmReadout(plain)!, alarmReadout(two)!];
    expect(b.every).toBeLessThan(a.every);
    expect(b.takes).toBeGreaterThan(a.takes);
  });

  it('Vigil: forbids no building kind', () => {
    for (const kind of ['nursery', 'lodge', 'armoury', 'chandlery'] as const) expect(permits(leftUnder('vigil'), { type: 'place', kind, cell: '1,0' })).toBe(true);
  });

  it('Ascesis: the brood starts and hatches ×0.75', () => {
    // 12 × 0.75 = 9 bees; the builders in proportion, 2 × 0.75 = 1.5.
    expect(bees(leftUnder()).total).toBe(12);
    expect(bees(leftUnder('ascesis')).total).toBe(9);
    const hatched = (s: GameState) => played(s, 60).hive.brood - s.hive.brood;
    expect(hatched(leftUnder('ascesis')) / hatched(leftUnder())).toBeCloseTo(0.75, 9);
    // × 0.75 a level: 12 × 0.5625 = 6.75 bees, counted whole.
    expect(bees(leftAt({ ascesis: 2 }, { ascesis: 1 })).total).toBe(6);
  });
});
