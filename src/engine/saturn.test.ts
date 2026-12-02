import { describe, expect, it } from 'vitest';
import { advance, apply, arcOf, availableVarieties, canTarget, isMapped, planetAllowance, reveal, signCost, signOpen, generateHive, goal, GOALS, hexOf, initialState, keyOf, neighbours, nextAutoTarget, ring, type Action, type GameState, type Hex, type Planet } from './engine';
import { besideSaturn, saturnHive, swarmsPaying } from './saturn.test-helper';
import { TUNING } from './catalogue';
import { D, sub } from './num';
import { startFocus } from './focus.test-helper';

describe('the ♄ sanctum', () => {
  it('can be targeted once it borders the hive, though it lies beyond the radius', () => {
    const { cell, state } = besideSaturn();
    expect(canTarget(state, cell)).toBe(true);
    expect(apply(state, { type: 'target', cell, at: 0 }).hive.target).toEqual(cell);
  });

  it('is refused while it does not border the hive', () => {
    const state = saturnHive();
    const cell = hexOf(state.hive.sanctums.Saturn!);
    expect(canTarget(state, cell)).toBe(false);
    expect(apply(state, { type: 'target', cell, at: 0 }).hive.target).toBeNull();
  });

  it('leaves ordinary cells beyond the radius untargetable, even sealed and bordering the hive', () => {
    const { cell, state } = besideSaturn();
    const three = neighbours(cell).find((n) => ring(n) === 3)!;
    const other = neighbours(three).find((n) => ring(n) === 4 && keyOf(n) !== keyOf(cell))!;
    const sealed = { kind: 'sealed', sanctum: null, resistance: D(1), lock: null } as const;
    const edited = { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, [keyOf(other)]: sealed } } };
    expect(canTarget(edited, other)).toBe(false);
  });

  it('has a resistance of the Albedo ring 3’s times ♄’s multiple, grown per swarm', () => {
    const state = saturnHive();
    const at = state.hive.cells[state.hive.sanctums.Saturn!]!;
    const { rings, sanctums } = TUNING.resistance.Albedo;
    expect(at.kind === 'sealed' && at.resistance.toNumber()).toBeCloseTo(rings[2]! * sanctums.Saturn! * TUNING.conquest.swarmFactor ** state.swarms);
  });

  it('can be the hive’s own pick after a conquest', () => {
    const { cell, state } = nearlyConquered();
    expect(nextAutoTarget(state)).toEqual(cell);
  });
});

/**
 * The ♄ sanctum reached, with Sol beside it chained to the Heart by Luna and
 * Hermes along the opened path, and all but one qi of its resistance absorbed.
 */
function nearlyConquered(): { cell: Hex; state: GameState } {
  const { cell, state } = besideSaturn();
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  const two = neighbours(three).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const placed = [
    { variety: 'Sol', cell: three },
    { variety: 'Luna', cell: two },
    { variety: 'Hermes', cell: one },
  ].reduce((s, p) => apply(s, { type: 'place', ...p, at: 0 } as Action), state);
  const at = placed.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed') throw new Error('the ♄ sanctum is not sealed');
  return { cell, state: { ...placed, absorbed: { [keyOf(cell)]: sub(at.resistance, 1) } } };
}

describe('the Saturn Grimoire entry', () => {
  it('appears when the ♄ sanctum is first mapped, before Kronos', () => {
    expect(reveal(saturnHive()).grimoire.appeared).toContain('Saturn');
    expect(reveal(saturnHive()).grimoire.appeared).not.toContain('Kronos');
  });

  it('does not appear while no hive maps it', () => {
    const s = initialState();
    expect(reveal({ ...s, swarms: 1, hive: generateHive(s.seed, 1, []) }).grimoire.appeared).not.toContain('Saturn');
  });
});

describe('conquering the ♄ sanctum', () => {
  /** The ♄ sanctum targeted, then conquered by a minute of visible focus. */
  const unsealing = (): { cell: Hex; state: GameState } => {
    const { cell, state } = nearlyConquered();
    const targeted = apply(state, { type: 'target', cell, at: 0 });
    return { cell, state: advance(startFocus(targeted, 0), 60, 'focus') };
  };

  it('unseals ♄ for good, with allowance 1 for its first variety, Kronos', () => {
    const { state } = unsealing();
    expect(state.unsealed).toContain('Saturn');
    expect(planetAllowance(state, 'Saturn')).toBe(1);
    expect(availableVarieties(state, 'Saturn')).toEqual(['Kronos']);
  });

  it('lets habits be attuned to ♄', () => {
    const { state } = unsealing();
    const made = apply(state, { type: 'createHabit', name: 'Ledger', planet: 'Saturn', at: 0 });
    expect(made.habits.at(-1)).toMatchObject({ name: 'Ledger', planet: 'Saturn' });
  });

  it('opens ♑ and ♒, each with a base cost', () => {
    const { state } = unsealing();
    for (const sign of ['Capricorn', 'Aquarius'] as const) {
      expect(signOpen(state, sign)).toBe(true);
      expect(signCost(state, sign)).not.toBeNull();
    }
  });

  it('reveals the Kronos Grimoire entry', () => {
    expect(unsealing().state.grimoire.appeared).toContain('Kronos');
  });

  it('starts Citrinitas, while the hive ♄ fell in keeps its radius and its cells, the ♄ cell open', () => {
    const { cell, state } = unsealing();
    expect(arcOf(state)).toBe('Citrinitas');
    expect(state.hive.maxRadius).toBe(3);
    expect(state.hive.cells[keyOf(cell)]).toEqual({ kind: 'open' });
    expect(isMapped(state.hive, cell)).toBe(true);
  });
});

describe('Albedo’s Goal line', () => {
  /** Albedo state edited to have the given unsealed planets and hive. */
  const at = (unsealed: Planet[], swarms = 1): GameState => {
    const s = initialState();
    return { ...s, swarms, unsealed, hive: generateHive(s.seed, swarms, unsealed) };
  };
  /** The first two Goals done: Sol routed and a ring-1 cell conquered, by editing the hive. */
  const opened = (s: GameState): GameState => {
    const A: Hex = { q: 1, r: 0 };
    const shell = neighbours({ q: 0, r: 0 }).find((n) => keyOf(n) !== keyOf(A) && s.hive.cells[keyOf(n)]?.kind === 'sealed')!;
    const placed = apply(s, { type: 'place', variety: 'Sol', cell: A, at: 0 });
    return { ...placed, hive: { ...placed.hive, cells: { ...placed.hive.cells, [keyOf(shell)]: { kind: 'open' } }, conquered: [keyOf(shell)] } };
  };

  it('opens on placing Sol, then the shell, as Nigredo’s does', () => {
    const s = at(['Mercury', 'Venus']);
    expect(goal(s)).toBe('Place Sol where its qi reaches the Heart');
    expect(goal(apply(s, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }))).toBe('Conquer the shell beside the Heart');
  });

  /** `s` with its swarms having paid `jelly` royal jelly in all. */
  const paid = (s: GameState, jelly: number): GameState => ({ ...s, history: swarmsPaying(jelly, s.swarms) });

  it('names reaching ♂’s sanctum, then unsealing ♂, ♃ the same, then swarming for the jelly, then reaching ♄’s', () => {
    expect(goal(opened(at(['Mercury', 'Venus'])))).toBe('Reach the ♂ sanctum');
    expect(goal(opened(at(['Mercury', 'Venus', 'Mars'])))).toBe('Reach the ♃ sanctum');
    const both = opened(at(['Mercury', 'Venus', 'Mars', 'Jupiter'], 2));
    expect(goal(paid(both, TUNING.saturnJelly - 1))).toBe(`Swarm until ${TUNING.saturnJelly} royal jelly has been paid in all · ${TUNING.saturnJelly - 1} / ${TUNING.saturnJelly}`);
    expect(goal(paid(both, TUNING.saturnJelly))).toBe('Reach the ♄ sanctum');
  });

  it('counts the jelly paid while ♂ or ♃ is still sealed, so the ♄ Goals wait for both', () => {
    expect(goal(paid(opened(at(['Mercury', 'Venus', 'Mars'])), TUNING.saturnJelly))).toBe('Reach the ♃ sanctum');
  });

  it('names unsealing a planet once its sanctum borders the hive', () => {
    const s = opened(at(['Mercury', 'Venus']));
    const mars = hexOf(s.hive.sanctums.Mars!);
    const two = neighbours(mars).find((n) => ring(n) === 2)!;
    const one = neighbours(two).find((n) => ring(n) === 1)!;
    const reached = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(two)]: { kind: 'open' as const }, [keyOf(one)]: { kind: 'open' as const } } } };
    expect(goal(reached)).toBe('Unseal ♂');
  });

  it('counts the ♄ sanctum reached once it borders an open cell, and then names Unseal ♄', () => {
    const { state } = besideSaturn(opened(saturnHive()));
    expect(goal(state)).toBe('Unseal ♄');
  });

  it('keeps ♂ and ♃ done in a later hive, since unsealing is permanent', () => {
    const later = paid(opened(at(['Mercury', 'Venus', 'Mars', 'Jupiter'], 5)), TUNING.saturnJelly);
    expect(goal(later)).toBe('Reach the ♄ sanctum');
  });

  it('lists the Albedo Goals in order', () => {
    expect(GOALS.Albedo.map((g) => g.text)).toEqual([
      'Place Sol where its qi reaches the Heart',
      'Conquer the shell beside the Heart',
      'Reach the ♂ sanctum',
      'Unseal ♂',
      'Reach the ♃ sanctum',
      'Unseal ♃',
      `Swarm until ${TUNING.saturnJelly} royal jelly has been paid in all`,
      'Reach the ♄ sanctum',
      'Unseal ♄',
      'Swarm',
    ]);
  });
});
