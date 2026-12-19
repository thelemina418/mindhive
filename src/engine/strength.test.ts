import { describe, expect, it } from 'vitest';
import { acted, habited } from './cadence.test-helper';
import { saved } from './saved.test-helper';
import {
  advance,
  advanceTo,
  apply,
  buildersNow,
  factorAt,
  hatchingNow,
  honeyRate,
  initialState,
  levelPrice,
  NO_STRENGTH,
  permits,
  shellById,
  showsStrength,
  STRENGTH_KINDS,
  strengthReadout,
  strikes,
  type GameState,
  type StrengthKind,
} from './engine';

const MIN = 60_000;

/** `NO_STRENGTH` with `kind` at `level`. */
const at = (kind: StrengthKind, level: number) => ({ ...NO_STRENGTH, levels: { ...NO_STRENGTH.levels, [kind]: level } });

/** A new game on Propylaia at its first tending, with a habit: 160 honey and nothing bought. */
const firstTending = (): GameState => acted(advanceTo(initialState(0), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });

/** A 20-minute session saved on Propylaia: workers harvesting, builders building cells up and soldiers striking her front, which on Lilith they couldn't beat (#341). */
const STRIKING = 20 * MIN;
const striking = (): GameState =>
  acted(advanceTo(acted(firstTending(), { type: 'beginFocus', habit: 'h1', minutes: 20, at: 0 }), STRIKING), { type: 'endFocus', at: STRIKING }, { type: 'dismiss', at: STRIKING });

describe('a strength level’s price (spec 05, Made exact #343)', () => {
  it('is 50 honey on Propylaia, ×1.5 a level, rounded each level: 50, 75, 113, 169, 253', () => {
    const propylaia = shellById('propylaia');
    for (const kind of STRENGTH_KINDS) expect([0, 1, 2, 3, 4].map((n) => levelPrice(propylaia, at(kind, n), kind))).toEqual([50, 75, 113, 169, 253]);
  });

  it('is 88 honey on Lilith, ×1.5 a level: 88, 132, 198, 297', () => {
    const lilith = shellById('lilith');
    for (const kind of STRENGTH_KINDS) expect([0, 1, 2, 3].map((n) => levelPrice(lilith, at(kind, n), kind))).toEqual([88, 132, 198, 297]);
  });

  it('is Lilith’s × 1.35 a place past her: Gamaliel’s first 119', () => {
    expect(levelPrice(shellById('gamaliel'), NO_STRENGTH, 'foragers')).toBe(119);
  });
});

describe('the first tending (spec 05, The tended hive)', () => {
  it('on Propylaia, with 160 honey, has a level of every kind to buy but wax processing, which she sends no husks for, and shows the panel', () => {
    const s = firstTending();
    expect(s.honey.toNumber()).toBe(160);
    for (const kind of STRENGTH_KINDS) expect(permits(s, { type: 'buyLevel', kind })).toEqual(kind === 'waxProcessing' ? { refused: true } : true);
    expect(showsStrength(s)).toBe(true);
  });
});

describe('buying levels (spec 05, Made exact #343)', () => {
  it('pays the next level’s price and raises the kind by one, the others left', () => {
    const s = firstTending();
    const bought = acted(s, { type: 'buyLevel', kind: 'craft', at: 0 });
    expect(bought.strength.levels).toEqual({ foragers: 0, craft: 1, stingers: 0, brood: 0, waxProcessing: 0 });
    expect(s.honey.sub(bought.honey).toNumber()).toBe(50);
  });

  it('buys several of one kind at once for what as many single buys cost', () => {
    const s = saved(80);
    const three = acted(s, { type: 'buyLevel', kind: 'stingers', levels: 3, at: 80 * MIN });
    const single = acted(s, ...[1, 2, 3].map(() => ({ type: 'buyLevel' as const, kind: 'stingers' as const, at: 80 * MIN })));
    expect(three.strength).toEqual(single.strength);
    expect(three.strength.levels.stingers).toBe(3);
    // 88 + 132 + 198 on Lilith.
    expect(s.honey.sub(three.honey).toNumber()).toBe(418);
    expect(three.honey.eq(single.honey)).toBe(true);
  });

  it('buys as many as the honey covers: 160 honey on Propylaia buys two, 125 honey, and 35 is left', () => {
    const bought = acted(firstTending(), { type: 'buyLevel', kind: 'foragers', levels: 'all', at: 0 });
    expect(bought.strength.levels.foragers).toBe(2);
    expect(bought.honey.toNumber()).toBe(35);
  });

  it('is refused when the honey doesn’t cover the levels asked, or a single one for all, or a count that isn’t a whole number from 1', () => {
    const s = firstTending();
    // Five on Propylaia cost 660.
    expect(permits(s, { type: 'buyLevel', kind: 'brood', levels: 5 })).toEqual({ refused: true });
    expect(apply(s, { type: 'buyLevel', kind: 'brood', levels: 5, at: 0 })).toBe(s);
    for (const levels of [0, -1, 1.5]) expect(permits(s, { type: 'buyLevel', kind: 'brood', levels })).toEqual({ refused: true });
    const spent = acted(s, { type: 'buyLevel', kind: 'brood', levels: 'all', at: 0 });
    expect(permits(spent, { type: 'buyLevel', kind: 'brood', levels: 'all' })).toEqual({ refused: true });
    expect(permits(spent, { type: 'buyLevel', kind: 'brood' })).toEqual({ refused: true });
  });

  it('waits for the end of focus and of a breather', () => {
    const rich = saved(80);
    const inFocus = acted(rich, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 80 * MIN });
    expect(permits(inFocus, { type: 'buyLevel', kind: 'stingers' })).toEqual({ waits: 'focus' });
    expect(apply(inFocus, { type: 'buyLevel', kind: 'stingers', at: 80 * MIN })).toBe(inFocus);
    const breathing = acted(rich, { type: 'takeBreather', at: 80 * MIN });
    expect(permits(breathing, { type: 'buyLevel', kind: 'stingers', levels: 'all' })).toEqual({ waits: 'breather' });
  });

  it('leaves levels, honey and the brood as they were through an hour of tending', () => {
    const s = acted(saved(80), { type: 'buyLevel', kind: 'brood', levels: 2, at: 80 * MIN });
    const later = advance(advanceTo(s, 140 * MIN), 3600, 'tending');
    expect(later.strength).toEqual(s.strength);
    expect(later.honey.eq(s.honey)).toBe(true);
    expect(later.hive).toEqual(s.hive);
  });
});

/** The four rates a level may multiply, now: the honey a second, the builders' work a second, the soldiers' strike a second and the hatching a second. */
const rates = (s: GameState) => ({
  honey: honeyRate(s).toNumber(),
  work: buildersNow(s).reduce((n, b) => n + b.rate, 0),
  strike: Object.values(strikes(s)).reduce((n, x) => n + x, 0),
  hatching: hatchingNow(s),
});

/** The rate each kind names; wax processing's, on a shell that sends husks, is `husks.test.ts`'s. */
const NAMES: Record<Exclude<StrengthKind, 'waxProcessing'>, keyof ReturnType<typeof rates>> = { foragers: 'honey', craft: 'work', stingers: 'strike', brood: 'hatching' };

describe('what a level does (spec 05, The tended hive)', () => {
  it('has every rate at work in the hive the levels are tried on', () => {
    for (const rate of Object.values(rates(striking()))) expect(rate).toBeGreaterThan(0);
  });

  for (const kind of ['foragers', 'craft', 'stingers', 'brood'] as const) {
    it(`${kind}: each level adds 5% of the base to the ${NAMES[kind]}, and changes no other rate`, () => {
      const s = striking();
      const base = rates(s);
      for (const level of [1, 2, 10]) {
        const raised = rates({ ...s, strength: at(kind, level) });
        for (const [rate, value] of Object.entries(raised)) {
          const want = rate === NAMES[kind] ? base[rate] * (1 + 0.05 * level) : base[rate as keyof typeof base];
          expect(value, `${rate} at ${kind} ${level}`).toBeCloseTo(want, 9);
        }
      }
    });
  }
});

/** `state`'s strength readout row for `kind`. */
const row = (state: GameState, kind: StrengthKind) => strengthReadout(state).kinds.find((k) => k.kind === kind)!;

describe('the strength readout (spec 05, Made exact #343)', () => {
  it('lists the four kinds in the panel’s order', () => {
    expect(strengthReadout(firstTending()).kinds.map((k) => k.name)).toEqual(['Foragers', 'Craft', 'Stingers', 'Brood']);
  });

  it('reads the next foragers level on Propylaia’s first tending: +5%, 0.6 → 0.63 honey/s, one for 50, five for 660, all the honey covers two for 125', () => {
    const next = row(firstTending(), 'foragers');
    expect(next).toMatchObject({ name: 'Foragers', level: 0, effect: 'honey', adds: 0.05, unit: 's', price: 50, affordable: true, five: 660, all: { levels: 2, price: 125 } });
    // 6 workers on ground of yield 1 at level 0: 6 × 0.1.
    expect(next.before).toBeCloseTo(0.6, 12);
    expect(next.after).toBeCloseTo(0.63, 12);
  });

  it('reads craft as the builders’ work a second, stingers as the strike a second and brood as the hatching an hour', () => {
    const s = striking();
    const r = rates(s);
    expect(row(s, 'craft')).toMatchObject({ effect: 'building', unit: 's', before: r.work });
    expect(row(s, 'stingers')).toMatchObject({ effect: 'strike', unit: 's', before: r.strike });
    expect(row(s, 'brood')).toMatchObject({ effect: 'hatching', unit: 'h' });
    expect(row(s, 'brood').before).toBeCloseTo(3600 * r.hatching, 9);
  });

  it('gives as its after what play then gives: the honey, the builders’ work and the brood of the next second, and the strike', () => {
    const s = striking();
    const one = (kind: StrengthKind) => acted(s, { type: 'buyLevel', kind, at: STRIKING }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: STRIKING });
    const second = (begun: GameState) => advanceTo(begun, STRIKING + 1000);
    const foragers = one('foragers');
    expect(second(foragers).honey.sub(foragers.honey).toNumber()).toBeCloseTo(row(s, 'foragers').after, 9);
    const craft = one('craft');
    const work = (g: GameState) => Object.values(g.levels).reduce((n, l) => n + l.work, 0);
    expect(work(second(craft)) - work(craft)).toBeCloseTo(row(s, 'craft').after, 9);
    const brood = one('brood');
    expect((second(brood).hive.brood - brood.hive.brood) * 3600).toBeCloseTo(row(s, 'brood').after, 9);
    expect(rates(one('stingers')).strike).toBeCloseTo(row(s, 'stingers').after, 9);
  });

  it('reads what a kind multiplies its rate by now and at the next level, as play multiplies it (#407): ×1.10 → ×1.15 at level 2', () => {
    expect([0, 1, 2, 10].map(factorAt)).toEqual([1, 1.05, 1.1, 1.5]);
    const s = { ...striking(), strength: at('foragers', 2) };
    const r = row(s, 'foragers');
    expect(r).toMatchObject({ level: 2, factor: factorAt(2), nextFactor: factorAt(3) });
    // The rate now and after the level stand as the factors do: the same base under both.
    expect(r.after / r.before).toBeCloseTo(r.nextFactor / r.factor, 12);
    expect(rates(s).honey).toBeCloseTo(rates(striking()).honey * r.factor, 9);
  });

  it('disables five while the honey covers fewer, and all while it covers none', () => {
    const spent = acted(firstTending(), { type: 'buyLevel', kind: 'brood', levels: 'all', at: 0 });
    expect(row(spent, 'brood')).toMatchObject({ level: 2, price: 113, affordable: false, all: { levels: 0, price: 0 } });
  });
});

describe('when strength shows (spec 05)', () => {
  it('stays once anything is bought, though the honey left covers nothing', () => {
    const spent = acted(habited(), { type: 'buyLevel', kind: 'brood', levels: 'all', at: 0 });
    expect(spent.strength.levels.brood).toBeGreaterThan(0);
    expect(showsStrength(spent)).toBe(true);
  });
});
