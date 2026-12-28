/**
 * A cell in its side's colour with the side's emblem (#571, #579): on the
 * Inspector's card, on the panel's head, where the hive and the shell are set
 * against each other, and on the Tree. A shell's hue is `--shell`, set by
 * what it stands in. Styled in hero-art.css.
 */
import type { HeroId } from '../engine/engine';
import { CELL, EmblemMark } from './heroArt';

/** Whose emblem a cell shows: the shell's sigil's strokes on its hue; on honey the Hero that leads the hive, or with none the Heart's ring and dot; and those on paint for the Heart itself. */
export type Mark = { readonly side: 'shell'; readonly sigil: readonly string[] } | { readonly side: 'hive'; readonly hero: HeroId | null } | { readonly side: 'heart' };

/** The cell and the emblem in it. Sigils and Heroes' emblems reach past 50 units, so they are drawn at a scale that keeps every stroke inside the cell's edges. */
export function CellEmblem({ mark }: { mark: Mark }) {
  return (
    <svg class="cell-emblem" data-side={mark.side} data-hero={mark.side === 'hive' && mark.hero !== null ? mark.hero : undefined} viewBox="-45.5 -52.5 91 105" aria-hidden="true" focusable="false">
      <path class="cell" d={CELL} />
      {mark.side === 'shell' ? (
        <g class="line" transform="scale(.66)">
          {mark.sigil.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ) : mark.side === 'hive' && mark.hero !== null ? (
        <g transform="scale(.8)">
          <EmblemMark hero={mark.hero} />
        </g>
      ) : (
        <g class="line" transform="scale(.66)">
          <circle r={34} />
          <circle class="dot" r={9} />
        </g>
      )}
    </svg>
  );
}
