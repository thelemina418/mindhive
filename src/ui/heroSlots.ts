import { abilitiesOf, asGrown, leadsNext, picksHero, slotsOf, type GameState, type HeroId, type HeroSlot } from '../engine/engine';

/** The slots a Hero's page opens with, and it is chosen with on the Tree: this hive's while it leads it and may be changed, has a slot empty or has nothing else planned, else as it would lead the next, else as it leads this one, else its first abilities. */
export function slotsAtFirst(s: GameState, hero: HeroId): readonly HeroSlot[] {
  const tree = s.heroes.trees[hero];
  if (s.hero?.id === hero && (picksHero(s) || s.hero.slots.length < slotsOf(tree) || s.heroes.next === null)) return picksHero(s) ? asGrown(tree, hero, s.hero.slots) : s.hero.slots;
  const next = leadsNext(s);
  if (next?.id === hero) return next.slots;
  if (s.hero?.id === hero) return asGrown(tree, hero, s.hero.slots);
  return abilitiesOf(tree, hero)
    .slice(0, slotsOf(tree))
    .map((ability) => ({ ability, form: 'plain' }));
}
