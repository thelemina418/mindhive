import type { Signal } from '@preact/signals';
import { corners, SIZE } from './mapGeometry';

/** Where a mouse or pen pointer is, in the page's client coordinates. */
export interface Pointer {
  readonly x: number;
  readonly y: number;
}

/** What a held hex shows: the planet's symbol (or a sigil's mark) and its variety's (or sigil's) name. */
export interface HeldMark {
  readonly symbol: string;
  readonly name: string;
}

/** A held hex's marks in SVG units, centred on (x, y): the whole hex, the glyph and its name beneath, as a placed glyph is drawn. */
export function HexMark({ x, y, mark }: { x: number; y: number; mark: HeldMark }) {
  return (
    <>
      <polygon class="outline" points={corners(x, y, SIZE * 0.94)} />
      <text class="glyph" x={x} y={y - SIZE * 0.12} text-anchor="middle" dominant-baseline="central">
        {mark.symbol}
      </text>
      <text class="variety" x={x} y={y + SIZE * 0.55} text-anchor="middle" dominant-baseline="central">
        {mark.name}
      </text>
    </>
  );
}

/** Screen pixels per SVG unit when no map is drawn to measure: about the fitted map's on a laptop. */
const FALLBACK_SCALE = 4;

/** The map's current zoom, as screen pixels per SVG unit, read from the drawn map. */
function mapScale(): number {
  if (typeof document === 'undefined') return FALLBACK_SCALE;
  const map = document.querySelector<SVGSVGElement>('svg.hive-map');
  return map?.getScreenCTM()?.a || FALLBACK_SCALE;
}

export interface HeldGlyphProps {
  /** The pointer it follows; read here alone, so a move redraws the held glyph and nothing else. */
  pointer: Signal<Pointer | null>;
  /** The glyph held, as its hex shows it. */
  mark: HeldMark;
  /** Whether it is snapped into a cell it may go to, drawn there by the map as a ghost placement; only the honey change follows the pointer. */
  snapped: boolean;
  /** The honey change placing it on the cell under it would make (`+78%`), or null over no such cell. */
  change: string | null;
  /** Screen pixels per SVG unit, the map's zoom; measured from the map by default. */
  scale?: () => number;
}

/**
 * The held glyph (spec 12; spec 13, The held glyph is a hex): a glyph picked
 * up or dragged, drawn at the pointer as it moves as a whole hex at the map's
 * zoom, its glyph and variety name inside, with the honey change of placing
 * it on the cell beneath beside it. Over a cell it may go to, the map draws it
 * snapped there instead. Nothing is drawn until a mouse or pen has moved, and
 * a touch forgets where it was, so on touch the glyph stays inset where it was
 * picked up.
 */
export function HeldGlyph({ pointer, mark, snapped, change, scale = mapScale }: HeldGlyphProps) {
  const at = pointer.value;
  if (!at) return null;
  const r = SIZE * scale();
  return (
    <div class="held" aria-hidden="true" style={`transform: translate(${at.x}px, ${at.y}px); --held-r: ${r.toFixed(1)}px`}>
      {!snapped && (
        <svg class="held-hex" width={(2 * r).toFixed(1)} height={(2 * r).toFixed(1)} viewBox={`${-SIZE} ${-SIZE} ${2 * SIZE} ${2 * SIZE}`}>
          <HexMark x={0} y={0} mark={mark} />
        </svg>
      )}
      {change && <span class={`held-change ${change.startsWith('−') ? 'loss' : 'gain'}`}>{change}</span>}
    </div>
  );
}
