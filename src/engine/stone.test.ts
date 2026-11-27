/** The Philosopher's Stone (#52): Spirit at the Heart fills it in Rubedo instead of making honey. */
import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, grimoireEntries, hiveRates, reveal, STAGES, stoneStage, SWARM, TUNING, type GameState } from './engine';
import { startFlow } from './flow.test-helper';
import { GOALS } from './goal';
import { D, eq, gt, mul } from './num';
import { afterSaturn, FOUR, laid } from './spirit.test-helper';

/** The opening hive in Rubedo: the Abyss crossed, by editing the public state. */
const rubedo = (): GameState => ({ ...afterSaturn(), abyssCrossed: true });

describe('Spirit at the Heart in Rubedo', () => {
  it('makes no honey; in Citrinitas it still does', () => {
    const citrinitas = hiveRates(laid(FOUR));
    const crossed = hiveRates(laid(FOUR, rubedo()));
    expect(gt(citrinitas.bySource['3,0']!, 0)).toBe(true);
    expect(eq(crossed.bySource['3,0']!, 0)).toBe(true);
    // The same Spirit arrives; only its honey is gone.
    expect(eq(crossed.spirit, citrinitas.spirit)).toBe(true);
    expect(gt(citrinitas.honey, crossed.honey)).toBe(true);
    // Other qi at the Heart makes honey as before: the second Sol's Fire route.
    expect(eq(crossed.bySource['3,-2']!, citrinitas.bySource['3,-2']!)).toBe(true);
  });
});

/** `rubedo()` with the FOUR layout, a 25-minute flow session begun at 0. */
const flowing = (s: GameState = laid(FOUR, rubedo())): GameState => startFlow(s, 0);

describe('filling the Stone', () => {
  it('fills by the Spirit arriving at the Heart × seconds in visible flow', () => {
    const s = flowing();
    const after = advance(s, 100, 'flow');
    expect(eq(after.stone, mul(hiveRates(s).spirit, 100))).toBe(true);
    expect(after.stonesMade).toBe(0);
  });

  it('fills at ×2 in a breather, and not at all in tending', () => {
    const s = laid(FOUR, rubedo());
    expect(eq(advance(s, 100, 'breather').stone, mul(hiveRates(s, 'breather').spirit, 200))).toBe(true);
    const tended = advance(s, 100, 'tending');
    expect(eq(tended.stone, 0)).toBe(true);
    expect(eq(tended.honey, s.honey)).toBe(true);
  });

  it('fills nothing before Rubedo', () => {
    expect(eq(advance(flowing(laid(FOUR)), 100, 'flow').stone, 0)).toBe(true);
  });
});

describe('hidden flow', () => {
  /** A flow session with 100 s hidden, then ended so the report is owed. */
  const owed = () => {
    const hidden = apply(flowing(), { type: 'hide', at: 0 });
    return apply(advance(hidden, 100, 'flow'), { type: 'endFlow', at: 100_000 });
  };

  it('holds the Stone’s Spirit for the report: Working fills it, Not working fills nothing', () => {
    const s = owed();
    expect(eq(s.stone, 0)).toBe(true);
    const spirit = mul(hiveRates(s).spirit, 100);
    expect(eq(apply(s, { type: 'answerHonesty', working: true, at: 100_000 }).stone, spirit)).toBe(true);
    expect(eq(apply(s, { type: 'answerHonesty', working: false, at: 100_000 }).stone, 0)).toBe(true);
  });

  it('takes back nothing already credited when answered Not working', () => {
    const trusted = advance(flowing(), 50, 'flow');
    const hidden = advance(apply(trusted, { type: 'hide', at: 50_000 }), 100, 'flow');
    const ended = apply(hidden, { type: 'endFlow', at: 150_000 });
    expect(eq(apply(ended, { type: 'answerHonesty', working: false, at: 150_000 }).stone, trusted.stone)).toBe(true);
  });
});

describe('the stages', () => {
  const [black, white] = TUNING.stone.stages;
  /** `rubedo()` holding `stone` Spirit towards the current Stone, by editing the public state. */
  const holding = (stone: number, stonesMade = 0): GameState => ({ ...rubedo(), stone: D(stone), stonesMade });

  it('fill in turn at their sizes: Black, White, Yellow, Red', () => {
    expect(STAGES).toEqual(['Black', 'White', 'Yellow', 'Red']);
    expect(stoneStage(holding(0))).toEqual({ stage: 'Black', index: 0, share: 0 });
    expect(stoneStage(holding(black / 2))).toEqual({ stage: 'Black', index: 0, share: 0.5 });
    expect(stoneStage(holding(black))).toEqual({ stage: 'White', index: 1, share: 0 });
    expect(stoneStage(holding(black + white * 0.42)).share).toBeCloseTo(0.42);
    expect(stoneStage(holding(black + white)).stage).toBe('Yellow');
  });

  it('completes a Stone at its total, the excess carried over, and counts each Stone in one long advance', () => {
    const total = TUNING.stone.stages.reduce((a, b) => a + b, 0);
    const s = laid(FOUR, holding(total - 10));
    const rate = hiveRates(s, 'breather').spirit.toNumber() * TUNING.breather;
    // Long enough for the 10 left and two whole Stones more, and a half of Black.
    const seconds = (10 + 2 * total + black / 2) / rate;
    const after = advance(s, seconds, 'breather');
    expect(after.stonesMade).toBe(3);
    expect(stoneStage(after).stage).toBe('Black');
    expect(stoneStage(after).share).toBeCloseTo(0.5, 3);
  });
});

describe('diverted Spirit', () => {
  it('still counts against resistance in Rubedo, as in Citrinitas', () => {
    // A qliphah beside Luna (1,0), where only the meeting's Spirit and the Ares route's Fire pass.
    const targeting = (s: GameState): GameState => ({ ...s, hive: { ...s.hive, target: { q: 1, r: -1 } } });
    const citrinitas = hiveRates(targeting(laid(FOUR)));
    const crossed = hiveRates(targeting(laid(FOUR, rubedo())));
    expect(gt(crossed.diversion['1,-1']!, 0)).toBe(true);
    expect(eq(crossed.diversion['1,-1']!, citrinitas.diversion['1,-1']!)).toBe(true);
    // And the Spirit that reaches the Heart is what is left after it.
    expect(eq(crossed.spirit, citrinitas.spirit)).toBe(true);
  });
});

describe('a swarm', () => {
  it('keeps the Stone and the Stones made, and lists both under Keeps', () => {
    const s: GameState = { ...rubedo(), unsealed: ['Mercury', 'Venus', 'Saturn'], stone: D(1.2345678901234567e400), stonesMade: 2 };
    const swarmed = apply(s, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(s.swarms + 1);
    expect(eq(swarmed.stone, s.stone)).toBe(true);
    expect(swarmed.stonesMade).toBe(2);
    expect(SWARM.keeps.map((k) => k.label)).toEqual(expect.arrayContaining(['The Stone', 'Stones made']));
  });
});

describe('disclosure and the Grimoire', () => {
  it('disclose the Stone and reveal its Grimoire entry from the crossing, never before', () => {
    const before = reveal(afterSaturn());
    expect(disclosure(before)).not.toContain('stone');
    expect(grimoireEntries(before).map((e) => e.concept)).not.toContain('Stone');
    const crossed = reveal(rubedo());
    expect(disclosure(crossed)).toContain('stone');
    expect(grimoireEntries(crossed).map((e) => e.concept)).toContain('Stone');
  });
});

describe('the Goal', () => {
  const item = (id: string) => GOALS.Rubedo.find((g) => g.id === id)!;
  const [black, white] = TUNING.stone.stages;

  it('names sending Spirit in, then each stage in turn', () => {
    const texts = GOALS.Rubedo.map((g) => g.text);
    const at = texts.indexOf('Send Spirit into the Heart');
    expect(at).toBeGreaterThan(texts.indexOf('Swarm'));
    expect(texts.slice(-4)).toEqual(['Fill the Stone · Black', 'Fill the Stone · White', 'Fill the Stone · Yellow', 'Fill the Stone · Red']);
  });

  it('is past Send Spirit once Spirit reaches the Heart, and for good once any has filled the Stone', () => {
    expect(item('send-spirit').done(rubedo())).toBe(false);
    expect(item('send-spirit').done(laid(FOUR, rubedo()))).toBe(true);
    expect(item('send-spirit').done({ ...rubedo(), stone: D(1) })).toBe(true);
  });

  it('counts a stage done for good once filled, in every later hive', () => {
    const white_ = { ...rubedo(), stone: D(black + white / 2) };
    expect(item('fill-black').done(white_)).toBe(true);
    expect(item('fill-white').done(white_)).toBe(false);
    const swarmed = apply({ ...white_, unsealed: ['Mercury', 'Venus', 'Saturn'] }, { type: 'swarm', at: 0 });
    expect(item('fill-black').done(swarmed)).toBe(true);
    // Once a Stone is made, all four stay done.
    for (const id of ['fill-black', 'fill-white', 'fill-yellow', 'fill-red']) expect(item(id).done({ ...rubedo(), stonesMade: 1 })).toBe(true);
  });
});
