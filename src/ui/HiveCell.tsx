/**
 * One hive as a cell (#605), split down its middle as the panel's head sets
 * the two sides: at the left the portrait of the Hero who leads it, on the Hero's
 * colour (#609), or the Heart's ring and dot on honey with none; at the right the shell's sigil on
 * its hue. For a hive among others, where who and where are one thing.
 * Styled in second-hive.css.
 */
import { useId } from 'preact/hooks';
import { shellOf, type GameState } from '../engine/engine';
import { CELL, PortraitHead } from './heroArt';
import { lookOf } from './sigils';

/** The hive's half of the cell. */
const HALF = 'M0,-50 L-43.3,-25 L-43.3,25 L0,50Z';

export function HiveCell({ state: s }: { state: GameState }) {
  const { hue, sigil } = lookOf(shellOf(s));
  const id = useId();
  return (
    <svg class="hive-cell" data-hero={s.hero?.id} viewBox="-46 -53 92 106" style={{ '--shell': hue }} aria-hidden="true" focusable="false">
      <path class="hive" d={HALF} />
      <path class="shell" d="M0,-50 L43.3,-25 L43.3,25 L0,50Z" />
      {s.hero === null ? (
        <g class="none" transform="translate(-21.5 0) scale(.4)">
          <circle r={34} />
          <circle class="dot" r={9} />
        </g>
      ) : (
        <>
          <clipPath id={id}>
            <path d={HALF} />
          </clipPath>
          <g clip-path={`url(#${id})`}>
            <g transform="translate(-21.5 2) scale(.78)">
              <PortraitHead hero={s.hero.id} />
            </g>
          </g>
        </>
      )}
      <g class="sigil" transform="translate(21 0) scale(.42)">
        {sigil.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path class="edge" d={`${CELL}M0,-50V50`} />
    </svg>
  );
}

/** A slot with no hive in it: the same cell, split and bare, its edge broken, a plus where a hive would begin. */
export const EmptyCell = () => (
  <svg class="hive-cell" viewBox="-46 -53 92 106" aria-hidden="true" focusable="false">
    <path class="bare" d={CELL} />
    <path class="plus" d="M0,-17V17M-17,0H17" />
  </svg>
);

/** The crossroads: a cell with a signpost, in honey once its hive may leave a shell banished (`ready`). */
export const CrossroadsMark = ({ ready = false }: { ready?: boolean }) => (
  <svg class="hive-cell crossroads-mark" data-ready={ready || undefined} viewBox="-46 -53 92 106" aria-hidden="true" focusable="false">
    <path class="ground" d={CELL} />
    <path class="post" d="M0,-34V34" />
    <path class="boards" d="M-24,-25H15L27,-14L15,-3H-24ZM24,3H-15L-27,14L-15,25H24Z" />
    <path class="edge" d={CELL} />
  </svg>
);
