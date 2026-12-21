import { describe, expect, it } from 'vitest';
import {
  advance,
  advanceTo,
  bees,
  combLine,
  distance,
  hatchingNow,
  huskTakesOn,
  neighbours,
  nursesHatching,
  shellRecoveryOn,
  strikePlanOf,
  strikes,
  warmth,
  warmthAt,
  HEART,
  heartOf,
  hiveFront,
  initialState,
  permits,
  talismanReadout,
  talismansOn,
  type GameState,
  type Planet,
} from './engine';
import { acted, habited } from './cadence.test-helper';
import { broodOf, crafted, lastCell, LILITH, unscouted } from './ground.test-helper';
import { laying, shortOfWax } from './laying.test-helper';
import { placed } from './saved.test-helper';

/** `state` with `planetTime` credited: hours play could reach, spread to keep the test fast. */
const withTime = (planetTime: GameState['planetTime'], state: GameState = habited()): GameState => ({ ...state, planetTime });

/** Each planet's points, placed and in hand, as the readout gives them. */
const hand = (state: GameState, planet: Planet) => talismanReadout(state).find((t) => t.planet === planet)!;

/** The hive's cells of the front a husk may strike in `state`, nearest her heart first, then by key. */
const nearestHer = (state: GameState): string[] => {
  const heart = heartOf(LILITH);
  return hiveFront(state)
    .filter((k) => k !== HEART)
    .sort((a, b) => distance(LILITH, a, heart) - distance(LILITH, b, heart) || (a < b ? -1 : 1));
};

describe('talisman points (spec 07, Talismans)', () => {
  it('come one at a planet’s level 2, then one every 3 levels; ☉’s from all credited focus', () => {
    // ♂ level 1 (0.5h), 2 (1.5h), 4 (5h), 5 (8h), 8 (23h).
    expect(hand(withTime({ Mars: 0.5 * 3600 }), 'Mars')).toEqual({ planet: 'Mars', points: 0, placed: 0, inHand: 0, nextAt: 2 });
    expect(hand(withTime({ Mars: 1.5 * 3600 }), 'Mars').points).toBe(1);
    expect(hand(withTime({ Mars: 5 * 3600 }), 'Mars')).toEqual({ planet: 'Mars', points: 1, placed: 0, inHand: 1, nextAt: 5 });
    expect(hand(withTime({ Mars: 8 * 3600 }), 'Mars').points).toBe(2);
    expect(hand(withTime({ Mars: 23 * 3600 }), 'Mars').points).toBe(3);
    // ☉ level 2 at 2h of all focus.
    expect(hand(withTime({ Sun: 2 * 3600 }), 'Sun').points).toBe(1);
  });
});

describe('placing a talisman (spec 07, Talismans)', () => {
  const s = withTime({ Mars: 8 * 3600 });

  it('goes on a held cell in tending, with a building or without, from its planet’s points', () => {
    const placed = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 }, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    expect(talismansOn(placed.talismans, HEART).length).toBe(2);
    expect(hand(placed, 'Mars')).toMatchObject({ points: 2, placed: 2, inHand: 0 });
    expect(permits(placed, { type: 'placeTalisman', planet: 'Mars', cell: '1,0' })).toEqual({ refused: true });
  });

  it('is refused on her ground, for a planet with no point, and waits for the end of a session', () => {
    const hers = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell')!;
    expect(permits(s, { type: 'placeTalisman', planet: 'Mars', cell: hers })).toEqual({ refused: true });
    expect(permits(s, { type: 'placeTalisman', planet: 'Venus', cell: HEART })).toEqual({ refused: true });
    const focus = acted(s, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
    expect(permits(focus, { type: 'placeTalisman', planet: 'Mars', cell: HEART })).toEqual({ waits: 'focus' });
  });

  it('moves freely to another held cell, and lifts back to its planet', () => {
    const placed = acted(s, { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 });
    const moved = acted(placed, { type: 'moveTalisman', planet: 'Mars', from: HEART, to: '1,0', at: 0 });
    expect(talismansOn(moved.talismans, HEART)).toEqual([]);
    expect(talismansOn(moved.talismans, '1,0')).toEqual([{ planet: 'Mars', cell: '1,0', points: 1 }]);
    expect(permits(moved, { type: 'moveTalisman', planet: 'Mars', from: HEART, to: '1,0' })).toEqual({ refused: true });
    const lifted = acted(moved, { type: 'liftTalisman', planet: 'Mars', cell: '1,0', at: 0 });
    expect(lifted.talismans).toEqual([]);
    expect(hand(lifted, 'Mars').inHand).toBe(2);
  });
});

describe('a talisman goes back to its planet', () => {
  it('when a husk takes its cell', () => {
    const s0 = withTime({ Saturn: 8 * 3600 }, initialState(5, 'lilith'));
    const target = nearestHer(s0)[0]!;
    // Its walls emptied by hand, and none kept: the first husk finds it bare.
    const bare = { ...s0, walls: { ...s0.walls, [target]: { wax: 0, scaffolds: 0 } }, orders: { ...s0.orders, keep: 0 } };
    const s = acted(bare, { type: 'placeTalisman', planet: 'Saturn', cell: target, at: 0 }, { type: 'placeTalisman', planet: 'Saturn', cell: HEART, at: 0 });
    expect(hand(s, 'Saturn').inHand).toBe(0);
    const lost = advance(s, 240 + 2 * distance(LILITH, heartOf(LILITH), target) - 1, 'focus');
    expect(lost.map.cells[target]!.side).toBe('shell');
    expect(talismansOn(lost.talismans, target)).toEqual([]);
    expect(talismansOn(lost.talismans, HEART).length).toBe(1);
  });

  it('every one at the swarm', () => {
    const begun = acted({ ...unscouted(advanceTo(lastCell(), 0)), habits: habited().habits, planetTime: { Sun: 2 * 3600 } }, { type: 'placeTalisman', planet: 'Sun', cell: HEART, at: 0 }, { type: 'beginFocus', habit: 'h2', minutes: null, at: 0 });
    const fell = acted(advanceTo(begun, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    expect(fell.talismans.length).toBe(1);
    const swarmed = acted(fell, { type: 'scout', shell: 'gamaliel', at: 60_000 }, { type: 'swarm', at: 60_000 });
    expect(swarmed.talismans).toEqual([]);
    expect(hand(swarmed, 'Sun').inHand).toBe(1);
  });
});


/** `state` with `n` of `planet`'s talismans placed on `cell`, by real actions. */
const placing = (state: GameState, planet: Planet, cell: string, n = 1): GameState =>
  acted(state, ...Array.from({ length: n }, () => ({ type: 'placeTalisman' as const, planet, cell, at: 0 })));

/** A new Lilith attempt (seed 5) moved past what the front can use, with 400 bees: every edge of her front full. */
const striking = (state: GameState): GameState => {
  const pastUse = acted(state, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
  return { ...pastUse, hive: { ...pastUse.hive, ...broodOf(400) } };
};

describe('each planet’s 1-point talisman, on its cell and the cells beside it (spec 07, Talismans)', () => {
  it('☉: more warmth there, a step of 0.05 a talisman, stacking; none further out', () => {
    // ☉ level 5 at 15.5h of all focus: two points.
    const s = withTime({ Sun: 15.5 * 3600 });
    const one = placing(s, 'Sun', HEART);
    const two = placing(s, 'Sun', HEART, 2);
    const far = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'hive' && !neighbours(LILITH, HEART).includes(k) && k !== HEART);
    expect(warmthAt(warmth(one), HEART)).toBeCloseTo(1.05);
    expect(warmthAt(warmth(one), '1,0') / warmthAt(warmth(s), '1,0')).toBeCloseTo(1.05);
    expect(warmthAt(warmth(two), '1,0') / warmthAt(warmth(s), '1,0')).toBeCloseTo(1.1);
    if (far !== undefined) expect(warmthAt(warmth(one), far)).toBeCloseTo(warmthAt(warmth(s), far));
  });

  it('♂: each soldier there strikes harder, ×1.1, and ×1.15 in a session of ♂’s habit', () => {
    const s = striking(withTime({ Mars: 1.5 * 3600 }));
    const marked = placing(s, 'Mars', HEART);
    const area = new Set([HEART, ...neighbours(LILITH, HEART)]);
    const edges = (g: GameState) => strikePlanOf(g).front.flatMap((c) => c.edges.map((e) => ({ ...e, to: c.key })));
    const plain = edges(s);
    for (const [i, e] of edges(marked).entries()) expect(e.warmth / plain[i]!.warmth).toBeCloseTo(area.has(e.from) ? 1.1 : 1);
    const own = acted(marked, { type: 'beginFocus', habit: 'h2', minutes: null, at: 0 });
    const inArea = edges(own).find((e) => area.has(e.from))!;
    expect(inArea.warmth / plain.find((e) => e.from === inArea.from && e.to === inArea.to)!.warmth).toBeCloseTo(1.15);
    // Readout equals play: the strike read is the hold lost, less the recovery.
    const [key, strike] = Object.entries(strikes(own)).sort(([, a], [, b]) => b - a)[0]!;
    const fell = own.map.cells[key]!.hold.toNumber() - advance(own, 1, 'focus').map.cells[key]!.hold.toNumber();
    expect(fell).toBeCloseTo(strike - shellRecoveryOn(own, key));
  });

  it('☿: her cells beside it recover more slowly, ÷1.1', () => {
    const s = withTime({ Mercury: 1.5 * 3600 });
    const front = nearestHer(s)[0]!;
    const hers = neighbours(LILITH, front).find((k) => s.map.cells[k]!.side === 'shell')!;
    const away = Object.keys(s.map.cells).find((k) => s.map.cells[k]!.side === 'shell' && distance(LILITH, k, front) > 1)!;
    const marked = placing(s, 'Mercury', front);
    expect(shellRecoveryOn(s, hers) / shellRecoveryOn(marked, hers)).toBeCloseTo(1.1);
    expect(shellRecoveryOn(marked, away)).toBeCloseTo(shellRecoveryOn(s, away));
  });

  it('♃: a nursery’s nurses there hatch faster, ×1.1', () => {
    const s = acted(placed(withTime({ Jupiter: 1.5 * 3600 }), [['nursery', '1,0']]), { type: 'moveBees', caste: 'nurses', bees: 3, at: 0 });
    const marked = placing(s, 'Jupiter', '1,0');
    expect(nursesHatching(s)).toBeGreaterThan(0);
    expect(nursesHatching(marked) / nursesHatching(s)).toBeCloseTo(1.1);
    expect(3600 * (advance(marked, 1, 'focus').hive.brood - marked.hive.brood)).toBeCloseTo(3600 * hatchingNow(marked));
  });

  it('♄: workers there lay more wax, ×1.1', () => {
    // Every walled cell of a new attempt is beside the Heart: one talisman there reaches them all.
    const s = withTime({ Saturn: 1.5 * 3600 }, shortOfWax());
    const plain = laying(s);
    const marked = laying(placing(s, 'Saturn', HEART));
    expect(marked.read / plain.read).toBeCloseTo(1.1);
    expect(marked.played).toBeCloseTo(marked.read);
  });

  it('☽: her husks take less wax there during a breather, ÷1.1, and the same outside one', () => {
    const s = placing(withTime({ Moon: 1.5 * 3600 }, initialState(5, 'lilith')), 'Moon', HEART);
    const target = nearestHer(s)[0]!;
    expect(huskTakesOn(s, target)).toBe(100);
    // A breather's shape, spread by hand: no breather is banked at a new attempt's first second.
    const breathing: GameState = { ...s, session: { ...s.session, mode: 'breather' }, breather: { length: 900, elapsed: 0 } };
    expect(huskTakesOn(breathing, target)).toBeCloseTo(100 / 1.1);
    let g = breathing;
    // Half a second a step: the hive plays ×2 in a breather, so each is one of its steps.
    while (g.walls[target]!.wax === 300) g = advance(g, 0.5, 'breather');
    expect(300 - g.walls[target]!.wax).toBeCloseTo(100 / 1.1);
  });

  it('♀: raising a comb there asks a fifth fewer workers for each, never below 1', () => {
    const s = { ...crafted({ '1,0': { yield: 4 } }, 200), planetTime: { Venus: 23 * 3600 } };
    expect(combLine(s, '1,0')).toBe('Comb · level 0 · honey ×1 · next: 5 workers');
    const one = placing(s, 'Venus', HEART);
    expect(combLine(one, '1,0')).toBe('Comb · level 0 · honey ×1 · next: 4 workers');
    expect(bees(acted(one, { type: 'raiseComb', cell: '1,0', at: 0 })).total).toBe(bees(one).total - 4);
    expect(combLine(placing(s, 'Venus', HEART, 3), '1,0')).toBe('Comb · level 0 · honey ×1 · next: 2 workers');
  });
});
