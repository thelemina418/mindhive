/**
 * Version 50 of the save (spec 09, Heroes; #538): what the player keeps of
 * the Heroes. A version 49 hive could be led by any of them, in any form,
 * for nothing: the one that leads it now is won, and leads it to its swarm
 * as it is; the trees begin ungrown.
 */
import { isPlain } from './shape';

/** An ungrown tree as version 50 wrote it: never the engine's own, which may change. */
const ungrown = () => ({ abilities: [], forks: [], slot: false });

export const withHeroes = (state: unknown): unknown =>
  isPlain(state) ? { ...state, heroes: { picked: isPlain(state.hero) ? [state.hero.id] : [], trees: { warrior: ungrown(), architect: ungrown(), matriarch: ungrown() }, next: null } } : state;
