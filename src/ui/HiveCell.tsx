/**
 * One hive as a cell (#605), split down its middle as the panel's head sets
 * the two sides: at the left the emblem of the Hero who leads it, on honey,
 * or the Heart's ring and dot with none; at the right the shell's sigil on
 * its hue. For a hive among others, where who and where are one thing.
 * Styled in second-hive.css.
 */
import { shellOf, type GameState } from '../engine/engine';
import { CELL, EmblemMark } from './heroArt';
import { lookOf } from './sigils';

export function HiveCell({ state: s }: { state: GameState }) {
  const { hue, sigil } = lookOf(shellOf(s));
  return (
    <svg class="hive-cell" viewBox="-46 -53 92 106" style={{ '--shell': hue }} aria-hidden="true" focusable="false">
      <path class="hive" d="M0,-50 L-43.3,-25 L-43.3,25 L0,50Z" />
      <path class="shell" d="M0,-50 L43.3,-25 L43.3,25 L0,50Z" />
      {s.hero === null ? (
        <g class="none" transform="translate(-21.5 0) scale(.4)">
          <circle r={34} />
          <circle class="dot" r={9} />
        </g>
      ) : (
        <g transform="translate(-21 0) scale(.42)">
          <EmblemMark hero={s.hero.id} />
        </g>
      )}
      <g class="sigil" transform="translate(21 0) scale(.4)">
        {sigil.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path class="edge" d={`${CELL}M0,-50V50`} />
    </svg>
  );
}

/** A slot with no hive in it yet: a bare cell with a plus. */
export const EmptyCell = () => (
  <svg class="hive-cell" viewBox="-46 -53 92 106" aria-hidden="true" focusable="false">
    <path class="bare" d={CELL} />
    <path class="plus" d="M0,-17V17M-17,0H17" />
  </svg>
);
