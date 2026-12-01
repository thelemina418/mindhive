import { fmt } from '../engine/num';
import { absorbedShare, keyOf, unabsorbed, type GameState } from '../engine/engine';
import { ElementSymbol } from './ElementSymbol';
import { cellBar } from './format';

/**
 * The ledger's Conquest entry (spec 11), `Conquest ▕█████░░░░░▏ 496 left`:
 * the target's bar and its remaining resistance, formatted as honey is,
 * counting down live in focus and breathers. An element-locked target's
 * element symbol, in its hue, follows the number. Nothing with no target.
 */
export function ConquestEntry({ state }: { state: GameState }) {
  const at = unabsorbed(state);
  const target = state.hive.target;
  if (!at || !target) return null;
  const cell = state.hive.cells[keyOf(target)];
  const lock = cell?.kind === 'sealed' ? cell.lock : null;
  return (
    <p class="entry conquest">
      <span class="name">Conquest</span> <span class="number">{`${cellBar(absorbedShare(state, target))} ${fmt(at.left)} left`}</span>
      {lock && (
        <>
          {' '}
          <ElementSymbol element={lock} />
        </>
      )}
    </p>
  );
}
