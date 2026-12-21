import { describe, expect, it } from 'vitest';
import { advance, advanceTo, alarm, distance, PLANETS, breatherRate, blessing, cellHoneyRate, HEART, honeyRate, huskPace, initialState, shellRecoveryOn, startToHer, strengthReadout, strikes, warmth, warmthAt, type GameState } from './engine';
import { alsoHeld, broodOf, crafted, lastCell, LILITH, LILITH_HEART, unscouted } from './ground.test-helper';
import { D } from './num';
import { acted, habited } from './cadence.test-helper';
import { laying, shortOfWax } from './laying.test-helper';

/** A new game with `planetTime` already credited: hours play could reach, spread to keep the test fast. */
const withTime = (planetTime: GameState['planetTime'], state: GameState = initialState()): GameState => ({ ...state, planetTime });

describe('a planet’s blessing (spec 07, The blessings)', () => {
  it('is 1 + step × level: 0.01 a level for ☉, 0.02 for every other planet', () => {
    expect(blessing(initialState(), 'Sun')).toBe(1);
    expect(blessing(initialState(), 'Mars')).toBe(1);
    // ☉ level 3 at 5.5h; ♂ level 4 at 5h.
    expect(blessing(withTime({ Sun: 5.5 * 3600 }), 'Sun')).toBeCloseTo(1.03);
    expect(blessing(withTime({ Mars: 5 * 3600 }), 'Mars')).toBeCloseTo(1.08);
    expect(blessing(withTime({ Mars: 5 * 3600 - 1 }), 'Mars')).toBeCloseTo(1.06);
    expect(blessing(withTime({ Mars: 5 * 3600 }), 'Venus')).toBe(1);
  });
});

/** `state` in an untimed focus session on ♂'s habit (h2), begun at 0. */
const focused = (state: GameState): GameState => acted(state, { type: 'beginFocus', habit: 'h2', minutes: null, at: 0 });

/** The honey `state` makes over `seconds` of focus. */
const honeyOver = (state: GameState, seconds: number): number => advance(state, seconds, 'focus').honey.toNumber() - state.honey.toNumber();

/** ☉ at level 2 (2h, ×1.02): it grants no option, so nothing else changes. */
const SUN_2 = { Sun: 2 * 3600 };

/** `state` moved to a new attempt on Propylaia with soldiers past what the front can use and 400 bees: every edge of her front full, so a struck hold falls. */
const striking = (state: GameState): GameState => {
  const pastUse = acted(state, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
  return { ...pastUse, ladder: { ...pastUse.ladder, shell: 'propylaia' }, map: initialState(5).map, hive: { ...pastUse.hive, ...broodOf(400) } };
};

/** The cell the soldiers strike hardest in `state`, its strike and recovery as read, and its hold's fall over the next played second. */
const struck = (state: GameState) => {
  const [key, strike] = Object.entries(strikes(state)).sort(([, a], [, b]) => b - a)[0]!;
  const fell = state.map.cells[key]!.hold.toNumber() - advance(state, 1, 'focus').map.cells[key]!.hold.toNumber();
  return { strike, recovery: shellRecoveryOn(state, key), fell };
};

describe('each blessing acts on its one rate, and the readout agrees with play', () => {
  it('☉: the warmth lost across each held cell, divided, and no longer the honey', () => {
    const plain = habited();
    const blessed = withTime(SUN_2, habited());
    // A cell beside the Heart at level 0 passes on 0.7: 0.3 lost, ÷ 1.02 under ☉'s level 2.
    expect(warmthAt(warmth(plain), '1,0')).toBeCloseTo(0.7);
    expect(warmthAt(warmth(blessed), '1,0')).toBeCloseTo(1 - 0.3 / 1.02);
    expect(honeyRate(focused(blessed)).toNumber()).toBeCloseTo(honeyRate(focused(plain)).toNumber());
  });

  it('♀: honey from deposits, never a cell’s yield', () => {
    // A held ×4 deposit beside the Heart's ring, with bees for every post; ♀ at level 2 (1.5h, ×1.04).
    const held = crafted({ '2,0': { side: 'hive', yield: 4, hold: D(100) } }, 400);
    // Its walls full, as a cell just taken stands (#344), so no honey goes on a scaffold in the second played.
    const ground = { ...held, walls: { ...held.walls, '2,0': { wax: 300, scaffolds: 3 } } };
    const blessed = withTime({ Venus: 1.5 * 3600 }, ground);
    expect(cellHoneyRate(blessed, '2,0').toNumber() / cellHoneyRate(ground, '2,0').toNumber()).toBeCloseTo(1.04);
    expect(cellHoneyRate(blessed, HEART).toNumber()).toBeCloseTo(cellHoneyRate(ground, HEART).toNumber());
    expect(blessed.map.cells['2,0']!.yield).toBe(4);
    // Readout equals play: a step's honey is the rate read after its hatching.
    expect(honeyOver(blessed, 1)).toBeCloseTo(honeyRate(advance(blessed, 1, 'focus')).toNumber());
  });

  it('☽: her husks’ rate during a breather, divided; the hive’s rate fixed', () => {
    /** `state` in a breather banked by a 50-minute session on ♂'s habit, taken at once. */
    const breathing = (state: GameState): GameState => {
      const ended = acted(advanceTo(focused(state), 50 * 60_000), { type: 'endFocus', at: 50 * 60_000 }, { type: 'dismiss', at: 50 * 60_000 });
      return acted(ended, { type: 'takeBreather', at: 50 * 60_000 });
    };
    const plain = breathing(habited());
    // ☽ at level 2 (1.5h, ×1.04).
    const blessed = breathing(withTime({ Moon: 1.5 * 3600 }, habited()));
    expect(breatherRate(plain)).toBe(2);
    expect(breatherRate(blessed)).toBe(2);
    expect(huskPace(plain)).toBe(1);
    expect(huskPace(blessed)).toBeCloseTo(1 / 1.04);
    const played = (s: GameState): number => advance(s, 5, 'breather').hive.played - s.hive.played;
    expect(played(plain)).toBe(10);
    expect(played(blessed)).toBe(10);
    // Her clock: ten steps count down ten of hers, or 10 ÷ 1.04 under ☽.
    const counted = (s: GameState): number => s.husks.next - advance(s, 5, 'breather').husks.next;
    expect(plain.husks.next).toBeGreaterThan(11);
    expect(counted(plain)).toBeCloseTo(10);
    expect(counted(blessed)).toBeCloseTo(10 / 1.04);
    // Outside a breather ☽ changes nothing.
    expect(huskPace(focused(withTime({ Moon: 1.5 * 3600 }, habited())))).toBe(1);
  });


  it('♂: each soldier’s strike', () => {
    const plain = struck(striking(habited()));
    // ♂ at level 2 (1.5h, ×1.04).
    const blessed = struck(striking(withTime({ Mars: 1.5 * 3600 }, habited())));
    expect(blessed.strike / plain.strike).toBeCloseTo(1.04);
    expect(blessed.recovery).toBe(plain.recovery);
    expect(blessed.fell).toBeCloseTo(blessed.strike - blessed.recovery);
  });

  it('☿: the cells a step of her alarm needs, multiplied; her recovery left alone', () => {
    // Two held cells nearer her heart than the hive began: alarm 2, and under ☿ at level 5 (8h, ×1.10) the second step needs 2.2 cells.
    const start = startToHer(LILITH);
    const nearer = Object.keys(habited().map.cells).find((k) => distance(LILITH, k, LILITH_HEART) === start - 2)!;
    const ground = alsoHeld(habited(), nearer);
    expect(alarm(ground)).toBe(2);
    expect(alarm(withTime({ Mercury: 8 * 3600 }, ground))).toBe(1);
    const plain = struck(striking(habited()));
    const blessed = struck(striking(withTime({ Mercury: 1.5 * 3600 }, habited())));
    expect(blessed.recovery).toBe(plain.recovery);
  });

  it('♃: the hatching', () => {
    /** The hatching a minute, as the strength panel reads it, and the brood a played second adds, × 60. */
    const hatching = (state: GameState) => ({
      read: strengthReadout(state).kinds.find((k) => k.kind === 'brood')!.before,
      played: 3600 * (advance(state, 1, 'focus').hive.brood - state.hive.brood),
    });
    const plain = hatching(habited());
    // ♃ at level 2 (1.5h, ×1.04).
    const blessed = hatching(withTime({ Jupiter: 1.5 * 3600 }, habited()));
    expect(blessed.read / plain.read).toBeCloseTo(1.04);
    expect(blessed.played).toBeCloseTo(blessed.read);
  });
});

describe('♄’s blessing (spec 07, The tended hive)', () => {
  it('multiplies the wax each worker lays, with wax processing, and nothing else', () => {
    const plain = laying(shortOfWax());
    // ♄ at level 2 (1.5h, ×1.04).
    const blessed = laying(withTime({ Saturn: 1.5 * 3600 }, shortOfWax()));
    expect(plain.played).toBeGreaterThan(0);
    expect(blessed.read / plain.read).toBeCloseTo(1.04, 9);
    expect(blessed.played).toBeCloseTo(blessed.read, 9);
    expect([blessed.honey, blessed.strike]).toEqual([plain.honey, plain.strike]);
    expect(blessing(withTime({ Saturn: 1.5 * 3600 }), 'Saturn')).toBeCloseTo(1.04, 9);
  });
});

describe('a blessing in its own session (ADR 0022)', () => {
  it('counts each level × 1.5 during a focus session of its planet’s habit, and only then', () => {
    // ♂ at level 2 (1.5h): ×1.04 in tending and in a session on ☽'s habit (h1), ×1.06 in one on ♂'s (h2).
    const s = withTime({ Mars: 1.5 * 3600 }, habited());
    expect(blessing(s, 'Mars')).toBeCloseTo(1.04);
    expect(blessing(acted(s, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 }), 'Mars')).toBeCloseTo(1.04);
    const own = focused(s);
    expect(blessing(own, 'Mars')).toBeCloseTo(1.06);
    expect(blessing(own, 'Moon')).toBe(1);
    // Readout equals play: the strike read in the session is the strike played.
    const plain = struck(focused(striking(habited())));
    const blessed = struck(focused(striking(s)));
    expect(blessed.strike / plain.strike).toBeCloseTo(1.06);
    expect(blessed.fell).toBeCloseTo(blessed.strike - blessed.recovery);
  });
});

describe('when a blessing changes', () => {
  it('a level crossed mid-session acts from the next played second, in one call or many', () => {
    // ♂ a second short of level 2 (1.5h), in a session on its habit, so each level counts 0.03 (`own`): the first played second reaches it.
    const start = focused(striking(withTime({ Mars: 1.5 * 3600 - 1 }, habited())));
    expect(blessing(start, 'Mars')).toBeCloseTo(1.03);
    const [key, strike] = Object.entries(strikes(start)).sort(([, a], [, b]) => b - a)[0]!;
    const hold = (s: GameState): number => s.map.cells[key]!.hold.toNumber();
    const reached = advance(start, 1, 'focus');
    expect(blessing(reached, 'Mars')).toBeCloseTo(1.06);
    expect(hold(start) - hold(reached)).toBeCloseTo(strike - shellRecoveryOn(start, key));
    const next = advance(reached, 1, 'focus');
    expect(hold(reached) - hold(next)).toBeCloseTo((strike * 1.06) / 1.03 - shellRecoveryOn(start, key));
    expect(advance(start, 2, 'focus')).toEqual(next);
  });

  /** Every planet's blessing in `state`. */
  const all = (state: GameState): number[] => PLANETS.map((p) => blessing(state, p));

  it('an hour of tending changes none', () => {
    const s = withTime({ Sun: 2 * 3600, Mars: 3600, Saturn: 4 * 3600 }, habited());
    expect(all(advance(s, 3600, 'tending'))).toEqual(all(s));
  });

  it('the swarm changes none', () => {
    // Lilith fallen in a 15-minute untimed session on ♂'s habit, and with nothing scouted, swarmed by hand after; ☉ and ♂ an hour in, spread over it.
    const begun = acted({ ...unscouted(advanceTo(lastCell(), 0)), habits: habited().habits, planetTime: { Sun: 3600, Mars: 3600 } }, { type: 'beginFocus', habit: 'h2', minutes: null, at: 0 });
    const fell = acted(advanceTo(begun, 15 * 60_000), { type: 'endFocus', at: 15 * 60_000 }, { type: 'dismiss', at: 15 * 60_000 });
    const swarmed = acted(fell, { type: 'scout', shell: 'gamaliel', at: 15 * 60_000 }, { type: 'swarm', at: 15 * 60_000 });
    expect(swarmed.ladder.shell).toBe('gamaliel');
    expect(blessing(swarmed, 'Mars')).toBeCloseTo(1.02);
    expect(all(swarmed)).toEqual(all(fell));
    expect(all(advanceTo(swarmed, 15 * 60_000 + 3_600_000))).toEqual(all(swarmed));
  });
});
