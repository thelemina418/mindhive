/** Test helper: every Hero won, its tree grown in full, so a hive may be led by any with any slots. */
import { HERO_ABILITIES, HERO_IDS, type GameState, type Heroes, type HeroId, type HeroTree } from './state';

const full = (hero: HeroId): HeroTree => ({ abilities: HERO_ABILITIES[hero].slice(2), upgrades: HERO_ABILITIES[hero].flatMap((ability) => [{ ability, form: 'first' as const }, { ability, form: 'second' as const }]), slot: false });

export const FULL_HEROES: Heroes = { picked: HERO_IDS, trees: { warrior: full('warrior'), architect: full('architect'), matriarch: full('matriarch') }, next: null };

export const allWon = (s: GameState): GameState => ({ ...s, heroes: FULL_HEROES });
