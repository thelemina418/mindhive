/**
 * The plain player's pick for Somnium (spec 06, The spheres' virtues, The
 * plain player): as many blessings as Somnium's rank, the planet of the habit
 * it runs next first, then the planets with the highest levels, ties in the
 * planets' order. Made in each tending, before its session.
 */
import { levelOf, PLANETS, habitById, virtueRank, type GameState, type Planet } from '../engine/engine';
import { act } from './cycle';

/** The blessings the plain player wants Somnium to pick, its next session on `habit` (null: none), in the order it picks them. */
export function dreamsWanted(state: GameState, habit: string | null): Planet[] {
  const rank = virtueRank(state, 'somnium');
  if (rank === 0) return [];
  const first = habitById(state, habit)?.planet;
  const rest = [...PLANETS].filter((p) => p !== first).sort((a, b) => levelOf(state, b) - levelOf(state, a));
  return [...(first === undefined ? [] : [first]), ...rest].slice(0, rank);
}

/** `state` with Somnium's pick made as `dreamsWanted` asks: those it no longer wants set aside first, then the rest picked in its order. */
export function pickDreams(state: GameState, habit: string | null, at: number): GameState {
  const wanted = dreamsWanted(state, habit);
  for (const planet of state.somnium.filter((p) => !wanted.includes(p))) state = act(state, { type: 'pickBlessing', planet, picked: false, at });
  for (const planet of wanted.filter((p) => !state.somnium.includes(p))) state = act(state, { type: 'pickBlessing', planet, picked: true, at });
  return state;
}
