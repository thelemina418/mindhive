/** Version 63 of the save (ADR 0042; #533): what of the story has been told. A save's shells already beaten count as told, so nothing is told late. */
import { SHELLS } from '../engine/engine';
import { HERO_IDS } from '../engine/state';
import { isPlain } from './shape';

export function withStory(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder) || !Array.isArray(state.ladder.defeats)) return state;
  const beaten = state.ladder.defeats.map((d: unknown) => (isPlain(d) ? d.shell : null));
  return { ...state, told: SHELLS.filter((s) => beaten.includes(s.id)).map((s) => `${s.id}-after`) };
}

/** Version 64 (ADR 0043): a Hero has joined once it has been met. Before it the third was won with nothing to pick, by the reliquaries alone, so where it was, all have. */
export function withJoined(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder) || !isPlain(state.heroes) || !Array.isArray(state.heroes.picked) || !Array.isArray(state.ladder.defeats) || !isPlain(state.ladder.reliquaries)) return state;
  const found = state.ladder.defeats.length === 0 ? 0 : 1 + Object.values(state.ladder.reliquaries).filter((taken) => Array.isArray(taken) && taken.length > 0).length;
  const { picked } = state.heroes;
  return found < HERO_IDS.length ? state : { ...state, heroes: { ...state.heroes, picked: [...picked, ...HERO_IDS.filter((id) => !picked.includes(id))] } };
}
