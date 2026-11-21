import { describe, expect, it } from 'vitest';
import { advance, allowedPlanets, apply, disclosure, goal, grimoireEntries, initialState, reveal, planetAllowance, readyToTend, keyOf, unsealedPlanets, type Action, type GameState, type Hex, type Planet } from './engine';
import { D } from './num';
import { startFlow } from './flow.test-helper';

/** The first hive's sanctums (FIRST_SEED), and the ring-1 cell between each and the Heart. */
const SANCTUM: Record<'Mercury' | 'Venus', { cell: Hex; inner: Hex }> = {
  Mercury: { cell: { q: 0, r: -2 }, inner: { q: 0, r: -1 } },
  Venus: { cell: { q: -2, r: 0 }, inner: { q: -1, r: 0 } },
};

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

/**
 * The first hive with the ring-1 cell inside `planet`'s sanctum already open
 * (as if conquered) and the sanctum's resistance lowered to 10, reached by
 * editing only the hive, as the paths tests do.
 */
function besideSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const at = state.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed' || at.sanctum !== planet) throw new Error(`no ${planet} sanctum at ${keyOf(cell)}`);
  return {
    ...state,
    hive: {
      ...state.hive,
      cells: { ...state.hive.cells, [keyOf(inner)]: { kind: 'open' }, [keyOf(cell)]: { ...at, resistance: D(10) } },
      conquered: [...state.hive.conquered, keyOf(inner)],
    },
  };
}

/** Sol on the inner cell, targeting `planet`'s sanctum, flowed long enough to conquer it, then ended. */
function conquerSanctum(planet: 'Mercury' | 'Venus', state: GameState = initialState()): GameState {
  const { cell, inner } = SANCTUM[planet];
  const placed = run(
    besideSanctum(planet, state),
    { type: 'place', variety: 'Sol', cell: inner, at: 0 },
    { type: 'target', cell, at: 0 },
  );
  const flowed = advance(startFlow(placed, 0, 90), 1000, 'flow');
  return run(flowed, { type: 'endFlow', at: 1_000_000 }, { type: 'remove', cell: inner, at: 0 });
}

describe('a sanctum', () => {
  it('unseals its planet when conquered', () => {
    const s = conquerSanctum('Mercury');
    expect(s.hive.cells[keyOf(SANCTUM.Mercury.cell)]).toEqual({ kind: 'open' });
    expect(s.unsealed).toEqual<Planet[]>(['Mercury']);
    expect(unsealedPlanets(s)).toEqual<Planet[]>(['Sun', 'Moon', 'Mercury']);
  });

  it('leaves nothing unsealed in a fresh game', () => {
    expect(initialState().unsealed).toEqual([]);
    expect(unsealedPlanets(initialState())).toEqual<Planet[]>(['Sun', 'Moon']);
  });
});

describe.each([
  ['Mercury', 'Hermes'],
  ['Venus', 'Aphrodite'],
] as const)('unsealing %s', (planet, variety) => {
  const unsealed = () => conquerSanctum(planet);

  it('grants allowance 1, where it had none', () => {
    expect(planetAllowance(initialState(), planet)).toBe(0);
    expect(planetAllowance(unsealed(), planet)).toBe(1);
    expect(allowedPlanets(unsealed())).toContain(planet);
  });

  it(`makes ${variety} placeable, once`, () => {
    const free: Hex = SANCTUM[planet].cell;
    const s = run(unsealed(), { type: 'place', variety, cell: free, at: 0 });
    expect(s.hive.contents[keyOf(free)]).toEqual({ kind: 'glyph', planet, variety });
    const again = run(s, { type: 'place', variety, cell: SANCTUM[planet].inner, at: 0 });
    expect(again.hive.contents[keyOf(SANCTUM[planet].inner)]).toBeUndefined();
    expect(run(initialState(), { type: 'place', variety, cell: { q: 1, r: 0 }, at: 0 }).hive.contents).toEqual({});
  });

  it(`shows ${variety} in disclosure and its allowance in Ready to tend`, () => {
    expect(disclosure(initialState())).not.toContain(variety);
    expect(disclosure(unsealed())).toContain(variety);
    // ☉ 1, ☽ 1 and the new planet's 1, nothing placed.
    expect(readyToTend(unsealed())).toBe(3);
  });

  it('lets habits be made and re-attuned to it', () => {
    const made = run(unsealed(), { type: 'createHabit', name: 'Study', planet, at: 0 });
    expect(made.habits.at(-1)).toMatchObject({ name: 'Study', planet });
    const refused = run(initialState(), { type: 'createHabit', name: 'Study', planet, at: 0 });
    expect(refused.habits).toEqual([]);
    const moved = run(made, { type: 'reattune', habit: made.habits[0]!.id, planet, at: 0 });
    expect(moved.habits.every((h) => h.planet === planet)).toBe(true);
  });

  it('adds a level of allowance for its credited planet time', () => {
    const s = run(unsealed(), { type: 'createHabit', name: 'Study', planet, at: 0 });
    const study = s.habits.find((h) => h.name === 'Study')!;
    // Level 1 needs 0.5h on the planet.
    const flowed = advance(run(s, { type: 'beginFlow', habit: study.id, minutes: 90, at: 0 }), 1800, 'flow');
    expect(flowed.planetTime[planet]).toBe(1800);
    expect(planetAllowance(flowed, planet)).toBe(2);
  });
});

describe('the session report', () => {
  const targeting = (planet: 'Mercury' | 'Venus') =>
    run(
      besideSanctum(planet),
      { type: 'place', variety: 'Sol', cell: SANCTUM[planet].inner, at: 0 },
      { type: 'target', cell: SANCTUM[planet].cell, at: 0 },
    );

  it('names the planet a session unsealed', () => {
    const ended = run(advance(startFlow(targeting('Mercury'), 0, 90), 1000, 'flow'), { type: 'endFlow', at: 1_000_000 });
    expect(ended.report).toMatchObject({ conquest: { unsealed: ['Mercury'] } });
  });

  it('names none for an ordinary conquest, or none at all', () => {
    const ordinary = run(
      initialState(),
      { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 },
      { type: 'target', cell: { q: 1, r: -1 }, at: 0 },
    );
    const ended = run(advance(startFlow(ordinary, 0, 90), 5000, 'flow'), { type: 'endFlow', at: 5_000_000 });
    expect(ended.report).toMatchObject({ conquest: { conquered: ['1,-1'], unsealed: [] } });
  });

  it('names the planet a confirmed hidden stretch unsealed, and none when it is not confirmed', () => {
    const hidden = run(startFlow(targeting('Venus'), 0, 90), { type: 'hide', at: 0 });
    const ended = run(advance(hidden, 1000, 'flow'), { type: 'endFlow', at: 1_000_000 });
    const working = run(ended, { type: 'answerHonesty', working: true, at: 1_000_000 });
    expect(working.unsealed).toEqual(['Venus']);
    expect(working.report).toMatchObject({ conquest: { unsealed: ['Venus'] } });
    const notWorking = run(ended, { type: 'answerHonesty', working: false, at: 1_000_000 });
    expect(notWorking.unsealed).toEqual([]);
  });
});

describe('the Goal', () => {
  /** Sol on B and Luna on A conquer the ring-1 qliphah beside A, which borders neither sanctum; the session then ends. */
  const shellConquered = () => {
    const puzzle = run(
      initialState(),
      { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 },
      { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 },
      { type: 'target', cell: { q: 1, r: -1 }, at: 0 },
    );
    return run(advance(startFlow(puzzle, 0, 90), 4000, 'flow'), { type: 'endFlow', at: 4_000_000 });
  };

  it('walks Reach ☿ → Unseal ☿ → Reach ♀ → Unseal ♀ → Swarm', () => {
    const shell = shellConquered();
    expect(shell.hive.conquered).toEqual(['1,-1']);
    expect(goal(shell)).toBe('Reach the ☿ sanctum');
    expect(goal(besideSanctum('Mercury', shell))).toBe('Unseal ☿');
    const mercury = conquerSanctum('Mercury', shell);
    expect(goal(mercury)).toBe('Reach the ♀ sanctum');
    expect(goal(besideSanctum('Venus', mercury))).toBe('Unseal ♀');
    expect(goal(conquerSanctum('Venus', mercury))).toBe('Swarm');
  });

  it('counts a sanctum reached when it borders the Heart', () => {
    const shell = shellConquered();
    const cell = SANCTUM.Mercury.cell;
    // The sanctum's cell moved beside the Heart, by editing only the hive.
    const at = shell.hive.cells[keyOf(cell)]!;
    const moved = { ...shell, hive: { ...shell.hive, cells: { ...shell.hive.cells, [keyOf(cell)]: { kind: 'open' as const }, '0,-1': at } } };
    expect(goal(moved)).toBe('Unseal ☿');
  });
});

describe('disclosure', () => {
  it('adds the planet panel once a planet is unsealed', () => {
    expect(disclosure(besideSanctum('Mercury'))).not.toContain('planets');
    expect(disclosure(conquerSanctum('Mercury'))).toContain('planets');
  });
});

describe('the Grimoire', () => {
  const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

  it('has Sanctum appeared from the first screen, since the first hive maps both sanctums', () => {
    expect(appeared(initialState())).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum']);
  });

  it('holds Sanctum back while no sanctum lies within the map', () => {
    const s = initialState();
    const cells = Object.fromEntries(
      Object.entries(s.hive.cells).map(([k, c]) => [k, c.kind === 'sealed' ? { ...c, sanctum: null } : c]),
    );
    const none = reveal({ ...s, hive: { ...s.hive, cells }, grimoire: { appeared: ['Heart', 'Qliphoth'], seen: [] } });
    expect(appeared(none)).not.toContain('Sanctum');
  });

  it('adds ☿ Mercury on unsealing ☿, and ♀ Venus on unsealing ♀, after ☽ Moon', () => {
    expect(appeared(besideSanctum('Mercury'))).not.toContain('Mercury');
    const mercury = conquerSanctum('Mercury');
    expect(appeared(mercury)).toContain('Mercury');
    expect(appeared(mercury)).not.toContain('Venus');
    const both = conquerSanctum('Venus', mercury);
    const list = appeared(both);
    expect(list.indexOf('Mercury')).toBeGreaterThan(list.indexOf('Moon'));
    expect(list.indexOf('Venus')).toBe(list.indexOf('Mercury') + 1);
  });
});
