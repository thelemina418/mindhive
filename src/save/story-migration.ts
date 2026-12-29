/** Version 63 of the save (ADR 0042; #533): what of the story has been told. A save's shells already beaten count as told, so nothing is told late. */
import { SHELLS } from '../engine/engine';
import { isPlain } from './shape';

export function withStory(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder) || !Array.isArray(state.ladder.defeats)) return state;
  const beaten = state.ladder.defeats.map((d: unknown) => (isPlain(d) ? d.shell : null));
  return { ...state, told: SHELLS.filter((s) => beaten.includes(s.id)).map((s) => `${s.id}-after`) };
}
