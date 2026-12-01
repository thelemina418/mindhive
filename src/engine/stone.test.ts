/** The Philosopher's Stone (#52): Spirit at the Heart fills it in Rubedo instead of making honey. */
import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, fillStone, grimoireEntries, hiveRates, reveal, STAGES, stoneOpen, stoneStage, stoneTotal, SWARM, TUNING, type GameState } from './engine';
import { hiddenFocus, startFocus } from './focus.test-helper';
import { GOALS } from './goal';
import { D, eq, gt, gte, mul } from './num';
import { swarmsPaying } from './saturn.test-helper';
import { afterSaturn, FOUR, laid } from './spirit.test-helper';

/** The opening hive in Rubedo: the Abyss crossed, by editing the public state. */
const rubedo = (): GameState => ({ ...afterSaturn(), abyssCrossed: true });

describe('Spirit at the Heart in Rubedo', () => {
  it('makes no honey; in Citrinitas it still does', () => {
    const citrinitas = hiveRates(laid(FOUR));
    const crossed = hiveRates(laid(FOUR, rubedo()));
    expect(gt(citrinitas.bySource['3,0']!, 0)).toBe(true);
    expect(eq(crossed.bySource['3,0']!, 0)).toBe(true);
    // Spirit still arrives (Gimel, #56, may scale it in Rubedo); only its honey is gone.
    expect(gt(crossed.spirit, 0)).toBe(true);
    expect(gt(citrinitas.honey, crossed.honey)).toBe(true);
    // Other qi at the Heart makes honey as before: the second Sol's Fire route.
    expect(eq(crossed.bySource['3,-2']!, citrinitas.bySource['3,-2']!)).toBe(true);
  });
});

/** `rubedo()` with the FOUR layout, a 25-minute focus session begun at 0. */
const focusing = (s: GameState = laid(FOUR, rubedo())): GameState => startFocus(s, 0);

describe('filling the Stone', () => {
  it('fills by the Spirit arriving at the Heart × seconds in visible focus', () => {
    const s = focusing();
    const after = advance(s, 100, 'focus');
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
    expect(eq(advance(focusing(laid(FOUR)), 100, 'focus').stone, 0)).toBe(true);
  });
});

describe('hidden focus', () => {
  /** An untimed session hidden from its start for over 30 minutes (`AWAY` s), then ended so the report is owed. */
  const AWAY = TUNING.awayStretch + 10;
  const owed = () => apply(hiddenFocus(laid(FOUR, rubedo()), 0, AWAY), { type: 'endFocus', at: AWAY * 1000 });

  it('holds the Stone’s Spirit for the report: Working fills it, Not working fills nothing', () => {
    const s = owed();
    expect(eq(s.stone, 0)).toBe(true);
    const spirit = mul(hiveRates(s).spirit, AWAY);
    expect(eq(apply(s, { type: 'answerHonesty', working: true, at: AWAY * 1000 }).stone, spirit)).toBe(true);
    expect(eq(apply(s, { type: 'answerHonesty', working: false, at: AWAY * 1000 }).stone, 0)).toBe(true);
  });

  it('takes back nothing already credited when answered Not working', () => {
    const trusted = advance(startFocus(laid(FOUR, rubedo()), 0, null), 50, 'focus');
    const hidden = advance(apply(trusted, { type: 'hide', at: 50_000 }), AWAY, 'focus');
    const ended = apply(hidden, { type: 'endFocus', at: (50 + AWAY) * 1000 });
    expect(ended.honesty).not.toBeNull();
    expect(eq(apply(ended, { type: 'answerHonesty', working: false, at: (50 + AWAY) * 1000 }).stone, trusted.stone)).toBe(true);
  });
});

describe('the stages', () => {
  const [black, white] = TUNING.stone.stages;
  /** `rubedo()` holding `stone` Spirit towards the current Stone, every stage's royal jelly paid (#63), by editing the public state. */
  const holding = (stone: number, stonesMade = 0): GameState => ({ ...rubedo(), history: swarmsPaying(Math.max(...TUNING.stone.jelly)), stone: D(stone), stonesMade });

  it('fill in turn at their sizes: Black, White, Yellow, Red', () => {
    expect(STAGES).toEqual(['Black', 'White', 'Yellow', 'Red']);
    expect(stoneStage(holding(0))).toEqual({ stage: 'Black', index: 0, share: 0 });
    expect(stoneStage(holding(black / 2))).toEqual({ stage: 'Black', index: 0, share: 0.5 });
    expect(stoneStage(holding(black))).toEqual({ stage: 'White', index: 1, share: 0 });
    expect(stoneStage(holding(black + white * 0.42)).share).toBeCloseTo(0.42);
    expect(stoneStage(holding(black + white)).stage).toBe('Yellow');
  });

  it('completes a Stone at its total, the excess carried over at the new rates', () => {
    const total = TUNING.stone.stages.reduce((a, b) => a + b, 0);
    const s = laid(FOUR, holding(total - 10));
    const rate = hiveRates(s, 'breather').spirit.toNumber() * TUNING.breather;
    // 10 s past the Stone's completion, at the rate one Stone made gives (Multiplicatio, #54).
    const after = advance(s, 10 / rate + 10, 'breather');
    expect(after.stonesMade).toBe(1);
    expect(after.stone.toNumber() / (rate * TUNING.stone.multiplier * 10)).toBeCloseTo(1, 6);
  });

  it('counts each Stone one long advance makes, as the same time in short steps does', () => {
    const s = laid(FOUR, holding(0));
    const rate = hiveRates(s, 'breather').spirit.toNumber() * TUNING.breather;
    // Long enough for three Stones: each takes `growth` times the last on the same hive.
    const seconds = ((1 + TUNING.stone.growth + TUNING.stone.growth ** 2 + 0.5) * stoneTotal(0).toNumber()) / rate;
    const once = advance(s, seconds, 'breather');
    let stepped = s;
    for (let i = 0; i < 1000; i++) stepped = advance(stepped, seconds / 1000, 'breather');
    expect(once.stonesMade).toBe(3);
    expect(stepped.stonesMade).toBe(3);
    expect(stoneStage(once).stage).toBe(stoneStage(stepped).stage);
    expect(stoneStage(once).share).toBeCloseTo(stoneStage(stepped).share, 1);
  });
});

describe('the stages wait for royal jelly (#63)', () => {
  const [black, white, yellow] = TUNING.stone.stages;
  const [, whiteJelly, yellowJelly, redJelly] = TUNING.stone.jelly;
  /** `rubedo()` holding `stone` Spirit, the swarms having paid `jelly` royal jelly in all. */
  const paid = (jelly: number, stone = 0, stonesMade = 0): GameState => ({ ...rubedo(), history: swarmsPaying(jelly), stone: D(stone), stonesMade });

  it('opens Black at the crossing, and each later stage of the first Stone once its jelly is paid', () => {
    expect(TUNING.stone.jelly[0]).toBe(0);
    expect(stoneOpen(paid(0)).toNumber()).toBe(black);
    expect(stoneOpen(paid(whiteJelly! - 1)).toNumber()).toBe(black);
    expect(stoneOpen(paid(whiteJelly!)).toNumber()).toBe(black + white!);
    expect(stoneOpen(paid(yellowJelly!)).toNumber()).toBe(black + white! + yellow!);
    expect(gte(stoneOpen(paid(redJelly!)), stoneTotal(0))).toBe(true);
  });

  it('holds the Stone full at the open stages: Spirit beyond them gathers nothing and makes no honey', () => {
    const s = laid(FOUR, paid(whiteJelly! - 1, black - 10));
    const after = advance(s, 1e6, 'breather');
    expect(after.stone.toNumber()).toBe(black);
    expect(stoneStage(after)).toEqual({ stage: 'White', index: 1, share: 0 });
    expect(eq(hiveRates(s).bySource['3,0']!, 0)).toBe(true);
    // Once White's jelly is paid, the same Spirit fills it.
    const opened = advance({ ...after, history: swarmsPaying(whiteJelly!) }, 10, 'breather');
    expect(gt(opened.stone, black)).toBe(true);
  });

  it('holds nothing once the first Stone is made: Multiplicatio’s Stones need no jelly', () => {
    expect(gte(stoneOpen(paid(0, 0, 1)), stoneTotal(1))).toBe(true);
    expect(fillStone(paid(0, 0, 1), mul(stoneTotal(1), 1.5)).stonesMade).toBe(2);
  });

  it('names the jelly on the Goal line before each stage that waits for it', () => {
    const texts = GOALS.Rubedo.map((g) => g.text);
    const at = (t: string) => texts.indexOf(t);
    expect(at(`Swarm until ${whiteJelly} royal jelly has been paid in all`)).toBe(at('Fill the Stone · White') - 1);
    expect(at(`Swarm until ${yellowJelly} royal jelly has been paid in all`)).toBe(at('Fill the Stone · Yellow') - 1);
    expect(at(`Swarm until ${redJelly} royal jelly has been paid in all`)).toBe(at('Fill the Stone · Red') - 1);
    const item = GOALS.Rubedo.find((g) => g.id === 'pay-stone-jelly-white')!;
    expect(item.done(paid(whiteJelly! - 1))).toBe(false);
    expect(item.done(paid(whiteJelly!))).toBe(true);
    expect(item.done(paid(0, 0, 1))).toBe(true);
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
    expect(texts.filter((t) => t.startsWith('Fill the Stone'))).toEqual(['Fill the Stone · Black', 'Fill the Stone · White', 'Fill the Stone · Yellow', 'Fill the Stone · Red']);
    expect(texts.at(-2)).toBe('Fill the Stone · Red');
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
