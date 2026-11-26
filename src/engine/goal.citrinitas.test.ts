import { describe, expect, it } from 'vitest';
import { apply, generateHive, goal, GOALS, initialState, keyOf, neighbours, type GameState, type Hex, type Planet } from './engine';
import { SATURN_JELLY, swarmsPaying } from './saturn.test-helper';
import { TUNING } from './catalogue';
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

  it('names the averse shells in the order of the spheres after `Swarm`, then swarming until `abyssJelly` is paid, then `Make Spirit`', () => {
    expect(GOALS.Citrinitas.slice(2, 11).map((g) => g.text)).toEqual([
      'Swarm',
      'Conquer Gamaliel',
      'Conquer Samael',
      "Conquer A'arab Zaraq",
      'Conquer Thagirion',
      'Conquer Golachab',
      'Conquer Gamchicoth',
      `Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`,
      'Make Spirit',
    ]);
  });

  it('names the next averse shell standing, in the order of the spheres, once the shell beside the Heart is conquered', () => {
    const begun = shellOpened(solPlaced(citrinitas(4)));
    expect(goal(begun)).toBe('Conquer Gamaliel');
    expect(goal(shellsFallen(begun, ['Moon']))).toBe('Conquer Samael');
    expect(goal(shellsFallen(begun, ['Moon', 'Mercury', 'Venus']))).toBe('Conquer Thagirion');
    // Taken out of order, the Goal still names the first standing.
    expect(goal(shellsFallen(begun, ['Sun', 'Mars']))).toBe('Conquer Gamaliel');
  });

  it('moves past the shells once all six have fallen, and names none in the hive ♄ fell in or once the Abyss is crossed', () => {
    expect(goal(shellsFallen(shellOpened(laid(THREE, citrinitas(4)))))).toBe('Make Spirit');
    expect(goal(shellOpened(solPlaced(citrinitas(3))))).toBe('Swarm');
    expect(goal({ ...shellOpened(solPlaced(citrinitas(4))), abyssCrossed: true })).toBe('The Abyss is crossed');
  });

  it('asks a Citrinitas hive to swarm until the swarms have paid `abyssJelly` in all, the jelly that maps the Supernals', () => {
    const short = { ...citrinitas(4), history: swarmsPaying(TUNING.abyssJelly - 1, 3) };
    expect(goal(shellsFallen(shellOpened(laid(FOUR, short))))).toBe(`Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`);
    expect(goal(shellsFallen(shellOpened(laid(FOUR, citrinitas(4)))))).not.toContain('royal jelly');
    expect(goal({ ...short, abyssCrossed: true })).toBe('The Abyss is crossed');
  });

  it('asks a new Citrinitas hive to make Spirit once its shell is conquered, until a meeting stands in its layout', () => {
    expect(goal(shellsFallen(shellOpened(laid(THREE, citrinitas(4)))))).toBe('Make Spirit');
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
  /** A Citrinitas hive with Spirit made, its shell conquered and Sol placed: past the first four Goals. */
  const spiritMade = (s: GameState): GameState => shellsFallen(shellOpened(laid(FOUR, s)));

  it('names the Abyss after `Make Spirit`, ending with the crossing', () => {
    const after = GOALS.Citrinitas.slice(10).map((g) => g.text);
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
    expect(GOALS.Citrinitas.slice(11).map((g) => g.text)).toEqual(['Reach the Abyss', 'Light Binah', 'Light Chokmah', 'Cross the Abyss', 'The Abyss is crossed']);
  });

  it('asks to light Binah until a third of the resistance is absorbed, then Chokmah until two thirds, then to cross', () => {
    expect(goal(holding(0))).toBe('Light Binah');
    expect(goal(holding(0.33))).toBe('Light Binah');
    expect(goal(holding(0.34))).toBe('Light Chokmah');
    expect(goal(holding(0.66))).toBe('Light Chokmah');
    expect(goal(holding(0.67))).toBe('Cross the Abyss');
    expect(goal(holding(0.99))).toBe('Cross the Abyss');
  });

  it('counts every point lit once the Abyss is crossed', () => {
    for (const text of ['Light Binah', 'Light Chokmah']) {
      expect(GOALS.Citrinitas.find((g) => g.text === text)!.done({ ...citrinitas(4), abyssCrossed: true })).toBe(true);
    }
  });
});
