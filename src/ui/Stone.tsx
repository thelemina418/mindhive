/**
 * The Philosopher's Stone's readouts (spec 08, #52): the Heart's Inspector
 * lines, the flow screen's bar, the summary's segment and the engraved mark
 * the Heart carries. Gold and ground only: the stages' colours are names,
 * never hues (hue is element only).
 */
import { arcOf, arcRules, intoTheStone, STAGES, stoneStage, type GameState, type HiveRates } from '../engine/engine';
import { fmtRate } from '../engine/num';
import { ELEMENT_SYMBOL, percent } from './format';

/** How many cells the bar has, as the Conquest bar. */
const CELLS = 10;

/** Whether the state's arc fills the Stone: Rubedo, from the crossing. */
export const fillsStone = (state: GameState): boolean => arcRules(arcOf(state)).fillsStone;

/** The Heart's Stone lines: `Stone · White · 42%` and the Spirit rate into it. */
export function heartStoneLines(state: GameState, rates: HiveRates): string[] {
  const { stage, share } = stoneStage(state);
  return [`Stone · ${stage} · ${percent(share)}`, `${ELEMENT_SYMBOL.Spirit} Spirit · ${fmtRate(intoTheStone(rates))} qi/s into the Stone`];
}

/** `Stone · Black ▕█████░░░░░▏ 50%`: the current stage and its share filled. */
export function stoneLine(state: GameState): string {
  const { stage, share } = stoneStage(state);
  const filled = Math.min(CELLS, Math.floor(share * CELLS + 1e-9));
  return `Stone · ${stage} ▕${'█'.repeat(filled)}${'░'.repeat(CELLS - filled)}▏ ${percent(share)}`;
}

/** The flow screen's Stone bar, live, in an arc that fills the Stone. */
export function StoneBar({ state }: { state: GameState }) {
  return fillsStone(state) ? <p class="readout stone">{stoneLine(state)}</p> : null;
}

/** The summary's Stone segment, `· Stone +6%`, for the stages filled; nothing when none filled. */
export const stoneSegment = (stages: number): string => (stages > 0 ? ` · Stone +${percent(stages)}` : '');

/**
 * The Stone's engraved mark at the Heart: a ring of four quarters, one more
 * engraved per stage the current Stone has completed. Drawn from the crossing.
 */
export function StoneMark({ x, y, r, stages }: { x: number; y: number; r: number; stages: number }) {
  return (
    <>
      {STAGES.map((stage, i) => {
        // Quarters clockwise from the top, as the stages fill.
        const a0 = -Math.PI / 2 + (i * Math.PI) / 2;
        const a1 = a0 + Math.PI / 2;
        const p = (a: number) => `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`;
        return (
          <path
            key={stage}
            class={i < stages ? 'stone-quarter engraved' : 'stone-quarter'}
            data-stage={stage}
            d={`M${x.toFixed(2)},${y.toFixed(2)} L${p(a0)} A${r},${r} 0 0 1 ${p(a1)} Z`}
          />
        );
      })}
    </>
  );
}
