import { showsJelly, type GameState } from '../engine/engine';
import { fmt } from '../engine/num';
import { JellyMark } from './goodsArt';

/** The royal jelly held, `Royal jelly · 12`, once any has been (`showsJelly`): the last of the top strip's ledger (#504), its mark after it (#587). */
export function Jelly({ state }: { state: GameState }) {
  if (!showsJelly(state)) return null;
  return (
    <p class="ledger" data-slot="jelly">
      <span class="visually-hidden">Royal jelly</span>
      <span class="sep"> · </span>
      <span class="value">
        <span class="figure">{fmt(state.jelly)}</span>
        <JellyMark />
      </span>
    </p>
  );
}
