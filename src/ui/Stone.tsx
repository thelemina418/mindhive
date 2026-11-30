/**
 * The Philosopher's Stone's readouts (spec 08, #52): the Heart's Inspector
 * lines, the focus screen's bar, the summary's segment and the engraved mark
 * the Heart carries. Gold and ground only: the stages' colours are names,
 * never hues (hue is element only).
 */
import { fillsStone, intoTheStone, jellyPaid, multiplicatio, STAGES, stoneStage, TUNING, type GameState, type HiveRates } from '../engine/engine';
import { fmt, fmtRate, gte } from '../engine/num';
import { ELEMENT_SYMBOL, percent } from './format';

/** How many cells the bar has, as the Conquest bar. */
const CELLS = 10;

/**
 * The Heart's Stone lines: `Stone · White · 42%` (and what royal jelly the
 * stage waits for, #63), from the first Stone made
 * `Multiplicatio · <n> · ×<multiplier>` (#54), and the Spirit rate into it.
 */
export function heartStoneLines(state: GameState, rates: HiveRates): string[] {
  const { stage, index, share } = stoneStage(state);
  return [`Stone · ${stage} · ${percent(share)}${waitsFor(state, index)}`, ...multiplicatioLine(state), `${ELEMENT_SYMBOL.Spirit} Spirit · ${fmtRate(intoTheStone(rates))} qi/s into the Stone`];
}

/** ` · waits for 1950 royal jelly paid` while stage `index` of the first Stone waits for its royal jelly (#63); nothing otherwise. */
function waitsFor(state: GameState, index: number): string {
  const jelly = TUNING.stone.jelly[index]!;
  return state.stonesMade === 0 && !gte(jellyPaid(state), jelly) ? ` · waits for ${jelly} royal jelly paid` : '';
}

/** `Multiplicatio · 3 · ×1 000 000`, once a Stone is made; nothing before. */
function multiplicatioLine(state: GameState): string[] {
  const { made, multiplier } = multiplicatio(state);
  return made > 0 ? [`Multiplicatio · ${made} · ×${fmt(multiplier)}`] : [];
}

/** The summary's line for a Stone made in Multiplicatio, `The Stone is made · <n>`: the first is the finale's (#53), so nothing for it, or for none. */
export const stoneMadeLine = (made: number | null | undefined): string | null => (made != null && made >= 2 ? `The Stone is made · ${made}` : null);

/** `Stone · Black ▕█████░░░░░▏ 50%`: the current stage and its share filled. */
export function stoneLine(state: GameState): string {
  const { stage, share } = stoneStage(state);
  const filled = Math.min(CELLS, Math.floor(share * CELLS + 1e-9));
  return `Stone · ${stage} ▕${'█'.repeat(filled)}${'░'.repeat(CELLS - filled)}▏ ${percent(share)}`;
}

/** The focus screen's Stone bar, live, in an arc that fills the Stone, and under it `Multiplicatio · <n> · ×<total>` once a Stone is made. */
export function StoneBar({ state }: { state: GameState }) {
  if (!fillsStone(state)) return null;
  const [multiplied] = multiplicatioLine(state);
  return (
    <>
      <p class="readout stone">{stoneLine(state)}</p>
      {multiplied && <p class="readout multiplicatio">{multiplied}</p>}
    </>
  );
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
