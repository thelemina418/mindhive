/** Auto-swarm (spec 08, #55): in Rubedo the hive swarms by itself once a swarm would pay the player's threshold. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, autoBuy, DIRECTIONS, disclosure, initialState, keyOf, QUEEN_ITEMS, queenCost, reveal, SWARM, TUNING, type GameState, type SessionReport } from './engine';
import { D, toNumber, type Num } from './num';
import { startFocus } from './focus.test-helper';
import { citrinitasState } from './abyss.test-helper';
import { edited } from './scenario.test-helper';

/**
 * A Rubedo game (the Abyss crossed) whose hive has conquered its six ring-1
 * cells with no hive honey, so a swarm now would pay 6 royal jelly, with
 * auto-swarm set as given.
 */
function rubedo(autoSwarm: GameState['autoSwarm'] = { on: true, threshold: D(6) }, crossed = true): GameState {
  const ring1 = DIRECTIONS.map(keyOf);
  // All six ring-1 cells counted as conquered, the opening one among them, and the swarms' jelly all spent with
  // nothing bought: no play leaves the hive so.
  return edited((s) => ({
    ...s,
    abyssCrossed: crossed,
    autoSwarm,
    royalJelly: D(0),
    hive: { ...s.hive, cells: { ...s.hive.cells, ...Object.fromEntries(ring1.map((k) => [k, { kind: 'open' } as const])) }, conquered: ring1 },
  }))(citrinitasState());
}

const at = (threshold: number | null, on = true): GameState['autoSwarm'] => ({ on, threshold: threshold === null ? null : D(threshold) });

/** `state` in a visible focus session begun at 0. */
const focusing = (state: GameState): GameState => startFocus(state, 0);

/** `state` with a 10-minute focus session hidden throughout and ended a minute past its plan, the report owed for that minute. */
const owing = (state: GameState): GameState => apply(advance(apply(startFocus(state, 0, 10), { type: 'hide', at: 0 }), 660, 'focus'), { type: 'endFocus', at: 60_000 });

const jelly = (n: Num) => toNumber(n);

describe('auto-swarm', () => {
  it('swarms at a visible session end when the jelly a swarm would pay reaches the threshold', () => {
    const before = rubedo();
    const ended = apply(focusing(before), { type: 'endFocus', at: 1 });
    expect(ended.swarms).toBe(before.swarms + 1);
    // The swarm paid 6 (some then spent on the Queen row).
    expect(ended.history.at(-1)).toMatchObject({ kind: 'swarm', jelly: D(6) });
  });

  it('does not swarm below the threshold', () => {
    const ended = apply(focusing(rubedo(at(7))), { type: 'endFocus', at: 1 });
    expect(ended.swarms).toBe(rubedo().swarms);
  });

  it('swarms at a breather ending, early or by itself', () => {
    const resting = apply({ ...rubedo(), banked: 300 }, { type: 'takeBreather', at: 0 });
    expect(resting.swarms).toBe(rubedo().swarms);
    expect(apply(resting, { type: 'endBreather', at: 1000 }).swarms).toBe(rubedo().swarms + 1);
    const byItself = advanceTo({ ...resting, clock: 0 }, 300_000);
    expect(byItself.session.mode).toBe('tending');
    expect(byItself.swarms).toBe(rubedo().swarms + 1);
  });

  it('swarms when a session runs out by itself, and never during focus', () => {
    // Overrun off: the session ends by itself at its plan.
    const s = { ...focusing(rubedo()), clock: 0, overrun: false };
    expect(advanceTo(s, 10 * 60_000).swarms).toBe(rubedo().swarms);
    const ended = advanceTo(s, 25 * 60_000);
    expect(ended.session.mode).toBe('tending');
    expect(ended.swarms).toBe(rubedo().swarms + 1);
  });

  it('with a report owed does nothing, until it is answered Working', () => {
    const owed = owing(rubedo());
    expect(owed.honesty).not.toBeNull();
    expect(owed.swarms).toBe(rubedo().swarms);
    expect(apply(owed, { type: 'answerHonesty', working: false, at: 61_000 }).swarms).toBe(rubedo().swarms);
    const working = apply(owed, { type: 'answerHonesty', working: true, at: 61_000 });
    expect(working.swarms).toBe(rubedo().swarms + 1);
  });

  it('does nothing when off, or with no threshold', () => {
    expect(apply(focusing(rubedo(at(6, false))), { type: 'endFocus', at: 1 }).swarms).toBe(rubedo().swarms);
    expect(apply(focusing(rubedo(at(null))), { type: 'endFocus', at: 1 }).swarms).toBe(rubedo().swarms);
  });

  it('does nothing before Rubedo, set or not', () => {
    const citrinitas = rubedo(at(6), false);
    expect(apply(focusing(citrinitas), { type: 'endFocus', at: 1 }).swarms).toBe(citrinitas.swarms);
  });

  it('resets and keeps what a manual swarm with the same buys does, and auto-buy runs on the new hive, keeping its starting honey while nothing laid adds honey/s (#209)', () => {
    // Starting honey level 2: each new hive opens with 400 honey.
    const before = { ...rubedo(), queen: { startingHoney: 2 } };
    const ended = apply(focusing(before), { type: 'endFocus', at: 1 });
    const swarmed = apply({ ...apply(focusing({ ...before, autoSwarm: at(6, false) }), { type: 'endFocus', at: 1 }), autoSwarm: before.autoSwarm }, { type: 'swarm', at: 1 });
    // The player buys what auto-swarm buys of the 6 paid: the two multipliers' first levels, 2 each.
    const bought = (['multiplier', 'conquest'] as const).reduce((s, item) => apply(s, { type: 'buyQueen', item, max: false, at: 1 }), swarmed);
    const manual = autoBuy(apply(bought, { type: 'found', at: 1 }));
    for (const item of [...SWARM.resets, ...SWARM.keeps]) expect(item.part(ended)).toEqual(item.part(manual));
    expect(ended.seed).toBe(manual.seed);
    expect(ended.hive).toEqual(manual.hive);
    expect(ended.elements).toEqual({});
    expect(toNumber(ended.honey)).toBeCloseTo(400);
  });

  it('passes through the bivouac, buying the Queen row and founding the next hive', () => {
    const before = { ...rubedo(), royalJelly: D(1e6) };
    const ended = apply(focusing(before), { type: 'endFocus', at: 1 });
    expect(ended.swarms).toBe(before.swarms + 1);
    expect(ended.bivouac).toBe(false);
    expect(ended.queen).not.toEqual(before.queen);
  });

  it('the costs these tests are worked from', () => {
    const costs = Object.fromEntries(QUEEN_ITEMS.map(({ item }) => [item, toNumber(queenCost({ queen: {} }, item)!)]));
    expect(costs).toEqual({ startingHoney: 5, multiplier: 2, conquest: 2, conduit: 8, kit: 5 });
    expect(toNumber(queenCost({ queen: { multiplier: 1 } }, 'multiplier')!)).toBeCloseTo(2.6);
  });

  it('buys Queen levels one at a time, the cheapest affordable first, and stops when none is', () => {
    // The swarm pays 6: the multiplier (2, first of the two 2s in the row's
    // order) leaves 4, the conquest multiplier (2) leaves 2, and the cheapest
    // next level, 2.6, is not affordable.
    const ended = apply(focusing(rubedo()), { type: 'endFocus', at: 1 });
    expect(ended.queen).toEqual({ multiplier: 1, conquest: 1 });
    expect(jelly(ended.royalJelly)).toBeCloseTo(2);
  });

  it('re-ranks after each level bought', () => {
    // Multipliers made dear (2 × 1.3^10 ≈ 27.6). With 6 held, 12 to spend:
    // starting honey (5, before the kit's 5 in the row's order) leaves 7; its
    // next level is 8, so the kit (5) is now the cheapest, leaving 2.
    const dear = { multiplier: 10, conquest: 10 };
    const ended = apply(focusing({ ...rubedo(), queen: dear, royalJelly: D(6) }), { type: 'endFocus', at: 1 });
    expect(ended.queen).toEqual({ ...dear, startingHoney: 1, kit: 1 });
    expect(jelly(ended.royalJelly)).toBeCloseTo(2);
  });

  it('skips items at their cap', () => {
    // Every item dear but the Conduit (8) and the kit, which is at its cap (5 would be cheapest).
    const queen = { multiplier: 10, conquest: 10, startingHoney: 10, kit: TUNING.queen.kit.cap! };
    const ended = apply(focusing({ ...rubedo(), queen, royalJelly: D(6) }), { type: 'endFocus', at: 1 });
    expect(ended.queen).toEqual({ ...queen, conduit: 1 });
    expect(jelly(ended.royalJelly)).toBeCloseTo(4);
  });

  it('founds the hive with the levels it bought: the new hive has them', () => {
    const queen = { multiplier: 10, conquest: 10, startingHoney: 10, kit: TUNING.queen.kit.cap! };
    const ended = apply(focusing({ ...rubedo(), queen, royalJelly: D(6) }), { type: 'endFocus', at: 1 });
    // ☿'s Conduit and the one just bought.
    expect(ended.hive.allowance.sigils.Conduit).toBe(2);
  });

  it('leaves a swarm the player takes in the bivouac', () => {
    expect(apply(rubedo(at(6)), { type: 'swarm', at: 0 }).bivouac).toBe(true);
  });

  it('records the swarm on the summary: the session’s report, with the jelly it paid', () => {
    const ended = apply(focusing(rubedo()), { type: 'endFocus', at: 1 });
    const report = ended.report as SessionReport;
    expect(report.kind).toBe('session');
    expect(jelly(report.swarmed!)).toBe(6);
    expect(ended.history.at(-1)).toMatchObject({ kind: 'swarm', swarms: rubedo().swarms + 1 });
  });

  it('records the swarm on a breather’s report too', () => {
    const resting = apply({ ...rubedo(), banked: 300 }, { type: 'takeBreather', at: 0 });
    const ended = apply(resting, { type: 'endBreather', at: 1000 });
    expect(ended.report?.kind).toBe('breather');
    expect(jelly(ended.report!.swarmed!)).toBe(6);
    // The history keeps the breather as it was: the swarm is its own entry.
    expect(ended.history.find((e) => e.kind === 'breather')).not.toHaveProperty('swarmed');
  });

  it('leaves no swarm on a report it did not make', () => {
    expect(apply(focusing(rubedo(at(7))), { type: 'endFocus', at: 1 }).report).not.toHaveProperty('swarmed');
  });
});

describe('setAutoSwarm', () => {
  it('is off with no threshold in a new game', () => {
    expect(initialState().autoSwarm).toEqual({ on: false, threshold: null });
  });

  it('sets the switch and threshold in tending, swarming nothing itself', () => {
    const s = rubedo(at(null, false));
    const set = apply(s, { type: 'setAutoSwarm', setting: { on: true, threshold: D(40) }, at: 0 });
    expect(set.autoSwarm.on).toBe(true);
    expect(jelly(set.autoSwarm.threshold!)).toBe(40);
    expect(set.swarms).toBe(s.swarms);
  });

  it('is refused outside tending', () => {
    const s = focusing(rubedo(at(null, false)));
    expect(apply(s, { type: 'setAutoSwarm', setting: { on: true, threshold: D(40) }, at: 0 })).toBe(s);
  });

  it('accepts a threshold of 0, a swarm at every credit that can swarm', () => {
    const set = apply(rubedo(at(null, false)), { type: 'setAutoSwarm', setting: { on: true, threshold: D(0) }, at: 0 });
    expect(set.autoSwarm.on).toBe(true);
    expect(jelly(set.autoSwarm.threshold!)).toBe(0);
  });

  it('refuses a threshold that is not a non-negative whole number, and turning on with none', () => {
    const s = rubedo(at(null, false));
    for (const threshold of [D(2.5), D(-3), D(-1)]) expect(apply(s, { type: 'setAutoSwarm', setting: { on: true, threshold }, at: 0 }).autoSwarm).toEqual(s.autoSwarm);
    expect(apply(s, { type: 'setAutoSwarm', setting: { on: true, threshold: null }, at: 0 }).autoSwarm).toEqual(s.autoSwarm);
  });

  it('may be turned off keeping its threshold', () => {
    const off = apply(rubedo(at(40)), { type: 'setAutoSwarm', setting: { on: false, threshold: D(40) }, at: 0 });
    expect(off.autoSwarm.on).toBe(false);
    expect(jelly(off.autoSwarm.threshold!)).toBe(40);
  });

  it('is kept across a swarm, manual or automatic', () => {
    const manual = apply(rubedo(at(40)), { type: 'swarm', at: 0 });
    expect(manual.swarms).toBe(rubedo().swarms + 1);
    expect(jelly(manual.autoSwarm.threshold!)).toBe(40);
    const auto = apply(focusing(rubedo(at(6))), { type: 'endFocus', at: 1 });
    expect(auto.autoSwarm.on).toBe(true);
    expect(jelly(auto.autoSwarm.threshold!)).toBe(6);
  });
});

describe('auto-swarm on the screen and in the Grimoire', () => {
  it('is disclosed from the crossing, and not before', () => {
    expect(disclosure(rubedo())).toContain('autoSwarm');
    expect(disclosure(rubedo(at(6), false))).not.toContain('autoSwarm');
  });

  it('brings the Grimoire’s Auto-swarm entry from the crossing', () => {
    expect(reveal(rubedo()).grimoire.appeared).toContain('Auto-swarm');
    expect(reveal(rubedo(at(6), false)).grimoire.appeared).not.toContain('Auto-swarm');
  });
});
