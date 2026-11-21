import { releaseCapture } from './drag';
import {
  cellsWithin,
  HIVE_RADIUS,
  keyOf,
  PLANET_SYMBOL,
  ring,
  type CellState,
  type Content,
  type Hex,
  type Hive,
} from '../engine/engine';

/** Centre-to-corner size of one hex, in SVG units. */
const SIZE = 10;
const SQRT3 = Math.sqrt(3);

/** The centre of a flat-top hex in SVG units, the Heart at the origin. */
const centre = (c: Hex): [number, number] => [SIZE * 1.5 * c.q, SIZE * SQRT3 * (c.r + c.q / 2)];

/** The six corners of a flat-top hex of `size` around (x, y), as an SVG points list. */
function corners(x: number, y: number, size: number): string {
  return [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (Math.PI / 3) * i;
      return `${(x + size * Math.cos(a)).toFixed(2)},${(y + size * Math.sin(a)).toFixed(2)}`;
    })
    .join(' ');
}

/** An inverted (point-down) triangle around (x, y): the mark of a qliphah. */
function inverted(x: number, y: number, size: number): string {
  const h = size * 0.5;
  return `${x - h},${(y - h * 0.6).toFixed(2)} ${x + h},${(y - h * 0.6).toFixed(2)} ${x},${(y + h).toFixed(2)}`;
}

/** How a cell is drawn: its state, or unmapped when it lies beyond the arc's max radius. */
type Drawn = CellState['kind'];

const LABEL: Record<Drawn, string> = {
  heart: 'Heart',
  open: 'Open cell',
  sealed: 'Qliphah',
  unmapped: 'Unmapped',
};

/** A placed glyph: its planetary symbol in gold, its variety name beneath. */
function Mark({ x, y, content }: { x: number; y: number; content: Content }) {
  if (content.kind !== 'glyph') {
    return (
      <text class="glyph" x={x} y={y} text-anchor="middle" dominant-baseline="central">
        ◇
      </text>
    );
  }
  return (
    <>
      <text class="glyph" x={x} y={y - SIZE * 0.12} text-anchor="middle" dominant-baseline="central">
        {PLANET_SYMBOL[content.planet]}
      </text>
      <text class="variety" x={x} y={y + SIZE * 0.55} text-anchor="middle" dominant-baseline="central">
        {content.variety}
      </text>
    </>
  );
}

interface CellProps {
  hive: Hive;
  cell: Hex;
  picked: boolean;
  available: boolean;
  onClick: () => void;
  onDragStart: () => void;
  onDrop: () => void;
}

function Cell({ hive, cell, picked, available, onClick, onDragStart, onDrop }: CellProps) {
  const k = keyOf(cell);
  const state = hive.cells[k]!;
  const drawn: Drawn = ring(cell) > hive.maxRadius ? 'unmapped' : state.kind;
  const [x, y] = centre(cell);
  const content = drawn === 'open' ? hive.contents[k] : undefined;
  return (
    <g
      class={`cell ${drawn === 'sealed' ? 'qliphah' : drawn}${picked ? ' picked' : ''}${available ? ' available' : ''}`}
      data-state={drawn}
      data-cell={k}
      data-available={available}
      aria-label={content?.kind === 'glyph' ? content.variety : LABEL[drawn]}
      onClick={onClick}
      onPointerDown={(e) => {
        releaseCapture(e);
        if (content?.kind === 'glyph') onDragStart();
      }}
      onPointerUp={onDrop}
    >
      <polygon class="outline" points={corners(x, y, SIZE * 0.94)} />
      {picked && <polygon class="inset" points={corners(x, y, SIZE * 0.78)} />}
      {drawn === 'heart' && <polygon class="engraved" points={corners(x, y, SIZE * 0.7)} />}
      {drawn === 'sealed' && <polygon class="shell" points={inverted(x, y, SIZE)} />}
      {drawn === 'sealed' && state.kind === 'sealed' && state.sanctum && (
        <text class="sanctum" x={x} y={y} text-anchor="middle" dominant-baseline="central">
          {PLANET_SYMBOL[state.sanctum]}
        </text>
      )}
      {content && <Mark x={x} y={y} content={content} />}
    </g>
  );
}

const EXTENT = SIZE * (1.5 * HIVE_RADIUS + 1);
const VIEW = `${-EXTENT} ${-EXTENT} ${2 * EXTENT} ${2 * EXTENT}`;

/**
 * The hive as flat-top hexes: honey-gold strokes on near-black, qliphoth in
 * broken, dim, inverted strokes, and every cell beyond the arc's max radius
 * as unmapped darkness. Hue is reserved for qi, so nothing here carries one.
 * A picked-up glyph is drawn inset, and the cells it can go to outlined clearly.
 */
export interface HiveMapProps {
  hive: Hive;
  /** The cell whose glyph is picked up, shown inset, or null. */
  picked: Hex | null;
  /** Whether a picked glyph could go to `cell`; such cells get a clear outline. */
  available: (cell: Hex) => boolean;
  onCell: (cell: Hex) => void;
  /** Pressing on a placed glyph starts a drag of it. */
  onDragStart: (cell: Hex) => void;
  /** A drag was released over `cell`. */
  onDrop: (cell: Hex) => void;
}

export function HiveMap({ hive, picked, available, onCell, onDragStart, onDrop }: HiveMapProps) {
  const pickedKey = picked && keyOf(picked);
  return (
    <svg class="hive-map" viewBox={VIEW} role="img" aria-label="Hive">
      {cellsWithin(HIVE_RADIUS).map((c) => (
        <Cell
          key={keyOf(c)}
          hive={hive}
          cell={c}
          picked={keyOf(c) === pickedKey}
          available={available(c)}
          onClick={() => onCell(c)}
          onDragStart={() => onDragStart(c)}
          onDrop={() => onDrop(c)}
        />
      ))}
    </svg>
  );
}
