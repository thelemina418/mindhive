import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, canSwarm, disclosure, generateHive, goal, grimoireEntries, hexOf, initialState, jellyGain, jellyProgress, keyOf, nextJellyHoney, reveal, SWARM, TUNING, type GameState, type Hex, type Planet } from './engine';
import { add, D, eq, gt, lt } from './num';
import { hiddenFocus, startFocus } from './focus.test-helper';
import { SANCTUM } from './sanctum.test-helper';
import { swarmsPaying } from './saturn.test-helper';

/** A first hive past ☿ and ♀, in tending: unsealed by editing public state, as the sanctum tests do. */
const pastVenus = (s: GameState = initialState()): GameState => reveal({ ...s, unsealed: ['Mercury', 'Venus'] });

const swarm = (s: GameState, at = 0) => apply(s, { type: 'swarm', at });

describe('canSwarm', () => {
  it('holds once ☿ and ♀ are unsealed, in tending, with nothing owed', () => {
    expect(canSwarm(pastVenus())).toBe(true);
  });

  it.each([
    ['before ☿ and ♀', initialState()],
    ['with only ☿', reveal({ ...initialState(), unsealed: ['Mercury'] })],
    ['outside tending', startFocus(pastVenus(), 0)],
    ['with an honesty report owed', reveal({ ...pastVenus(), honesty: { awaySeconds: 60, held: initialState().honey, tide: initialState().tide, planets: {}, dignity: {}, diverted: initialState().honey, stone: initialState().honey } })],
  ])('is false %s, and swarm returns the same state', (_, s) => {
    expect(canSwarm(s)).toBe(false);
    expect(swarm(s)).toBe(s);
  });
});

/** `state` with `cells` conquered in this hive (open, listed in `hive.conquered`) and `honey` made by it. */
function conquered(state: GameState, cells: readonly Hex[], honey: number): GameState {
  const open = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...state,
    hiveHoney: D(honey),
    hive: { ...state.hive, cells: { ...state.hive.cells, ...open }, conquered: [...state.hive.conquered, ...cells.map(keyOf)] },
  };
}

/** Five ordinary ring-1 qliphoth of the first hive (A at (1,0) is open from the start). */
const ORDINARY: readonly Hex[] = [
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

describe('jellyGain', () => {
  it('is 0 with no conquests, however much honey the hive made', () => {
    expect(eq(jellyGain(conquered(pastVenus(), [], 1e9)), 0)).toBe(true);
  });

  it('is floor((6 + 5) × 1.6) = 17 for five ordinary conquests and one sanctum with 10⁶ hive honey', () => {
    const s = conquered(pastVenus(), [...ORDINARY, SANCTUM.Mercury.cell], 1e6);
    expect(jellyGain(s).toNumber()).toBe(17);
  });

  it('counts hive honey below 1 as no honey: the conquests alone', () => {
    expect(jellyGain(conquered(pastVenus(), ORDINARY, 0.5)).toNumber()).toBe(5);
  });

  it('rounds down: five conquests with 10³ honey are 5 × 1.3 = 6.5, so 6', () => {
    expect(jellyGain(conquered(pastVenus(), ORDINARY, 1e3)).toNumber()).toBe(6);
  });

  it('counts an already-unsealed planet’s sanctum cell as a sanctum, though it is an ordinary qliphah', () => {
    const next = swarm(pastVenus());
    const cell = next.hive.sanctums.Mercury!;
    expect(next.hive.cells[cell]).toMatchObject({ kind: 'sealed', sanctum: null });
    expect(jellyGain(conquered(next, [hexOf(cell)], 0)).toNumber()).toBe(6);
  });
});

describe('jellyProgress, toward the swarm’s next whole jelly (spec 16)', () => {
  it('is 0 with no conquests', () => {
    expect(jellyProgress(conquered(pastVenus(), [], 1e9))).toBe(0);
  });

  it('is the part above the floor: five conquests with 10³ honey are 6.5, so 0.5', () => {
    expect(jellyProgress(conquered(pastVenus(), ORDINARY, 1e3))).toBeCloseTo(0.5, 9);
  });

  it('is 0.6 for 11 × 1.6 = 17.6, and 0 at a whole sum', () => {
    expect(jellyProgress(conquered(pastVenus(), [...ORDINARY, SANCTUM.Mercury.cell], 1e6))).toBeCloseTo(0.6, 9);
    expect(jellyProgress(conquered(pastVenus(), ORDINARY, 0.5))).toBe(0);
  });
});

describe('nextJellyHoney', () => {
  it('is the hive honey at which a swarm next pays one jelly more: five conquests pay 6 at 10³, 7 from 10⁴', () => {
    expect(nextJellyHoney(conquered(pastVenus(), ORDINARY, 1e3))?.toNumber()).toBeCloseTo(1e4);
  });

  it('is where the floor rises for any weight: just below it pays as now, at it one more', () => {
    const s = conquered(pastVenus(), [...ORDINARY, SANCTUM.Mercury.cell], 1e6);
    const at = nextJellyHoney(s)!;
    expect(jellyGain({ ...s, hiveHoney: at }).toNumber()).toBe(18);
    expect(jellyGain({ ...s, hiveHoney: at.mul(0.999) }).toNumber()).toBe(17);
  });

  it('is null with no conquests: no honey raises it, only a conquest', () => {
    expect(nextJellyHoney(conquered(pastVenus(), [], 1e9))).toBeNull();
  });
});

/**
 * A first hive well into play past ☿ and ♀: habits, intentions, planet time
 * and history from a real focus session, then honey, Tide, a placed Sol and
 * Conduit, conquests, absorbed qi, a target, sign levels, a crystal and jelly edited in.
 */
function played(): GameState {
  let s = pastVenus();
  s = apply(s, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  s = apply(s, { type: 'setIntention', habit: s.habits[0]!.id, minutes: 30, at: 0 });
  s = advance(startFocus(s, 0, 25), 1500, 'focus');
  s = apply(s, { type: 'endFocus', at: 1_500_000 });
  s = conquered(s, [...ORDINARY, SANCTUM.Mercury.cell], 1e6);
  s = { ...s, honey: D(5000), tide: D(40), zodiac: { Leo: 2 }, royalJelly: D(3), absorbed: { [keyOf(SANCTUM.Venus.cell)]: D(7) } };
  s = { ...s, hive: { ...s.hive, allowance: { ...s.hive.allowance, sigils: { Conduit: 1 } }, crystals: [keyOf(ORDINARY[0]!)] } };
  s = apply(s, { type: 'place', variety: 'Sol', cell: ORDINARY[0]!, at: 0 });
  s = apply(s, { type: 'placeSigil', sigil: 'Conduit', cell: ORDINARY[1]!, at: 0 });
  return apply(s, { type: 'target', cell: SANCTUM.Venus.cell, at: 0 });
}

describe('swarm', () => {
  const before = played();
  const after = swarm(before, 2_000_000);
  const fresh = initialState();

  it('starts from a hive well into play', () => {
    expect(before.hive.target).not.toBeNull();
    expect(Object.keys(before.hive.contents)).toHaveLength(2);
    expect(before.history).toHaveLength(1);
  });

  it.each(SWARM.resets.map((item) => [item.label, item] as const))('clears %s', (_, item) => {
    expect(item.part(before)).not.toEqual(item.part(fresh));
    expect(item.part(after)).toEqual(item.part(fresh));
  });

  it.each(SWARM.keeps.filter((i) => i.label !== 'Royal jelly').map((item) => [item.label, item] as const))('keeps %s', (_, item) => {
    expect(item.part(after)).toEqual(item.part(before));
  });

  it('raises royal jelly by jellyGain and the swarm count by 1', () => {
    expect(jellyGain(before).toNumber()).toBe(17);
    expect(after.royalJelly.toNumber()).toBe(3 + 17);
    expect(after.swarms).toBe(before.swarms + 1);
  });

  it('keeps every other piece of real-life progress: habits, intentions, credited time and the history so far', () => {
    expect(after.habits).toEqual(before.habits);
    expect(after.intentions).toEqual(before.intentions);
    expect(after.credited).toBe(before.credited);
    expect(after.planetTime).toEqual(before.planetTime);
    expect(after.history.slice(0, -1)).toEqual(before.history);
    expect(after.grimoire.appeared).toEqual(expect.arrayContaining([...before.grimoire.appeared]));
    expect(after.unsealed).toEqual(before.unsealed);
  });

  it('records the swarm in the history with the jelly it paid', () => {
    expect(after.history[after.history.length - 1]).toEqual({ kind: 'swarm', at: 2_000_000, jelly: D(17), swarms: 1 });
  });

  it('clears the target, absorbed qi, hive honey and the report, and stays in tending', () => {
    expect(after.hive.target).toBeNull();
    expect(after.absorbed).toEqual({});
    expect(eq(after.hiveHoney, 0)).toBe(true);
    expect(after.report).toBeNull();
    expect(after.session.mode).toBe('tending');
  });

  it('founds a hive from a seed derived from the current one, its unsealed planets’ sanctums ordinary qliphoth', () => {
    expect(after.seed).not.toBe(before.seed);
    expect(after.hive).toEqual(generateHive(after.seed, 1, ['Mercury', 'Venus']));
    // ☿ and ♀ are ordinary qliphoth now; the only sanctums are ♂'s and ♃'s, in ring 3.
    const sanctums = Object.values(after.hive.cells).flatMap((c) => (c.kind === 'sealed' && c.sanctum !== null ? [c.sanctum] : []));
    expect(sanctums.sort()).toEqual(['Jupiter', 'Mars']);
  });

  it('gives the same next hive for the same seed and actions', () => {
    expect(swarm(played(), 2_000_000)).toEqual(after);
    const other = swarm({ ...played(), seed: 99 }, 2_000_000);
    expect(other.hive).not.toEqual(after.hive);
  });

  it('chains: the second swarm founds yet another hive, scaled by swarm count', () => {
    const second = swarm(conquered(apply(after, { type: 'found', at: 2_000_000 }), [], 0), 3_000_000);
    expect(second.swarms).toBe(2);
    expect(second.seed).not.toBe(after.seed);
    expect(second.hive).toEqual(generateHive(second.seed, 2, ['Mercury', 'Venus']));
  });
});

describe('hiveHoney', () => {
  /** Sol on A, its qi reaching the Heart, so the hive makes honey. */
  const making = (): GameState => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

  it('starts at zero', () => {
    expect(eq(initialState().hiveHoney, 0)).toBe(true);
  });

  it('counts honey made in visible focus and in breathers, not what is held after spending', () => {
    let s = advance(startFocus(making(), 0, 90), 3000, 'focus');
    s = advance(s, 600, 'breather');
    expect(gt(s.honey, 0)).toBe(true);
    expect(eq(s.hiveHoney, s.honey)).toBe(true);
    const made = s.hiveHoney;
    s = apply(apply(s, { type: 'endFocus', at: 3_000_000 }), { type: 'buySign', sign: 'Leo', max: true, at: 3_000_000 });
    expect(lt(s.honey, made)).toBe(true);
    expect(eq(s.hiveHoney, made)).toBe(true);
  });

  it('counts a running breather’s honey, its released Tide included', () => {
    const tended = apply(advance(startFocus(making(), 0, 90), 3000, 'focus'), { type: 'endFocus', at: 3_000_000 });
    const s = advanceTo(advanceTo(apply({ ...tended, tide: D(50) }, { type: 'takeBreather', at: 3_000_000 }), 3_000_000), 3_060_000);
    expect(gt(s.breather!.made, 0)).toBe(true);
    expect(eq(s.hiveHoney, add(tended.hiveHoney, s.breather!.made))).toBe(true);
  });

  it('counts hidden focus only once it is answered Working', () => {
    const hidden = apply(hiddenFocus(making(), 0), { type: 'endFocus', at: 600_000 });
    expect(eq(hidden.hiveHoney, 0)).toBe(true);
    const working = apply(hidden, { type: 'answerHonesty', working: true, at: 600_000 });
    expect(gt(working.hiveHoney, 0)).toBe(true);
    expect(eq(working.hiveHoney, working.honey)).toBe(true);
    expect(eq(apply(hidden, { type: 'answerHonesty', working: false, at: 600_000 }).hiveHoney, 0)).toBe(true);
  });
});

describe('the ♄ sanctum across swarms', () => {
  const all: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  /** `played()` with `unsealed` planets and earlier swarms having paid `paid` royal jelly in all. */
  const having = (unsealed: Planet[], paid: number): GameState => ({ ...played(), unsealed, history: swarmsPaying(paid, 1) });

  it('is mapped by the swarm whose jelly brings the total paid to saturnJelly, with ♂ and ♃ unsealed', () => {
    const gain = jellyGain(having(all, 0)).toNumber();
    expect(gain).toBeGreaterThan(1);
    expect(swarm(having(all, TUNING.saturnJelly - gain - 1)).hive.sanctums.Saturn).toBeUndefined();
    expect(swarm(having(all, TUNING.saturnJelly - gain)).hive.sanctums.Saturn).toBeDefined();
  });

  it('is not mapped while ♂ or ♃ is sealed, whatever was paid', () => {
    expect(swarm(having(['Mercury', 'Venus', 'Mars'], TUNING.saturnJelly * 10)).hive.sanctums.Saturn).toBeUndefined();
  });

  it('counts jelly paid, not jelly held: spending it on the Queen row changes nothing', () => {
    const spent = { ...having(all, TUNING.saturnJelly), royalJelly: D(0) };
    expect(swarm(spent).hive.sanctums.Saturn).toBeDefined();
  });
});

describe('around a swarm', () => {
  it('discloses the swarm once ☿ and ♀ are unsealed, and royal jelly from the first swarm on', () => {
    expect(disclosure(initialState())).toHaveLength(8);
    expect(disclosure(reveal({ ...initialState(), unsealed: ['Mercury'] }))).not.toContain('swarm');
    expect(disclosure(pastVenus())).toContain('swarm');
    expect(disclosure(pastVenus())).not.toContain('jelly');
    const after = swarm(pastVenus());
    expect(disclosure(after)).toEqual(expect.arrayContaining(['swarm', 'jelly']));
  });

  it('moves the Goal past Swarm', () => {
    // Sol on B behind a Luna on A, so its route passes ☽ (spec 12).
    let s = apply(played(), { type: 'move', from: ORDINARY[0]!, to: { q: 2, r: 0 }, at: 0 });
    s = apply(s, { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 });
    expect(goal(s)).toBe('Swarm');
    expect(goal(swarm(s))).toBe('Place Sol where its qi reaches the Heart');
  });

  it('reveals the Swarm entry when swarming is first possible, and Royal jelly at the first swarm', () => {
    const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(appeared(reveal({ ...initialState(), unsealed: ['Mercury'] }))).not.toContain('Swarm');
    expect(appeared(pastVenus())).toContain('Swarm');
    expect(appeared(pastVenus())).not.toContain('Royal jelly');
    expect(appeared(swarm(pastVenus()))).toEqual(expect.arrayContaining(['Swarm', 'Royal jelly']));
  });
});
