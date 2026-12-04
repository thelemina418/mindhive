/**
 * The Hardening vow (spec 17, #196; GLOSSARY: Vow): its definition for the
 * registry (`VOWS` in vows.ts). Its hardship: each conquest multiplies the
 * resistance of every mapped qliphah bordering the fallen cell by
 * `TUNING.vows.Hardening.harden`, so the order of conquest matters. Its
 * fulfilled reward, the inverse: by `weaken`, below 1. Imports only types
 * from vows.ts, which imports this.
 */
import type { VowDef } from './vows';
import type { CellKey, CellState } from './hive';
import { hexOf, keyOf, neighbours } from './hive';
import { isMapped } from './arc';
import { min, mul } from './num';
import type { GameState } from './state';
import { TUNING } from './tuning';

/**
 * `state` with each mapped qliphah (a sanctum too) bordering `cell` at
 * `factor` × its resistance. Qi it has absorbed is kept, never past its new
 * resistance. The very same state with none bordering it.
 */
function bordering(state: GameState, cell: CellKey, factor: number): GameState {
  const { hive } = state;
  const cells: Record<CellKey, CellState> = { ...hive.cells };
  const absorbed = { ...state.absorbed };
  let changed = false;
  for (const n of neighbours(hexOf(cell))) {
    const k = keyOf(n);
    const at = hive.cells[k];
    if (at?.kind !== 'sealed' || !isMapped(hive, n)) continue;
    const resistance = mul(at.resistance, factor);
    cells[k] = { ...at, resistance };
    changed = true;
    if (absorbed[k]) absorbed[k] = min(absorbed[k], resistance);
  }
  return changed ? { ...state, absorbed, hive: { ...hive, cells } } : state;
}

export const HARDENING: VowDef = {
  id: 'Hardening',
  hardship: 'each conquest hardens the qliphoth bordering it',
  reward: 'each conquest weakens the qliphoth bordering it',
  effect: { conquered: (state, cell) => bordering(state, cell, TUNING.vows.Hardening.harden) },
  fulfilled: { conquered: (state, cell) => bordering(state, cell, TUNING.vows.Hardening.weaken) },
};
