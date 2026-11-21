import { absorbedShare, type GameState } from '../engine/engine';

/** How many cells the bar has. */
const CELLS = 10;

/** A share as a whole percentage, floored (with float slack) so a conquest is never shown done early. */
export const percent = (share: number): string => `${Math.floor(share * 100 + 1e-9)}%`;

/** `Conquest ▕█████░░░░░▏ 50%`: the share of the target's resistance absorbed, or null with no target. */
export function conquestLine(state: GameState): string | null {
  const { target } = state.hive;
  if (!target) return null;
  const share = absorbedShare(state, target);
  const filled = Math.min(CELLS, Math.floor(share * CELLS + 1e-9));
  return `Conquest ▕${'█'.repeat(filled)}${'░'.repeat(CELLS - filled)}▏ ${percent(share)}`;
}

/** The flow screen's Conquest bar, live, only while a target is set. */
export function ConquestBar({ state }: { state: GameState }) {
  const line = conquestLine(state);
  return line ? <p class="readout conquest">{line}</p> : null;
}
