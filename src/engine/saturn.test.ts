import { describe, expect, it } from 'vitest';
import { apply, canTarget, generateHive, goal, GOALS, hexOf, initialState, keyOf, neighbours, ring, type CellKey, type GameState, type Hex, type Planet } from './engine';

/** A hive of a game with ♂ and ♃ unsealed (its third, after two swarms), made by editing the public state. */
function saturnHive(): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 2, unsealed, hive: generateHive(s.seed, 2, unsealed) };
}

/**
 * `state` with a path of open cells from the Heart to a ring-3 cell beside
 * the ♄ sanctum (as if conquered), by editing only the hive.
 */
function besideSaturn(state: GameState = saturnHive()): { cell: Hex; state: GameState } {
  const cell = hexOf(state.hive.sanctums.Saturn!);
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  const two = neighbours(three).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const opened: Record<CellKey, { kind: 'open' }> = Object.fromEntries([three, two, one].map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    cell,
    state: { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...opened }, conquered: [...state.hive.conquered, ...Object.keys(opened)] } },
  };
}

describe('the ♄ sanctum', () => {
  it('cannot be targeted even when it borders an open cell', () => {
    const { cell, state } = besideSaturn();
    expect(canTarget(state, cell)).toBe(false);
    expect(apply(state, { type: 'target', cell, at: 0 }).hive.target).toBeNull();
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

  it('names reaching ♂’s sanctum, then unsealing ♂, ♃ the same, then reaching ♄’s', () => {
    expect(goal(opened(at(['Mercury', 'Venus'])))).toBe('Reach the ♂ sanctum');
    expect(goal(opened(at(['Mercury', 'Venus', 'Mars'])))).toBe('Reach the ♃ sanctum');
    expect(goal(opened(at(['Mercury', 'Venus', 'Mars', 'Jupiter'], 2)))).toBe('Reach the ♄ sanctum');
  });

  it('names unsealing a planet once its sanctum borders the hive', () => {
    const s = opened(at(['Mercury', 'Venus']));
    const mars = hexOf(s.hive.sanctums.Mars!);
    const two = neighbours(mars).find((n) => ring(n) === 2)!;
    const one = neighbours(two).find((n) => ring(n) === 1)!;
    const reached = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(two)]: { kind: 'open' as const }, [keyOf(one)]: { kind: 'open' as const } } } };
    expect(goal(reached)).toBe('Unseal ♂');
  });

  it('counts the ♄ sanctum reached once it borders an open cell, and then names Swarm', () => {
    const { state } = besideSaturn(opened(saturnHive()));
    expect(goal(state)).toBe('Swarm');
  });

  it('keeps ♂ and ♃ done in a later hive, since unsealing is permanent', () => {
    const later = opened(at(['Mercury', 'Venus', 'Mars', 'Jupiter'], 5));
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
      'Reach the ♄ sanctum',
      'Swarm',
    ]);
  });
});
