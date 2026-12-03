import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { apply, arcOf, buyDecan, canSwarm, decanCost, DECANS, goal, jellyGain, stoneRate, type GameState } from '../engine/engine';
import { D, div, eq, gt, gte, pow } from '../engine/num';
import { citrinitasState } from '../engine/abyss.test-helper';
import { LEVEL_7 } from './citrinitas.test-helper';
import { openToRing4 } from './rubedo.test-helper';
import { budget } from '../test-budget';

const moveOf = (player: 'plain' | 'searching', id: string) => PLAYERS[player].find((m) => m.id === id)!;

/** Whether Spirit is filling the Stone. */
const sendsSpirit = (s: GameState): boolean => gt(stoneRate(s), 0);

/** The varieties on the hive, by cell. */
const varietiesOf = (s: GameState): string[] =>
  Object.values(s.hive.contents).flatMap((c) => (c.kind === 'glyph' ? [c.variety] : []));

describe.each(['plain', 'searching'] as const)('the %s player’s Spirit route into the Heart', (player) => {
  const route = moveOf(player, 'build-spirit-route');

  it('builds a spoke from a fixed list of cells that sends Spirit into the Heart, once that is the Goal', () => {
    const before = openToRing4();
    expect(arcOf(before)).toBe('Rubedo');
    expect(goal(before)).toBe('Send Spirit into the Heart');
    expect(sendsSpirit(before)).toBe(false);
    const after = route.tend(before, 0);
    expect(sendsSpirit(after)).toBe(true);
    expect(varietiesOf(after)).toEqual(expect.arrayContaining(['Shemesh', 'Levanah', 'Kronos', 'Hermes']));
  });

  it('keeps the route it built: a hive already sending Spirit in is left alone', () => {
    const made = route.tend(openToRing4(), 0);
    expect(route.tend(made, 0)).toBe(made);
  });

  it('carries the meeting onto more routes with Tzedek once ♃ is at level 7, so more Spirit reaches the Stone', () => {
    const plain = route.tend(openToRing4(), 0);
    const jovian = { ...plain, planetTime: { ...plain.planetTime, Jupiter: LEVEL_7 } };
    const carried = route.tend(jovian, 0);
    expect(varietiesOf(carried)).toContain('Tzedek');
    expect(stoneRate(carried).gt(stoneRate(jovian))).toBe(true);
    expect(route.tend(carried, 0)).toBe(carried);
  });

  it('acts only through apply: in focus, when apply refuses every layout change, it changes nothing', () => {
    const tending = openToRing4();
    const inFocus = apply(tending, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const focusing = apply(inFocus, { type: 'beginFocus', habit: inFocus.habits[0]!.id, minutes: 50, at: 0 });
    expect(focusing.session.mode).toBe('focus');
    expect(route.tend(focusing, 0)).toEqual(focusing);
  });

  it('builds nothing before the Goal reaches Send Spirit into the Heart: before the Abyss is crossed', () => {
    const fallen = { ...openToRing4(), abyssCrossed: false };
    expect(route.tend(fallen, 0)).toBe(fallen);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s auto-swarm', (player) => {
  const set = moveOf(player, 'set-auto-swarm');
  const stall = moveOf(player, 'swarm-on-stall');
  /** A Rubedo hive whose last swarm paid 40 royal jelly. */
  const crossed = (): GameState => {
    const s = openToRing4();
    return { ...s, history: [...s.history, { kind: 'swarm', at: 0, jelly: D(40), swarms: s.swarms }] };
  };

  it('turns auto-swarm on in Rubedo, through apply, at the jelly the last swarm paid', () => {
    const after = set.tend(crossed(), 0);
    expect(after.autoSwarm.on).toBe(true);
    expect(eq(after.autoSwarm.threshold!, 40)).toBe(true);
  });

  it('sets the threshold again at each tending to what the last swarm paid, so each hive pays what the last did', () => {
    const after = set.tend(crossed(), 0);
    expect(set.tend(after, 0)).toBe(after);
    const later = { ...after, history: [...after.history, { kind: 'swarm' as const, at: 0, jelly: D(90), swarms: after.swarms + 1 }] };
    expect(eq(set.tend(later, 0).autoSwarm.threshold!, 90)).toBe(true);
  });

  it('leaves auto-swarm alone before the Abyss is crossed', () => {
    const s = citrinitasState();
    expect(set.tend(s, 0)).toBe(s);
  });

  it('once the Abyss is crossed, swarms only a hive that conquered nothing in the whole cycle: auto-swarm swarms the rest (#63)', () => {
    const s = crossed();
    expect(canSwarm(s) && gt(jellyGain(s), 0)).toBe(true);
    expect(s.hive.conquered.length).toBeGreaterThan(0);
    // The whole cycle since conquered nothing: a hive that will never pay the threshold, swarmed by hand.
    expect(stall.tend(s, 0, s).swarms).toBe(s.swarms + 1);
    // A cycle that conquered something is left to auto-swarm, even with nothing left to target (#75's shortcut is not taken).
    const before = { ...s, hive: { ...s.hive, conquered: s.hive.conquered.slice(0, -1) } };
    expect(stall.tend(s, 0, before)).toBe(s);
    const exhausted = { ...s, hive: { ...s.hive, cells: Object.fromEntries(Object.entries(s.hive.cells).map(([k, c]) => [k, c.kind === 'sealed' ? { kind: 'open' as const } : c])) } };
    expect(stall.tend(exhausted, 0, { ...before, hive: { ...exhausted.hive, conquered: before.hive.conquered } })).toBe(exhausted);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s ♂ and ♃ habits', (player) => {
  const attune = moveOf(player, 'attune-mars-jupiter');
  const planets = (s: GameState) => s.habits.map((h) => h.planet);

  it('attunes a habit to ♂ and one to ♃ once the Abyss is crossed, through apply, and only one each', () => {
    const attuned = attune.tend(openToRing4(), 0);
    expect(planets(attuned).filter((p) => p === 'Mars')).toHaveLength(1);
    expect(planets(attuned).filter((p) => p === 'Jupiter')).toHaveLength(1);
    expect(attune.tend(attuned, 0)).toBe(attuned);
  });

  it('attunes nothing before the Abyss is crossed', () => {
    const s = citrinitasState();
    expect(attune.tend(s, 0)).toBe(s);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s decan buying with Multiplicatio’s honey', (player) => {
  const buy = moveOf(player, 'buy-decans-cheapest');
  /** Every decan revealed, holding 10^`e` honey, in tending. */
  const rich = (e: number): GameState => ({ ...openToRing4(), revealedDecans: DECANS.map((d) => d.decan), honey: pow(10, e) });
  const offered = (s: GameState) => DECANS.map((d) => ({ item: d.decan, cost: decanCost(s, d.decan) }));
  /** The rule bought one level at a time, as the move states it. */
  const oneByOne = (state: GameState): GameState => {
    let s = state;
    for (;;) {
      const cheapest = offered(s).reduce((a, o) => (o.cost.lt(a.cost) ? o : a));
      if (!gte(s.honey, cheapest.cost)) return s;
      s = buyDecan(s, cheapest.item);
    }
  };

  it('buys the same levels as one at a time, cheapest first', () => {
    const s = rich(40);
    const bought = buy.tend(s, 0);
    const slow = oneByOne(s);
    expect(bought.decans).toEqual(slow.decans);
    expect(div(bought.honey, slow.honey).toNumber()).toBeCloseTo(1, 6);
  });

  it('stays fast however much honey it holds, and leaves every next level unaffordable', () => {
    const t = performance.now();
    const bought = buy.tend(rich(900), 0);
    expect(performance.now() - t).toBeLessThan(budget(1000));
    for (const { cost } of offered(bought)) expect(gt(cost, bought.honey)).toBe(true);
    expect(gte(bought.honey, 0)).toBe(true);
  });
});
