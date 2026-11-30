/**
 * The map's viewport (pan and zoom), ported from Flowsynth before its design
 * reset: pure numbers, no DOM. The map's `viewBox` is the only lens; zoom
 * shrinks the base frame around the pan centre, and world coordinates never
 * move. UI state, never saved.
 */

/** A rectangle in SVG units. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A point in SVG units, or on screen in CSS pixels. */
export interface Point {
  x: number;
  y: number;
}

/** What the viewport frames: the map's base view at fit, the whole hive, which pan and zoom keep in frame (`clamp`). */
export interface Frame {
  bounds: Rect;
}

/** A zoom, 1 at fit, and the world point held at the frame's centre; a null centre is the base frame's own. */
export interface Viewport {
  zoom: number;
  centre: Point | null;
}

/** Zoom limits, as multiples of fit: a hair below fit, and comfortably inside a cell. */
export const ZOOM_MIN = 0.8;
export const ZOOM_MAX = 3;

/** The fitted viewport: the whole base frame, as `Reset` returns to. */
export const FIT: Viewport = { zoom: 1, centre: null };

const clampZoom = (zoom: number): number => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));

/** The world rectangle the viewport shows. */
export function viewRect(viewport: Viewport, frame: Frame): Rect {
  const { bounds } = frame;
  const zoom = clampZoom(viewport.zoom);
  const width = bounds.width / zoom;
  const height = bounds.height / zoom;
  const centre = viewport.centre ?? { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  return { x: centre.x - width / 2, y: centre.y - height / 2, width, height };
}

/** The world point the viewport holds at its centre. */
const centreOf = (viewport: Viewport, frame: Frame): Point => {
  const view = viewRect(viewport, frame);
  return { x: view.x + view.width / 2, y: view.y + view.height / 2 };
};

/**
 * Zooms by `factor`, keeping one world point fixed on screen: the `anchor`
 * (under the cursor, or between two fingers), else the centre.
 */
export function zoomAt(viewport: Viewport, factor: number, anchor: Point | null, frame: Frame): Viewport {
  const from = clampZoom(viewport.zoom);
  const zoom = clampZoom(from * factor);
  const centre = centreOf(viewport, frame);
  const at = anchor ?? centre;
  const kept = 1 - from / zoom;
  return clamp({ zoom, centre: { x: centre.x + (at.x - centre.x) * kept, y: centre.y + (at.y - centre.y) * kept } }, frame);
}

/** Pans the view by a world distance: positive `dx` moves the frame right, over the hive. */
export function panBy(viewport: Viewport, dx: number, dy: number, frame: Frame): Viewport {
  const centre = centreOf(viewport, frame);
  return clamp({ zoom: clampZoom(viewport.zoom), centre: { x: centre.x + dx, y: centre.y + dy } }, frame);
}

/**
 * Keeps the hive in frame, on each axis: zoomed in, the view stays inside
 * the base frame, so the hive fills it however far it is pushed; at fit and
 * below, the whole base frame stays in view, centred at fit. The centre may
 * stray from the base frame's own by the difference between the two halves.
 */
function clamp(viewport: Viewport, frame: Frame): Viewport {
  const { bounds } = frame;
  const view = viewRect(viewport, frame);
  const axis = (centre: number, start: number, span: number, viewSpan: number): number => {
    const mid = start + span / 2;
    const slack = Math.abs(span - viewSpan) / 2;
    return Math.min(mid + slack, Math.max(mid - slack, centre));
  };
  const centre = {
    x: axis(view.x + view.width / 2, bounds.x, bounds.width, view.width),
    y: axis(view.y + view.height / 2, bounds.y, bounds.height, view.height),
  };
  return { zoom: viewport.zoom, centre };
}

/** Where the map's svg sits on screen, in CSS pixels. */
export interface Screen {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** SVG units per CSS pixel at this viewport: the svg fits the view whole (`xMidYMid meet`). */
export function unitsPerPixel(viewport: Viewport, frame: Frame, screen: Screen): number {
  const view = viewRect(viewport, frame);
  const scale = Math.min(screen.width / view.width, screen.height / view.height);
  return scale > 0 ? 1 / scale : 1;
}

/** The world point drawn at screen point `at`, the view centred in the svg. */
export function toWorld(viewport: Viewport, frame: Frame, screen: Screen, at: Point): Point {
  const centre = centreOf(viewport, frame);
  const units = unitsPerPixel(viewport, frame, screen);
  return {
    x: centre.x + (at.x - screen.left - screen.width / 2) * units,
    y: centre.y + (at.y - screen.top - screen.height / 2) * units,
  };
}

/** A wheel event read as a pan of the frame, in CSS pixels, and a zoom factor. */
export interface WheelInput {
  dx: number;
  dy: number;
  factor: number;
}

/** CSS pixels in a wheel line: browsers that scroll by lines mean roughly a line of text. */
const LINE_PX = 16;

/** How sharply Ctrl+wheel zooms: e-fold per 100px scrolled. */
const ZOOM_PER_PX = 0.01;

/**
 * A wheel event, normalised to pixels: Ctrl+wheel (and a trackpad pinch,
 * which browsers send as one) zooms, in by scrolling up; any other wheel,
 * and a two-finger trackpad scroll, pans. A page counts the map's height.
 */
export function wheelInput(
  event: { deltaX: number; deltaY: number; deltaMode: number; ctrlKey: boolean },
  pageHeight: number,
): WheelInput {
  const unit = event.deltaMode === 1 ? LINE_PX : event.deltaMode === 2 ? pageHeight : 1;
  if (event.ctrlKey) return { dx: 0, dy: 0, factor: Math.exp(-event.deltaY * unit * ZOOM_PER_PX) };
  return { dx: event.deltaX * unit, dy: event.deltaY * unit, factor: 1 };
}

/** Folds one wheel event into a frame's batch: pans add, zooms multiply. */
export function mergeWheel(batch: WheelInput | null, next: WheelInput): WheelInput {
  if (!batch) return next;
  return { dx: batch.dx + next.dx, dy: batch.dy + next.dy, factor: batch.factor * next.factor };
}

/** How long Reset and a slider change glide, in ms. Reduced motion jumps instead. */
export const GLIDE_MS = 200;

/**
 * The viewport `elapsed` ms into a glide from `from` to `to`, eased out; at
 * or past `GLIDE_MS` it is `to` itself. Zoom eases in proportion, so each
 * step looks alike at any zoom.
 */
export function glide(from: Viewport, to: Viewport, elapsed: number, frame: Frame): Viewport {
  if (elapsed >= GLIDE_MS) return to;
  const t = 1 - (1 - Math.max(0, elapsed) / GLIDE_MS) ** 3;
  const [a, b] = [centreOf(from, frame), centreOf(to, frame)];
  const [za, zb] = [clampZoom(from.zoom), clampZoom(to.zoom)];
  return { zoom: za * (zb / za) ** t, centre: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } };
}

/** The map's `viewBox` attribute for this viewport. */
export function viewBox(viewport: Viewport, frame: Frame): string {
  const { x, y, width, height } = viewRect(viewport, frame);
  return [x, y, width, height].map((n) => n.toFixed(2)).join(' ');
}
