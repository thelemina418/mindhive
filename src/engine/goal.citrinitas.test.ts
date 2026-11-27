import { describe, expect, it } from 'vitest';
import { apply, generateHive, goal, GOALS, hexOf, initialState, keyOf, neighbours, ring, ringFallMovedGoal, shellFallMovedGoal, type GameState, type Hex, type Planet } from './engine';
import { SATURN_JELLY, swarmsPaying } from './saturn.test-helper';
import { TUNING } from './catalogue';
import { D } from './num';
import { ABYSS_JELLY, besideSupernals, holdingSupernals } from './abyss.test-helper';
import { FOUR, laid, THREE } from './spirit.test-helper';

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const A: Hex = { q: 1, r: 0 };

/** A game with ♄ unsealed, in a hive generated after `swarms` swarms (radius 3 if ♄ fell in it, 4 if founded in Citrinitas). */
const citrinitas = (radius: 3 | 4): GameState => {
  const s = initialState();
  const hive = radius === 4 ? generateHive(s.seed, 3, ALL, ABYSS_JELLY) : generateHive(s.seed, 2, ALL.slice(0, 4), SATURN_JELLY);
  return { ...s, swarms: radius === 4 ? 3 : 2, unsealed: ALL, history: swarmsPaying(radius === 4 ? TUNING.abyssJelly : TUNING.saturnJelly, radius === 4 ? 3 : 2), hive };
};
/** `s` with the averse shells of `planets` conquered (all six by default), by editing only the hive's cells. */
const shellsFallen = (s: GameState, planets: Planet[] = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter']): GameState => ({
  ...s,
  hive: { ...s.hive, cells: { ...s.hive.cells, ...Object.fromEntries(planets.map((p) => [s.hive.shells[p as keyof typeof s.hive.shells]!, { kind: 'open' } as const])) } },
});
const solPlaced = (s: GameState): GameState => apply(s, { type: 'place', variety: 'Sol', cell: A, at: 0 });
const shellOpened = (s: GameState): GameState => {
  const shell = neighbours({ q: 0, r: 0 }).find((n) => keyOf(n) !== keyOf(A) && s.hive.cells[keyOf(n)]?.kind === 'sealed')!;
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(shell)]: { kind: 'open' } }, conquered: [keyOf(shell)] } };
};

/** `s` with every cell of rings 1 to `n` open, as if conquered, by editing only the hive. */
const ringsFallen = (s: GameState, n: number): GameState => {
  const opened = Object.fromEntries(
    Object.entries(s.hive.cells)
      .filter(([k, c]) => c.kind === 'sealed' && ring(hexOf(k)) <= n)
      .map(([k]) => [k, { kind: 'open' } as const]),
  );
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...opened }, conquered: [...s.hive.conquered, ...Object.keys(opened)] } };
};
/** A Citrinitas hive whose swarms have not yet paid `abyssJelly`: the Supernals unmapped. */
const ungated = (): GameState => {
  const s = citrinitas(4);
  return { ...s, history: swarmsPaying(TUNING.abyssJelly - 1, 3), hive: generateHive(s.seed, 3, ALL, D(TUNING.abyssJelly - 1)) };
};

describe('Citrinitas’s Goal line as the rings fall (#34)', () => {
  it('names each ring in turn after `Swarm`, and moves on as each falls', () => {
    const start = shellOpened(solPlaced(ungated()));
    expect([0, 1, 2, 3, 4].map((n) => goal(ringsFallen(start, n)))).toEqual([
      'Conquer ring 1',
      'Conquer ring 2',
      'Conquer ring 3',
      'Conquer Gamaliel',
      `Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`,
    ]);
  });

  it('names no ring in the hive ♄ fell in, which asks to swarm', () => {
    expect(goal(ringsFallen(shellOpened(solPlaced(citrinitas(3))), 1))).toBe('Swarm');
  });

  it('names rings 1–3 but not ring 4 in a hive that maps the Supernals, where the Abyss stands in its place', () => {
    const start = shellOpened(laid(THREE, citrinitas(4)));
    expect(goal(ringsFallen(start, 2))).toBe('Conquer ring 3');
    expect(goal(ringsFallen(start, 3))).toBe('Conquer Gamaliel');
    expect(goal(shellsFallen(ringsFallen(start, 3)))).toBe('Make Spirit');
  });

  it('counts a ring’s fall a milestone when it moves the Goal line on in a hive founded in Citrinitas', () => {
    const start = shellOpened(solPlaced(ungated()));
    expect(ringFallMovedGoal(start, 1)).toBe(false);
    expect(ringFallMovedGoal(ringsFallen(start, 1), 1)).toBe(true);
    expect(ringFallMovedGoal(ringsFallen(start, 1), 2)).toBe(false);
    expect([1, 2, 3, 4].map((n) => ringFallMovedGoal(ringsFallen(start, 4), n))).toEqual([true, true, true, true]);
  });

  it('does not count a ring that falls while an earlier ring still stands, until that one falls', () => {
    const start = shellOpened(solPlaced(ungated()));
    const sealed = Object.keys(start.hive.cells).find((k) => ring(hexOf(k)) === 1 && start.hive.cells[k]!.kind === 'sealed')!;
    const fallen = ringsFallen(start, 2);
    const ring1Standing = { ...fallen, hive: { ...fallen.hive, cells: { ...fallen.hive.cells, [sealed]: start.hive.cells[sealed]! } } };
    expect(goal(ring1Standing)).toBe('Conquer ring 1');
    expect(ringFallMovedGoal(ring1Standing, 2)).toBe(false);
  });

  it('counts no ring in the hive ♄ fell in, ring 4 in a hive that maps the Supernals, or any ring once the Abyss is crossed', () => {
    expect(ringFallMovedGoal(ringsFallen(shellOpened(solPlaced(citrinitas(3))), 3), 1)).toBe(false);
    const gated = ringsFallen(shellOpened(laid(THREE, citrinitas(4))), 3);
    expect([1, 2, 3, 4].map((n) => ringFallMovedGoal(gated, n))).toEqual([true, true, true, false]);
    const crossed = { ...ringsFallen(shellOpened(solPlaced(ungated())), 4), abyssCrossed: true };
    expect(ringFallMovedGoal(crossed, 1)).toBe(false);
  });

  it('counts an averse shell’s fall a milestone when it moves the Goal line on, in the order of the spheres', () => {
    const begun = ringsFallen(shellOpened(solPlaced(ungated())), 3);
    expect(shellFallMovedGoal(begun, 'Moon')).toBe(false);
    expect(shellFallMovedGoal(shellsFallen(begun, ['Moon']), 'Moon')).toBe(true);
    expect(shellFallMovedGoal(shellsFallen(begun, ['Mercury']), 'Mercury')).toBe(false);
    expect(shellFallMovedGoal(shellsFallen(begun, ['Moon', 'Mercury']), 'Mercury')).toBe(true);
    // Before ring 3 falls the Goal line still names a ring.
    expect(shellFallMovedGoal(shellsFallen(ringsFallen(shellOpened(solPlaced(ungated())), 2), ['Moon']), 'Moon')).toBe(false);
  });

  it('counts no ring that falls once the Abyss is reached, when the Goal line already names the Abyss', () => {
    const reached = shellsFallen(besideSupernals(shellOpened(laid(FOUR, citrinitas(4)))).state);
    expect(goal(reached)).toBe('Light Binah');
    expect(ringFallMovedGoal(ringsFallen(reached, 3), 3)).toBe(false);
  });
});

describe('Citrinitas’s Goal line', () => {
  it('begins with placing Sol, conquering the shell and swarming, in that order', () => {
    expect(GOALS.Citrinitas.slice(0, 3).map((g) => g.text)).toEqual([
      'Place Sol where its qi reaches the Heart',
      'Conquer the shell beside the Heart',
      'Swarm',
    ]);
  });

  it('walks a new Citrinitas hive from placing Sol to conquering the shell', () => {
    expect(goal(citrinitas(4))).toBe('Place Sol where its qi reaches the Heart');
    expect(goal(solPlaced(citrinitas(4)))).toBe('Conquer the shell beside the Heart');
  });

  it('asks the hive ♄ fell in to swarm, once Sol is placed and the shell conquered', () => {
    expect(goal(shellOpened(solPlaced(citrinitas(3))))).toBe('Swarm');
  });

  it('counts `Swarm` done once a hive has been founded in Citrinitas', () => {
    const swarm = GOALS.Citrinitas.find((g) => g.text === 'Swarm')!;
    expect(swarm.done(citrinitas(3))).toBe(false);
    expect(swarm.done(citrinitas(4))).toBe(true);
  });

  it('names rings 1–3, the averse shells in the order of the spheres, then ring 4 after `Swarm`, then swarming until `abyssJelly` is paid, then `Make Spirit`', () => {
    expect(GOALS.Citrinitas.slice(2, 15).map((g) => g.text)).toEqual([
      'Swarm',
      'Conquer ring 1',
      'Conquer ring 2',
      'Conquer ring 3',
      'Conquer Gamaliel',
      'Conquer Samael',
      "Conquer A'arab Zaraq",
      'Conquer Thagirion',
      'Conquer Golachab',
      'Conquer Gamchicoth',
      'Conquer ring 4',
      `Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`,
      'Make Spirit',
    ]);
  });

  it('names the next averse shell standing, in the order of the spheres, once the shell beside the Heart is conquered', () => {
    const begun = ringsFallen(shellOpened(solPlaced(citrinitas(4))), 3);
    expect(goal(begun)).toBe('Conquer Gamaliel');
    expect(goal(shellsFallen(begun, ['Moon']))).toBe('Conquer Samael');
    expect(goal(shellsFallen(begun, ['Moon', 'Mercury', 'Venus']))).toBe('Conquer Thagirion');
    // Taken out of order, the Goal still names the first standing.
    expect(goal(shellsFallen(begun, ['Sun', 'Mars']))).toBe('Conquer Gamaliel');
  });

  it('moves past the shells once all six have fallen, and names none in the hive ♄ fell in or once the Abyss is crossed', () => {
    expect(goal(shellsFallen(ringsFallen(shellOpened(laid(THREE, citrinitas(4))), 3)))).toBe('Make Spirit');
    expect(goal(shellOpened(solPlaced(citrinitas(3))))).toBe('Swarm');
    expect(goal({ ...shellOpened(solPlaced(citrinitas(4))), abyssCrossed: true })).toBe('The Abyss is crossed');
  });

  it('asks a Citrinitas hive to swarm until the swarms have paid `abyssJelly` in all, the jelly that maps the Supernals', () => {
    const short = { ...citrinitas(4), history: swarmsPaying(TUNING.abyssJelly - 1, 3) };
    expect(goal(shellsFallen(ringsFallen(shellOpened(laid(FOUR, short)), 4)))).toBe(`Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`);
    expect(goal(shellsFallen(ringsFallen(shellOpened(laid(FOUR, citrinitas(4))), 3)))).not.toContain('royal jelly');
    expect(goal({ ...short, abyssCrossed: true })).toBe('The Abyss is crossed');
  });

  it('asks a new Citrinitas hive to make Spirit once rings 1–3 and the shells have fallen, until a meeting stands in its layout', () => {
    expect(goal(shellsFallen(ringsFallen(shellOpened(laid(THREE, citrinitas(4))), 3)))).toBe('Make Spirit');
    const made = GOALS.Citrinitas.find((g) => g.text === 'Make Spirit')!;
    expect(made.done(laid(THREE, citrinitas(4)))).toBe(false);
    expect(made.done(laid(FOUR, citrinitas(4)))).toBe(true);
  });

  it('judges `Make Spirit` per hive: a new hive with no meeting has not made it', () => {
    const made = GOALS.Citrinitas.find((g) => g.text === 'Make Spirit')!;
    const met = laid(FOUR, citrinitas(4));
    expect(made.done({ ...met, hive: citrinitas(4).hive })).toBe(false);
  });
});

describe('Citrinitas’s Goal line at the Abyss', () => {
  /** A Citrinitas hive with Spirit made, its shell conquered, Sol placed, rings 1–3 and the averse shells fallen: past the Goals before the Abyss. */
  const spiritMade = (s: GameState): GameState => shellsFallen(ringsFallen(shellOpened(laid(FOUR, s)), 3));

  it('names the Abyss after `Make Spirit`, ending with the crossing', () => {
    const after = GOALS.Citrinitas.slice(14).map((g) => g.text);
    expect([after[0], after[1], ...after.slice(-2)]).toEqual(['Make Spirit', 'Reach the Abyss', 'Cross the Abyss', 'The Abyss is crossed']);
  });

  it('asks to reach the Abyss until the Supernals sanctum borders the hive', () => {
    expect(goal(spiritMade(citrinitas(4)))).toBe('Reach the Abyss');
    expect(goal(spiritMade(besideSupernals(citrinitas(4)).state))).not.toBe('Reach the Abyss');
  });

  it('reads `The Abyss is crossed` once it is, in every later hive', () => {
    expect(goal({ ...spiritMade(citrinitas(4)), abyssCrossed: true })).toBe('The Abyss is crossed');
    expect(goal({ ...citrinitas(4), abyssCrossed: true })).toBe('The Abyss is crossed');
    const cross = GOALS.Citrinitas.find((g) => g.text === 'Cross the Abyss')!;
    const reach = GOALS.Citrinitas.find((g) => g.text === 'Reach the Abyss')!;
    expect(cross.done({ ...citrinitas(4), abyssCrossed: true })).toBe(true);
    expect(reach.done({ ...citrinitas(4), abyssCrossed: true })).toBe(true);
  });
});

describe('Citrinitas’s Goal line through the Supernals’ points (#36)', () => {
  /** The Abyss reached with Spirit made, the Supernals sanctum holding `share` of its resistance. */
  const holding = (share: number): GameState => holdingSupernals(shellsFallen(shellOpened(laid(FOUR, besideSupernals(citrinitas(4)).state))), share);

  it('names Binah, then Chokmah, between reaching and crossing the Abyss', () => {
    expect(GOALS.Citrinitas.slice(15).map((g) => g.text)).toEqual(['Reach the Abyss', 'Light Binah', 'Light Chokmah', 'Cross the Abyss', 'The Abyss is crossed']);
  });

  it('asks to light Binah until a tenth of the resistance is absorbed, then Chokmah until three tenths, then to cross (#37)', () => {
    expect(goal(holding(0))).toBe('Light Binah');
    expect(goal(holding(0.09))).toBe('Light Binah');
    expect(goal(holding(0.11))).toBe('Light Chokmah');
    expect(goal(holding(0.29))).toBe('Light Chokmah');
    expect(goal(holding(0.31))).toBe('Cross the Abyss');
    expect(goal(holding(0.99))).toBe('Cross the Abyss');
  });

  it('names the next point once the Abyss is reached, ahead of any averse shell still standing', () => {
    const standing = (share: number): GameState => holdingSupernals(shellOpened(laid(FOUR, besideSupernals(citrinitas(4)).state)), share);
    expect(standing(0).hive.cells[standing(0).hive.shells.Moon!]!.kind).toBe('sealed');
    expect(goal(standing(0))).toBe('Light Binah');
    expect(goal(standing(0.11))).toBe('Light Chokmah');
    expect(goal(standing(0.31))).toBe('Cross the Abyss');
  });

  it('counts no averse shell that falls once the Abyss is reached, when the Goal line names a point', () => {
    const reached = shellOpened(laid(FOUR, besideSupernals(citrinitas(4)).state));
    expect(shellFallMovedGoal(shellsFallen(reached, ['Moon']), 'Moon')).toBe(false);
  });

  it('counts every point lit once the Abyss is crossed', () => {
    for (const text of ['Light Binah', 'Light Chokmah']) {
      expect(GOALS.Citrinitas.find((g) => g.text === text)!.done({ ...citrinitas(4), abyssCrossed: true })).toBe(true);
    }
  });
});
