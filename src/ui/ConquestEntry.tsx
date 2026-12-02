import { fmt } from '../engine/num';
import { absorbedShare, hiveRates, keyOf, unabsorbed, type GameState } from '../engine/engine';
import { lamedLine } from './inspectReadouts';
import { Value } from './LedgerValue';
import { ElementSymbol } from './ElementSymbol';
import { cellBar } from './format';

/**
 * The ledger's Conquest entry (spec 11), `Conquest ▕█████░░░░░▏ 496 left`:
 * the target's bar and its remaining resistance, formatted as honey is,
 * counting down live in focus and breathers. An element-locked target's
 * element symbol, in its hue, follows the number, and Lamed's share while
 * Lamed is lit (spec 14). Nothing with no target.
 */
export function ConquestEntry({ state }: { state: GameState }) {
  const at = unabsorbed(state);
  const target = state.hive.target;
  if (!at || !target) return null;
  const cell = state.hive.cells[keyOf(target)];
  const lock = cell?.kind === 'sealed' ? cell.lock : null;
  const lamed = lock ? lamedLine(hiveRates(state)) : null;
  return (
    <p class="entry conquest">
      <span class="name">Conquest</span> <span class="number">
        {`${cellBar(absorbedShare(state, target))} `}
        <Value>{fmt(at.left)}</Value> left
      </span>
      {lock && (
        <>
          {' '}
          <ElementSymbol element={lock} />
          {lamed && <span class="lamed">{` · ${lamed}`}</span>}
        </>
      )}
    </p>
  );
}
