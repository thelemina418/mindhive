/**
 * What the player keeps of the Heroes from hive to hive (spec 09, Heroes;
 * ADR 0039; #538): those who have joined, each met in the story (`story.ts`), each one's
 * tree grown with the renown it has earned (#555), and the Hero planned for
 * the next hive. Leading a hive by one is `heroes.ts`'s. Pure.
 */
import { shellById, type ShellId } from './shells';
import { FORMS, HERO_ABILITIES, HERO_IDS, type Defeat, type Form, type GameState, type Growth, type HeroAbilityId, type HeroId, type HeroSlot, type HeroTree } from './state';
import { TUNING } from './tuning';

const T = TUNING.heroes;

/** The hollows that have each brought a Hero: the Gate as it falls, and each after it with the first reliquary ever taken there or as it is freed, whichever is first, so none is missed (ADR 0043). */
const brought = ({ ladder }: Pick<GameState, 'ladder'>): Set<string> =>
  ladder.defeats.length === 0 ? new Set() : new Set(['propylaia', ...ladder.defeats.map((d) => d.shell), ...Object.entries(ladder.reliquaries).flatMap(([shell, taken]) => ((taken?.length ?? 0) > 0 ? [shell] : []))]);

/** The Heroes won: those who have joined, in the order they did. */
export const heroesWon = (state: Pick<GameState, 'heroes'>): readonly HeroId[] => state.heroes.picked;

/** The Hero found and not yet met, or null: the first of `HERO_IDS` still to join, which is the order the story brings them in. */
export const heroOwed = (state: Pick<GameState, 'ladder' | 'heroes'>): HeroId | null => (brought(state).size > heroesWon(state).length ? (HERO_IDS.find((id) => !heroesWon(state).includes(id)) ?? null) : null);

/** Whether a reliquary taken now on the shell attempted would bring a Hero: the first there, on a hollow never freed, with one still to join. */
export const bringsRelic = (state: Pick<GameState, 'ladder'>): boolean => {
  const from = brought(state);
  return from.size > 0 && from.size < HERO_IDS.length && !from.has(state.ladder.shell);
};

/** The Hero abilities `hero` starts with: as many as it has slots. */
export const startsWith = (hero: HeroId): readonly HeroAbilityId[] => HERO_ABILITIES[hero].slice(0, T.slots);

/** The Hero abilities `hero` has: those it starts with, and those its tree has grown. */
export const abilitiesOf = (tree: HeroTree, hero: HeroId): readonly HeroAbilityId[] => HERO_ABILITIES[hero].filter((a) => startsWith(hero).includes(a) || tree.abilities.includes(a));

/** Whether `tree` allows `ability` in `form`: as it starts, or in an upgrade bought. */
export const hasForm = (tree: HeroTree, ability: HeroAbilityId, form: Form): boolean => form === 'plain' || tree.upgrades.some((u) => u.ability === ability && u.form === form);

/** How many slots `tree` gives. */
export const slotsOf = (tree: HeroTree): number => T.slots + (tree.slot ? 1 : 0);

/** The renown `grows` costs `tree`: an ability more than the last one bought, whichever it is, and every upgrade the same. */
export const growthPrice = (tree: HeroTree, grows: Growth): number => (grows.kind === 'ability' ? T.tree.abilities[Math.min(tree.abilities.length, T.tree.abilities.length - 1)]! : T.tree[grows.kind]);

/** Whether `tree` may grow `grows`, its price aside: an ability not had, an upgrade of one that is, or the third slot once there are three abilities to fill it. */
export function growsNext(tree: HeroTree, hero: HeroId, grows: Growth): boolean {
  const has = abilitiesOf(tree, hero);
  if (grows.kind === 'slot') return !tree.slot && has.length > T.slots;
  if (!(HERO_ABILITIES[hero] as readonly string[]).includes(grows.ability)) return false;
  return grows.kind === 'ability' ? !has.includes(grows.ability) : has.includes(grows.ability) && !hasForm(tree, grows.ability, grows.form);
}

/** The renown a Hero earns as a hive it leads banishes `shell`, once a shell: `base`, and one more for every `every` places up the ladder. */
export const renownOf = (shell: ShellId): number => T.renown.base + Math.floor(shellById(shell).place / T.renown.every);

/** The shells that count toward `hero`'s renown: those a hive it led has banished, each once. */
const banishedBy = (defeats: readonly Defeat[], hero: HeroId): Set<ShellId> => new Set(defeats.filter((d) => d.hero === hero || d.hero === 'every').map((d) => d.shell));

/** What `tree` has cost in renown. */
const spentOn = (tree: HeroTree): number => T.tree.abilities.slice(0, tree.abilities.length).reduce((sum, price) => sum + price, 0) + T.tree.upgrade * tree.upgrades.length + (tree.slot ? T.tree.slot : 0);

/** The renown `hero` has to spend: what it has earned less what its tree cost. */
export const renown = ({ ladder, heroes }: Pick<GameState, 'ladder' | 'heroes'>, hero: HeroId): number =>
  Math.max(0, [...banishedBy(ladder.defeats, hero)].reduce((sum, shell) => sum + renownOf(shell), 0) - spentOn(heroes.trees[hero]));

/** The renown `hero` would earn if a hive it leads banished `shell`: none where one has. */
export const renownFrom = ({ ladder }: Pick<GameState, 'ladder'>, hero: HeroId, shell: ShellId): number => (banishedBy(ladder.defeats, hero).has(shell) ? 0 : renownOf(shell));

/** What the defeat at `index` of `defeats` earned, and who: null where no Hero led, or that Hero had banished the shell before. */
export function renownAt(defeats: readonly Defeat[], index: number): { readonly hero: HeroId; readonly renown: number } | null {
  const { shell, hero } = defeats[index]!;
  return hero === undefined || hero === 'every' || banishedBy(defeats.slice(0, index), hero).has(shell) ? null : { hero, renown: renownOf(shell) };
}

/** Whether `hero`'s tree may grow `grows` now: won, next on its tree, and its renown covers it. */
export const mayGrow = (state: Pick<GameState, 'ladder' | 'heroes'>, hero: HeroId, grows: Growth): boolean =>
  heroesWon(state).includes(hero) && growsNext(state.heroes.trees[hero], hero, grows) && renown(state, hero) >= growthPrice(state.heroes.trees[hero], grows);

/** `state` with `grows` kept: what it cost is read off the tree. */
export function growHero(state: GameState, hero: HeroId, grows: Growth): GameState {
  const was = state.heroes.trees[hero];
  const tree: HeroTree = grows.kind === 'slot' ? { ...was, slot: true } : grows.kind === 'ability' ? { ...was, abilities: [...was.abilities, grows.ability] } : { ...was, upgrades: [...was.upgrades, { ability: grows.ability, form: grows.form }] };
  return { ...state, heroes: { ...state.heroes, trees: { ...state.heroes.trees, [hero]: tree } } };
}

/** Whether `slots` make sense for `hero`, whatever its tree: one of its own abilities to as many as it may ever have slots, no two the same. */
export const slotsFit = (hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  slots.length > 0 && slots.length <= T.slots + 1 && new Set(slots.map((s) => s.ability)).size === slots.length && slots.every((s) => (HERO_ABILITIES[hero] as readonly string[]).includes(s.ability) && FORMS.includes(s.form));

/** Whether `hero`'s tree allows `slots`: no more than its slots, each an ability it has, in a form it has. */
export const treeAllows = (tree: HeroTree, hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  slotsFit(hero, slots) && slots.length <= slotsOf(tree) && slots.every((s) => abilitiesOf(tree, hero).includes(s.ability) && hasForm(tree, s.ability, s.form));

/** `slots` as `hero`'s tree allows them: an ability it doesn't have left out, a form it doesn't have plain, the abilities it starts with where none is left. */
export function asGrown(tree: HeroTree, hero: HeroId, slots: readonly HeroSlot[]): readonly HeroSlot[] {
  const kept = slots
    .filter((s) => abilitiesOf(tree, hero).includes(s.ability))
    .slice(0, slotsOf(tree))
    .map((s): HeroSlot => (hasForm(tree, s.ability, s.form) ? s : { ability: s.ability, form: 'plain' }));
  return kept.length > 0 ? kept : startsWith(hero).map((ability) => ({ ability, form: 'plain' }));
}

export const sameSlots = (a: readonly HeroSlot[], b: readonly HeroSlot[]): boolean => a.length === b.length && a.every((s, i) => s.ability === b[i]!.ability && s.form === b[i]!.form);

/** Whether `hero` leads the hive at rest: it leads no other meanwhile (spec 09, The second hive). */
export const leadsOther = (state: Pick<GameState, 'second'>, hero: HeroId): boolean => state.second?.hive?.hero?.id === hero;

/** Who leads the next hive as things stand: the Hero planned, unless it leads the hive at rest, else the one who leads this one, its slots as its tree now allows; null with neither. */
export function leadsNext(state: Pick<GameState, 'hero' | 'heroes' | 'second'>): { readonly id: HeroId; readonly slots: readonly HeroSlot[] } | null {
  const planned = state.heroes.next;
  const next = planned !== null && !leadsOther(state, planned.id) ? planned : state.hero;
  return next === null ? null : { id: next.id, slots: asGrown(state.heroes.trees[next.id], next.id, next.slots) };
}

/** The Hero the last hollow freed brought, where it may lead the next hive and isn't going to: what the crossroads point out before the swarm. None for the first, which leads as it joins. */
export function newcomer(state: Pick<GameState, 'hero' | 'heroes' | 'second' | 'ladder'>): HeroId | null {
  const won = heroesWon(state);
  const last = won.at(-1);
  if (last === undefined || won.length < 2 || state.ladder.defeats.length > won.length) return null;
  return leadsNext(state)?.id === last || leadsOther(state, last) || state.ladder.defeats.some((d) => d.hero === last) ? null : last;
}

/** Whether planning `hero` with `slots` for the next hive would act: won, free to lead it, allowed by its tree, and not what is planned already. */
export function mayPlan(state: Pick<GameState, 'ladder' | 'hero' | 'heroes' | 'second'>, hero: HeroId, slots: readonly HeroSlot[]): boolean {
  if (!heroesWon(state).includes(hero) || leadsOther(state, hero) || !treeAllows(state.heroes.trees[hero], hero, slots)) return false;
  const now = leadsNext(state);
  return now === null || now.id !== hero || !sameSlots(now.slots, slots);
}

export const planHero = (state: GameState, hero: HeroId, slots: readonly HeroSlot[]): GameState => ({ ...state, heroes: { ...state.heroes, next: { id: hero, slots: slots.map(({ ability, form }) => ({ ability, form })) } } });
