/**
 * The Goal line (03-cadence.md): the first not-done item on the arc's fixed
 * priority list. Re-evaluated from the state alone, so undoing a condition
 * brings an earlier Goal back.
 */
import { arcOf, arcRules } from './arc';
import { TUNING, type BuiltArc } from './catalogue';
import { hexOf, keyOf, OPENING_DIRECTION, ring, type Hive, type Planet } from './hive';
import { pointLit, type SupernalPoint } from './supernals';
import { bordersHive } from './target';
import { hiveRates } from './routing';
import { spiritForms } from './meeting';
import { gte } from './num';
import { jellyPaid, type Judged } from './state';
import { fallenShells, shellName, SHELLS, standing, type ShellPlanet } from './shells';

export interface GoalItem {
  /** A stable name for the item, which its copy may change without moving. */
  readonly id: string;
  /** The Goal line's copy, naming a thing the player can see. */
  readonly text: string;
  readonly done: (state: Judged) => boolean;
}

/** Whether some Sol has a route to the Heart. */
const solReachesHeart = (state: Judged): boolean =>
  hiveRates(state).routes.some((r) => {
    const content = state.hive.contents[keyOf(r.source)];
    return r.cells !== null && content?.kind === 'glyph' && content.variety === 'Sol';
  });

/**
 * Whether a ring-1 cell, a shell beside the Heart, has been conquered, or
 * opened by the Queen row's starting kit: any open ring-1 cell but the
 * opening one.
 */
const shellConquered = (state: Judged): boolean =>
  Object.entries(state.hive.cells).some(([k, c]) => c.kind === 'open' && ring(hexOf(k)) === 1 && k !== keyOf(OPENING_DIRECTION));

/** Whether `planet` is unsealed: its sanctum conquered. */
const unsealed =
  (planet: Planet) =>
  (state: Judged): boolean =>
    state.unsealed.includes(planet);

/**
 * Whether `planet`'s sanctum is reached: its cell borders an open cell or the
 * Heart, so it can be targeted (♄'s too, though it lies beyond Albedo's
 * radius). Done for good once the planet is unsealed.
 */
export function sanctumReached(state: Pick<Judged, 'hive' | 'unsealed'>, planet: Planet): boolean {
  return (
    state.unsealed.includes(planet) ||
    Object.entries(state.hive.cells).some(([k, c]) => c.kind === 'sealed' && c.sanctum === planet && bordersHive(state.hive, hexOf(k)))
  );
}

const reached =
  (planet: Planet) =>
  (state: Judged): boolean =>
    sanctumReached(state, planet);

/** Whether the swarms have paid the royal jelly a new hive needs to map the ♄ sanctum (`saturnJelly`). */
const saturnJellyPaid = (state: Judged): boolean => gte(jellyPaid(state), TUNING.saturnJelly);

/** Whether the swarms have paid the royal jelly a new hive needs to map the Supernals sanctum (`abyssJelly`, #31). */
const abyssJellyPaid = (state: Judged): boolean => gte(jellyPaid(state), TUNING.abyssJelly);

/** Whether the hive has swarmed at least once. */
const swarmed = (state: Judged): boolean => state.swarms >= 1;

/** Nigredo's priority list. Its last item, `Swarm`, is done once the hive has swarmed. */
const NIGREDO_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { id: 'conquer-heart-shell', text: 'Conquer the shell beside the Heart', done: shellConquered },
  { id: 'reach-mercury', text: 'Reach the ☿ sanctum', done: reached('Mercury') },
  { id: 'unseal-mercury', text: 'Unseal ☿', done: unsealed('Mercury') },
  { id: 'reach-venus', text: 'Reach the ♀ sanctum', done: reached('Venus') },
  { id: 'unseal-venus', text: 'Unseal ♀', done: unsealed('Venus') },
  { id: 'swarm', text: 'Swarm', done: swarmed },
];

/**
 * Albedo's priority list (spec 06, Goal line). Unsealing is permanent, so ♂'s
 * and ♃'s items stay done in every later hive. The ♄ sanctum is mapped only
 * in a hive founded once the swarms have paid `saturnJelly` royal jelly in
 * all, so that comes before reaching it, and unsealing ♄ (spec 07) after.
 * Its last item, `Swarm`, is always done in Albedo; once ♄ is unsealed the
 * arc is Citrinitas and its own list applies.
 */
const ALBEDO_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { id: 'conquer-heart-shell', text: 'Conquer the shell beside the Heart', done: shellConquered },
  { id: 'reach-mars', text: 'Reach the ♂ sanctum', done: reached('Mars') },
  { id: 'unseal-mars', text: 'Unseal ♂', done: unsealed('Mars') },
  { id: 'reach-jupiter', text: 'Reach the ♃ sanctum', done: reached('Jupiter') },
  { id: 'unseal-jupiter', text: 'Unseal ♃', done: unsealed('Jupiter') },
  { id: 'pay-saturn-jelly', text: `Swarm until ${TUNING.saturnJelly} royal jelly has been paid in all`, done: saturnJellyPaid },
  { id: 'reach-saturn', text: 'Reach the ♄ sanctum', done: reached('Saturn') },
  { id: 'unseal-saturn', text: 'Unseal ♄', done: unsealed('Saturn') },
  { id: 'swarm', text: 'Swarm', done: swarmed },
];

/** Whether this hive was founded in Citrinitas: it reaches Citrinitas's radius. */
const citrinitasHive = (state: Judged): boolean => state.hive.maxRadius >= arcRules('Citrinitas').radius;

/** Whether Spirit flows in this hive's layout: per hive, so a new hive must make it again. */
const spiritMade = (state: Judged): boolean => spiritForms(hiveRates(state));

/** Whether the Abyss is crossed: the Supernals sanctum conquered, a permanent fact. */
const crossed = (state: Pick<Judged, 'abyssCrossed'>): boolean => !!state.abyssCrossed;

/**
 * Whether the Abyss is reached: the Supernals sanctum borders an open cell or
 * the Heart, so it can be targeted. Done for good once the Abyss is crossed.
 */
export function abyssReached(state: Pick<Judged, 'hive' | 'abyssCrossed'>): boolean {
  const site = state.hive.sanctums.Supernals;
  return crossed(state) || (!!site && state.hive.cells[site]?.kind === 'sealed' && bordersHive(state.hive, hexOf(site)));
}

/** `done`, or the Abyss crossed: once it is, every earlier Citrinitas Goal is done, in every later hive. */
const orCrossed =
  (done: GoalItem['done']) =>
  (state: Judged): boolean =>
    crossed(state) || done(state);

/** Whether ring `n` has fallen: none of its cells is sealed. */
export const ringFallen = (hive: Hive, n: number): boolean =>
  !Object.entries(hive.cells).some(([k, c]) => c.kind === 'sealed' && ring(hexOf(k)) === n);

/**
 * Whether the Goal line names ring `n` in this hive: rings 1–3 in every
 * Citrinitas hive, ring 4 only until the swarms have paid `abyssJelly`. In a
 * hive that maps the Supernals the Abyss stands in ring 4's place, and once
 * the Abyss is reached the Goal line names it, not any ring.
 */
const ringNamed = (state: Judged, n: number): boolean => !abyssReached(state) && (n < 4 || !abyssJellyPaid(state));

/** `Conquer ring n`: done once it has fallen, or where the Goal line does not name it. */
const conquerRing = (n: number): GoalItem => ({
  id: `conquer-ring-${n}`,
  text: `Conquer ring ${n}`,
  done: orCrossed((state) => ringFallen(state.hive, n) || !ringNamed(state, n)),
});

/**
 * Whether the Goal line names `planet`'s averse shell in this hive: until the
 * Abyss is reached, when it names the Supernals' points instead, ahead of any
 * shell still standing (spec 07: each point has its own Goal line).
 */
const shellNamed = (state: Judged): boolean => !abyssReached(state);

/** `Conquer <shell>`: done once it is not standing (conquered, or never laid in this hive), or where the Goal line does not name it. */
const conquerShell = (planet: ShellPlanet): GoalItem => ({
  id: `conquer-shell-${planet.toLowerCase()}`,
  text: `Conquer ${shellName(planet)}`,
  done: orCrossed((state) => !standing(state.hive, planet) || !shellNamed(state)),
});

/** Whether the Supernals' `point` is lit (supernals.ts): every point once the Abyss is crossed. */
const lit =
  (point: SupernalPoint) =>
  (state: Judged): boolean =>
    pointLit(state, point);

/**
 * Citrinitas's priority list (spec 07, Goal line): a new hive's first two
 * Goals, then `Swarm`, done once a hive has been founded in Citrinitas, then
 * rings 1–3, each averse shell in the order of the spheres (#35) and ring 4
 * (#34; ring 4 only where the Supernals are not mapped), so every hive's Goal
 * moves on as they fall, then `Make Spirit` before the Abyss, since only
 * Spirit crosses it. Once reached, the Supernals' points light in turn,
 * Binah, Chokmah, then Kether, which is the crossing (#36); from then the
 * Goal line names the next point, not any shell still standing. Once the Abyss is
 * crossed the Goal reads `The Abyss is crossed`, never done, in every hive
 * until spec 08 replaces it.
 */
const CITRINITAS_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: orCrossed(solReachesHeart) },
  { id: 'conquer-heart-shell', text: 'Conquer the shell beside the Heart', done: orCrossed(shellConquered) },
  { id: 'swarm', text: 'Swarm', done: orCrossed(citrinitasHive) },
  ...[1, 2, 3].map(conquerRing),
  ...SHELLS.map(({ planet }) => conquerShell(planet)),
  conquerRing(4),
  { id: 'pay-abyss-jelly', text: `Swarm until ${TUNING.abyssJelly} royal jelly has been paid in all`, done: orCrossed(abyssJellyPaid) },
  { id: 'make-spirit', text: 'Make Spirit', done: orCrossed(spiritMade) },
  { id: 'reach-abyss', text: 'Reach the Abyss', done: abyssReached },
  { id: 'light-binah', text: 'Light Binah', done: lit('Binah') },
  { id: 'light-chokmah', text: 'Light Chokmah', done: lit('Chokmah') },
  { id: 'cross-abyss', text: 'Cross the Abyss', done: crossed },
  { id: 'abyss-crossed', text: 'The Abyss is crossed', done: () => false },
];

/**
 * The sanctums in the order the Goal lines name them: Nigredo's ☿ and ♀,
 * then Albedo's ♂, ♃ and ♄. The pace players aim at the first still sealed.
 */
export const GOAL_SANCTUMS: readonly Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/** Each arc's priority list. */
export const GOALS: Readonly<Record<BuiltArc, readonly GoalItem[]>> = {
  Nigredo: NIGREDO_GOALS,
  Albedo: ALBEDO_GOALS,
  Citrinitas: CITRINITAS_GOALS,
};

/**
 * Whether the Goal line, in a hive founded in Citrinitas with the Abyss not
 * crossed, is past the item `id`: it and every item before it done.
 */
function goalPast(state: Judged, id: string): boolean {
  if (arcOf(state) !== 'Citrinitas' || !citrinitasHive(state) || crossed(state)) return false;
  const list = GOALS.Citrinitas;
  const at = list.findIndex((g) => g.id === id);
  return at >= 0 && list.slice(0, at + 1).every((g) => g.done(state));
}

/**
 * Whether ring `n`'s fall has moved the Goal line on in this hive, so it is a
 * milestone the player sees (GLOSSARY: Milestone; #34): ring `n` named and
 * fallen, and the Goal line past it (`goalPast`), so a ring that falls while
 * an earlier item stands counts once that one is done.
 */
export function ringFallMovedGoal(state: Judged, n: number): boolean {
  return ringNamed(state, n) && ringFallen(state.hive, n) && goalPast(state, conquerRing(n).id);
}

/**
 * Whether `planet`'s averse shell falling has moved the Goal line on in this
 * hive (#34, #35): the shell laid and conquered, named (the Abyss not yet
 * reached), and the Goal line past it. A shell taken out of order counts once
 * those before it have fallen.
 */
export function shellFallMovedGoal(state: Judged, planet: ShellPlanet): boolean {
  return fallenShells(state.hive).includes(planet) && shellNamed(state) && goalPast(state, conquerShell(planet).id);
}

/**
 * Whether the Supernals' `point` lighting has moved the Goal line on in this
 * hive (#33, #36): the point lit and the Goal line past `Light <point>`, so a
 * point that lights while an earlier item stands counts once that one is done.
 * Never once the Abyss is crossed, which lights every point at once.
 */
export function pointLitMovedGoal(state: Judged, point: Exclude<SupernalPoint, 'Kether'>): boolean {
  return pointLit(state, point) && goalPast(state, `light-${point.toLowerCase()}`);
}

/** The one Goal to show now: the first not-done item of the arc's list, or the last when all are done. */
export function goal(state: Judged): string {
  const list = GOALS[arcOf(state)];
  return (list.find((g) => !g.done(state)) ?? list[list.length - 1]!).text;
}
