/**
 * What the player keeps of the Heroes from hive to hive (spec 09, Heroes;
 * ADR 0039; #538): those won, each by the item that brings it, each one's
 * tree grown with royal jelly, and the Hero planned for the next hive.
 * Leading a hive by one is `heroes.ts`'s. Pure.
 */
import { gte, sub } from './num';
import { FORMS, HERO_ABILITIES, HERO_IDS, type GameState, type Growth, type HeroAbilityId, type HeroId, type HeroSlot, type HeroTree } from './state';
import { TUNING } from './tuning';

const T = TUNING.heroes;

/** How many items the player has come upon: one as a first shell falls (Propylaia's gate opened), and one with the first reliquary ever taken on each shell after, until every Hero is won. */
export function itemsMet({ ladder }: Pick<GameState, 'ladder'>): number {
  if (ladder.defeats.length === 0) return 0;
  return Math.min(HERO_IDS.length, 1 + Object.values(ladder.reliquaries).filter((taken) => taken !== undefined && taken.length > 0).length);
}

/** The Heroes won: those whose item was picked, and all of them once there are as many items as Heroes. */
export const heroesWon = (state: Pick<GameState, 'ladder' | 'heroes'>): readonly HeroId[] => (itemsMet(state) >= HERO_IDS.length ? HERO_IDS : state.heroes.picked);

/** How many items wait to be picked. */
export const itemsOwed = (state: Pick<GameState, 'ladder' | 'heroes'>): number => Math.max(0, itemsMet(state) - heroesWon(state).length);

/** Whether a reliquary taken now on the shell attempted would bring an item: the first ever there, while a Hero is still to be won. */
export const bringsItem = (state: Pick<GameState, 'ladder'>): boolean => itemsMet(state) < HERO_IDS.length && state.ladder.defeats.length > 0 && (state.ladder.reliquaries[state.ladder.shell] ?? []).length === 0;

/** Whether `hero`'s item may be picked now. */
export const mayPick = (state: Pick<GameState, 'ladder' | 'heroes'>, hero: HeroId): boolean => itemsOwed(state) > 0 && HERO_IDS.includes(hero) && !heroesWon(state).includes(hero);

export const pickItem = (state: GameState, hero: HeroId): GameState => ({ ...state, heroes: { ...state.heroes, picked: [...state.heroes.picked, hero] } });

/** The Hero abilities `hero` has: the one it starts with, and those its tree has grown. */
export const abilitiesOf = (tree: HeroTree, hero: HeroId): readonly HeroAbilityId[] => HERO_ABILITIES[hero].filter((a, i) => i === 0 || tree.abilities.includes(a));

/** How many slots `tree` gives. */
export const slotsOf = (tree: HeroTree): number => T.slots + (tree.slot ? 1 : 0);

/** The royal jelly `grows` costs on `tree`: an ability more the second time, a fork and the slot each their one price. */
export const growthPrice = (tree: HeroTree, grows: Growth): number => (grows.kind === 'ability' ? T.tree.abilities[Math.min(tree.abilities.length, T.tree.abilities.length - 1)]! : grows.kind === 'fork' ? T.tree.fork : T.tree.slot);

/** Whether `tree` may grow `grows`, its price aside: an ability not had, the fork of one that is, or the third slot once there are three abilities to fill it. */
export function growsNext(tree: HeroTree, hero: HeroId, grows: Growth): boolean {
  const has = abilitiesOf(tree, hero);
  if (grows.kind === 'slot') return !tree.slot && has.length > T.slots;
  if (!(HERO_ABILITIES[hero] as readonly string[]).includes(grows.ability)) return false;
  return grows.kind === 'ability' ? !has.includes(grows.ability) : has.includes(grows.ability) && !tree.forks.includes(grows.ability);
}

/** Whether `hero`'s tree may grow `grows` now: won, next on its tree, and the jelly covers it. */
export const mayGrow = (state: Pick<GameState, 'ladder' | 'heroes' | 'jelly'>, hero: HeroId, grows: Growth): boolean =>
  heroesWon(state).includes(hero) && growsNext(state.heroes.trees[hero], hero, grows) && gte(state.jelly, growthPrice(state.heroes.trees[hero], grows));

/** `state` with `grows` paid for in jelly and kept. */
export function growHero(state: GameState, hero: HeroId, grows: Growth): GameState {
  const was = state.heroes.trees[hero];
  const tree: HeroTree = grows.kind === 'slot' ? { ...was, slot: true } : grows.kind === 'ability' ? { ...was, abilities: [...was.abilities, grows.ability] } : { ...was, forks: [...was.forks, grows.ability] };
  return { ...state, jelly: sub(state.jelly, growthPrice(was, grows)), heroes: { ...state.heroes, trees: { ...state.heroes.trees, [hero]: tree } } };
}

/** Whether `slots` make sense for `hero`, whatever its tree: one to three of its own abilities, no two the same. */
export const slotsFit = (hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  slots.length > 0 && slots.length <= HERO_ABILITIES[hero].length && new Set(slots.map((s) => s.ability)).size === slots.length && slots.every((s) => (HERO_ABILITIES[hero] as readonly string[]).includes(s.ability) && FORMS.includes(s.form));

/** Whether `hero`'s tree allows `slots`: no more than its slots, each an ability it has, and a fork's form only of a fork it has. */
export const treeAllows = (tree: HeroTree, hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  slotsFit(hero, slots) && slots.length <= slotsOf(tree) && slots.every((s) => abilitiesOf(tree, hero).includes(s.ability) && (s.form === 'plain' || tree.forks.includes(s.ability)));

/** `slots` as `hero`'s tree allows them: an ability it doesn't have left out, a form it doesn't have plain, its first ability alone where none is left. */
export function asGrown(tree: HeroTree, hero: HeroId, slots: readonly HeroSlot[]): readonly HeroSlot[] {
  const kept = slots
    .filter((s) => abilitiesOf(tree, hero).includes(s.ability))
    .slice(0, slotsOf(tree))
    .map((s): HeroSlot => (tree.forks.includes(s.ability) ? s : { ability: s.ability, form: 'plain' }));
  return kept.length > 0 ? kept : [{ ability: HERO_ABILITIES[hero][0], form: 'plain' }];
}

export const sameSlots = (a: readonly HeroSlot[], b: readonly HeroSlot[]): boolean => a.length === b.length && a.every((s, i) => s.ability === b[i]!.ability && s.form === b[i]!.form);

/** Who leads the next hive as things stand: the Hero planned, else the one who leads this one, its slots as its tree now allows; null with neither. */
export function leadsNext(state: Pick<GameState, 'hero' | 'heroes'>): { readonly id: HeroId; readonly slots: readonly HeroSlot[] } | null {
  const next = state.heroes.next ?? state.hero;
  return next === null ? null : { id: next.id, slots: asGrown(state.heroes.trees[next.id], next.id, next.slots) };
}

/** Whether planning `hero` with `slots` for the next hive would act: won, allowed by its tree, and not what is planned already. */
export function mayPlan(state: Pick<GameState, 'ladder' | 'hero' | 'heroes'>, hero: HeroId, slots: readonly HeroSlot[]): boolean {
  if (!heroesWon(state).includes(hero) || !treeAllows(state.heroes.trees[hero], hero, slots)) return false;
  const now = leadsNext(state);
  return now === null || now.id !== hero || !sameSlots(now.slots, slots);
}

export const planHero = (state: GameState, hero: HeroId, slots: readonly HeroSlot[]): GameState => ({ ...state, heroes: { ...state.heroes, next: { id: hero, slots: slots.map(({ ability, form }) => ({ ability, form })) } } });
