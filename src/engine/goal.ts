/**
 * The Goal line (03-cadence.md): the first not-done item on the arc's fixed
 * priority list. Re-evaluated from the state alone, so undoing a condition
 * brings an earlier Goal back.
 */
import { arcOf, arcRules, inRubedo } from './arc';
import { TUNING, type BuiltArc } from './catalogue';
import { hexOf, HIVE_RADIUS, keyOf, neighbours, OPENING_DIRECTION, ring, type Hex, type Hive, type Planet } from './hive';
import { pointLit, type SupernalPoint } from './supernals';
import { bordersHive, isTargetable } from './target';
import { planetaryStanding } from './shells';
import { hiveRates } from './routing';
import { spiritForms } from './meeting';
import { fmtProgress, gt, gte, ZERO } from './num';
import { STAGES, stoneRate, stoneStage, type StoneFacts } from './stone';
import { jellyPaid, type Judged } from './state';
import { ROUTES_ENTRY, type Concept } from './grimoire';

export interface GoalItem {
  /** A stable name for the item, which its copy may change without moving. */
  readonly id: string;
  /** The Goal line's copy, naming a thing the player can see. */
  readonly text: string;
  /** The copy for this state, where it counts something; `text` otherwise. */
  readonly textFor?: (state: Judged) => string;
  readonly done: (state: Judged) => boolean;
  /** The Grimoire entry that explains how to do it, if any. */
  readonly hint?: Concept;
}

/** The routes to the Heart whose source is a Sol. */
const solRoutes = (state: Judged): readonly (readonly Hex[])[] =>
  hiveRates(state).routes.flatMap((r) => {
    const content = state.hive.contents[keyOf(r.source)];
    return r.cells !== null && content?.kind === 'glyph' && content.variety === 'Sol' ? [r.cells] : [];
  });

/** Whether some Sol has a route to the Heart. */
const solReachesHeart = (state: Judged): boolean => solRoutes(state).length > 0;

/**
 * Whether some Sol's route passes a Luna (spec 12): a Luna on the route
 * itself, not one that merely borders the Heart beside it.
 */
const solThroughLuna = (state: Judged): boolean =>
  solRoutes(state).some((cells) =>
    cells.some((c) => {
      const content = state.hive.contents[keyOf(c)];
      return content?.kind === 'glyph' && content.variety === 'Luna';
    }),
  );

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


/** Whether the swarms have paid the royal jelly a new hive needs to map the Supernals sanctum (`abyssJelly`, #31). */
const abyssJellyPaid = (state: Judged): boolean => gte(jellyPaid(state), TUNING.abyssJelly);

/**
 * A jelly gate's Goal item (spec 14, gates show progress): `Swarm until <n>
 * royal jelly has been paid in all`, its copy counting the jelly paid in all
 * against `n` (`· 410 / 615`), done once paid or by `also`.
 */
const jellyGate = (id: string, threshold: number, also: GoalItem['done'] = () => false): GoalItem => ({
  id,
  text: `Swarm until ${threshold} royal jelly has been paid in all`,
  textFor: (state) => `Swarm until ${threshold} royal jelly has been paid in all · ${fmtProgress(jellyPaid(state), threshold)}`,
  done: (state) => also(state) || gte(jellyPaid(state), threshold),
});

/** Whether the hive has swarmed at least once. */
const swarmed = (state: Judged): boolean => state.swarms >= 1;

/** Nigredo's priority list. Its last item, `Swarm`, is done once the hive has swarmed. */
const NIGREDO_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  // Taught in the opening (spec 12): with both glyphs beside the Heart, no route passes Luna.
  { id: 'route-through-luna', text: 'Route Sol’s qi through ☽', hint: ROUTES_ENTRY, done: solThroughLuna },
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
  jellyGate('pay-saturn-jelly', TUNING.saturnJelly),
  { id: 'reach-saturn', text: 'Reach the ♄ sanctum', done: reached('Saturn') },
  { id: 'unseal-saturn', text: 'Unseal ♄', done: unsealed('Saturn') },
  { id: 'swarm', text: 'Swarm', done: swarmed },
];

/** Whether this hive was founded in Citrinitas: it reaches Citrinitas's radius. */
const citrinitasHive = (state: Judged): boolean => state.hive.maxRadius >= arcRules('Citrinitas').radius;

/** Whether Spirit flows in this hive's layout: per hive, so a new hive must make it again. */
const spiritMade = (state: Judged): boolean => spiritForms(hiveRates(state));

/**
 * Whether the Abyss is reached: the Supernals sanctum can be targeted. It
 * borders an open cell, and the hive's six planetary shells have fallen
 * (#47). Done for good once the Abyss is crossed.
 */
export function abyssReached(state: Pick<Judged, 'hive' | 'abyssCrossed'>): boolean {
  const site = state.hive.sanctums.Supernals;
  return inRubedo(state) || (!!site && isTargetable(state.hive, hexOf(site)));
}

/** `done`, or the Abyss crossed: once it is, every earlier Citrinitas Goal is done, in every later hive. */
const orCrossed =
  (done: GoalItem['done']) =>
  (state: Judged): boolean =>
    inRubedo(state) || done(state);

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

/** Whether this hive maps the Supernals sanctum, still sealed: the hive that may cross. */
const supernalsSealed = (state: Judged): boolean => {
  const site = state.hive.sanctums.Supernals;
  return site !== undefined && state.hive.cells[site]?.kind === 'sealed';
};

/**
 * `Conquer the six planetary shells` (#47), in the hive that may cross, where
 * it takes ring 4's place: the Supernals sanctum accepts Spirit only once
 * they have fallen. Its copy counts those that stand. Done where the
 * Supernals are not sealed, and in a hive that laid no shells.
 */
const conquerPlanetaryShells: GoalItem = {
  id: 'conquer-planetary-shells',
  text: 'Conquer the six planetary shells',
  textFor: (state) => `Conquer the six planetary shells · ${planetaryStanding(state.hive)} ${planetaryStanding(state.hive) === 1 ? 'stands' : 'stand'}`,
  done: orCrossed((state) => !supernalsSealed(state) || planetaryStanding(state.hive) === 0),
};

/** Whether the Supernals' `point` is lit (supernals.ts): every point once the Abyss is crossed. */
const lit =
  (point: SupernalPoint) =>
  (state: Judged): boolean =>
    pointLit(state, point);

/**
 * Citrinitas's priority list (spec 07, Goal line): a new hive's first two
 * Goals, then `Swarm`, done once a hive has been founded in Citrinitas, then
 * rings 1–4 (#34; ring 4 only where the Supernals are not mapped), so every
 * hive's Goal moves on as they fall, then `Make Spirit` before the Abyss,
 * since only Spirit crosses it. No averse shell is named (#44): they fall in
 * whatever order the hive reaches them, and the rings lead to them. In the
 * hive that may cross, one line counts the planetary shells standing, which
 * gate the Abyss (#47). Once the Abyss is reached, the Supernals' points light in turn, Binah, Chokmah,
 * then Kether, which is the crossing (#36). Once the Abyss is
 * crossed the Goal reads `The Abyss is crossed`, never done, in every hive
 * until spec 08 replaces it.
 */
const CITRINITAS_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: orCrossed(solReachesHeart) },
  { id: 'conquer-heart-shell', text: 'Conquer the shell beside the Heart', done: orCrossed(shellConquered) },
  { id: 'swarm', text: 'Swarm', done: orCrossed(citrinitasHive) },
  ...[1, 2, 3].map(conquerRing),
  conquerRing(4),
  conquerPlanetaryShells,
  jellyGate('pay-abyss-jelly', TUNING.abyssJelly, inRubedo),
  { id: 'make-spirit', text: 'Make Spirit', done: orCrossed(spiritMade) },
  { id: 'reach-abyss', text: 'Reach the Abyss', done: abyssReached },
  { id: 'light-binah', text: 'Light Binah', done: lit('Binah') },
  { id: 'light-chokmah', text: 'Light Chokmah', done: lit('Chokmah') },
  { id: 'cross-abyss', text: 'Cross the Abyss', done: inRubedo },
  { id: 'abyss-crossed', text: 'The Abyss is crossed', done: () => false },
];

/**
 * Whether this hive was founded in Rubedo, once the Abyss was crossed: its
 * Supernals cell was laid open, so it is not among the hive's conquests (in
 * the hive the Abyss fell in, it is).
 */
export function rubedoHive(state: Pick<Judged, 'hive' | 'abyssCrossed'>): boolean {
  const site = state.hive.sanctums.Supernals;
  return inRubedo(state) && !!site && state.hive.cells[site]?.kind === 'open' && !state.hive.conquered.includes(site);
}

/** The Stone's progress in `state`, none for a state that holds none. */
const stoneOf = (state: Judged): StoneFacts => ({ stone: state.stone ?? ZERO, stonesMade: state.stonesMade ?? 0 });

/**
 * Whether Spirit is sent into the Heart (#52): arriving there in this hive,
 * or any already gathered towards the Stone, so it stays done for good.
 */
const spiritSent = (state: Judged): boolean => gt(stoneRate(state), 0) || gt(stoneOf(state).stone, 0) || stoneOf(state).stonesMade > 0;

/** Whether stage `index` of the first Stone is filled (#52): read from the kept Stone, so done in every later hive. */
const stageFilled =
  (index: number) =>
  (state: Judged): boolean =>
    stoneOf(state).stonesMade > 0 || stoneStage(stoneOf(state)).index > index;

/**
 * Whether ring 5 is reached (#51): one of its qliphoth, within the hive's
 * radius, can be targeted from the hive grown out of the Heart, that is it
 * borders an open cell other than the Supernals cell, which a Rubedo hive
 * lays open on ring 5 from the start. Per hive; never in the hive the Abyss
 * fell in, whose radius is 4.
 */
function ring5Reached({ hive }: Pick<Judged, 'hive'>): boolean {
  const grown = (n: Hex) => keyOf(n) !== hive.sanctums.Supernals && hive.cells[keyOf(n)]?.kind === 'open';
  return Object.keys(hive.cells).some((k) => {
    const c = hexOf(k);
    return ring(c) === HIVE_RADIUS && ring(c) <= hive.maxRadius && isTargetable(hive, c) && neighbours(c).some(grown);
  });
}

/**
 * Rubedo's priority list (spec 08), from the moment the Abyss is crossed.
 * The first two are per hive; `Swarm` is done once a hive has been founded
 * in Rubedo (`rubedoHive`), so the hive the Abyss fell in shows it. Then
 * `Send Spirit into the Heart` (#52), `Reach ring 5`, per hive (#51), and the
 * Stone's four stages (#52), each after `Swarm until <n> royal jelly has
 * been paid in all` when it waits for jelly (#63), then `Make the Stone
 * again · <n+1>`, never done (Multiplicatio, #54).
 */
const RUBEDO_GOALS: readonly GoalItem[] = [
  { id: 'place-sol', text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { id: 'conquer-heart-shell', text: 'Conquer the shell beside the Heart', done: shellConquered },
  { id: 'swarm', text: 'Swarm', done: rubedoHive },
  { id: 'send-spirit', text: 'Send Spirit into the Heart', done: spiritSent },
  { id: 'reach-ring-5', text: 'Reach ring 5', done: ring5Reached },
  // Each stage that waits for royal jelly (#63) is preceded by the jelly it waits for, done once paid or the stage filled.
  ...STAGES.flatMap((stage, i): GoalItem[] => [
    ...(TUNING.stone.jelly[i]! > 0 ? [jellyGate(`pay-stone-jelly-${stage.toLowerCase()}`, TUNING.stone.jelly[i]!, stageFilled(i))] : []),
    // The stage being filled counts its share, floored so it never reads filled early (spec 14).
    {
      id: `fill-${stage.toLowerCase()}`,
      text: `Fill the Stone · ${stage}`,
      textFor: (s) => (stoneStage(stoneOf(s)).index === i ? `Fill the Stone · ${stage} · ${Math.floor(stoneStage(stoneOf(s)).share * 100)}%` : `Fill the Stone · ${stage}`),
      done: stageFilled(i),
    },
  ]),
  // Multiplicatio (#54): once a Stone is made, the next, counted; never done.
  { id: 'make-again', text: 'Make the Stone again', textFor: (s) => `Make the Stone again · ${stoneOf(s).stonesMade + 1}`, done: () => false },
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
  Rubedo: RUBEDO_GOALS,
};

/**
 * Whether the Goal line, in a hive founded in Citrinitas with the Abyss not
 * crossed, is past the item `id`: it and every item before it done.
 */
function goalPast(state: Judged, id: string): boolean {
  if (arcOf(state) !== 'Citrinitas' || !citrinitasHive(state) || inRubedo(state)) return false;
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
 * Whether the Supernals' `point` lighting has moved the Goal line on in this
 * hive (#33, #36): the point lit and the Goal line past `Light <point>`, so a
 * point that lights while an earlier item stands counts once that one is done.
 * Never once the Abyss is crossed, which lights every point at once.
 */
export function pointLitMovedGoal(state: Judged, point: Exclude<SupernalPoint, 'Kether'>): boolean {
  return pointLit(state, point) && goalPast(state, `light-${point.toLowerCase()}`);
}

/** The Goal item shown now: the first not-done item of the arc's list, or the last when all are done. */
function currentGoal(state: Judged): GoalItem {
  const list = GOALS[arcOf(state)];
  return list.find((g) => !g.done(state)) ?? list[list.length - 1]!;
}

/** The one Goal to show now: the first not-done item of the arc's list, or the last when all are done. */
export function goal(state: Judged): string {
  const item = currentGoal(state);
  return item.textFor?.(state) ?? item.text;
}

/** The Grimoire entry the Goal shown now points to, or null when it points to none. */
export function goalHint(state: Judged): Concept | null {
  return currentGoal(state).hint ?? null;
}
