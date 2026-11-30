import { describe, expect, it } from 'vitest';
import { FIT, GLIDE_MS, viewBox, glide, mergeWheel, panBy, wheelInput, toWorld, unitsPerPixel, viewRect, zoomAt, ZOOM_MAX, ZOOM_MIN, type Frame, type Rect, type WheelInput } from './viewport';
import { centre, MAP_FRAME, SIZE } from './mapGeometry';
import { cellsWithin, HIVE_RADIUS } from '../engine/engine';

/** A 200×100 base frame around the origin. */
const frame: Frame = { bounds: { x: -100, y: -50, width: 200, height: 100 } };

/** Whether `outer` holds `inner` whole, to float rounding. */
const holds = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.width <= outer.x + outer.width + 1e-9 && inner.y + inner.height <= outer.y + outer.height + 1e-9;
const PUSHES = [[1000, 0], [-1000, -1000], [1000, -1000], [0, 1000]] as const;

describe('the viewport', () => {
  it('shows the whole base frame when fitted', () => {
    expect(viewRect(FIT, frame)).toEqual({ x: -100, y: -50, width: 200, height: 100 });
  });

  it('zooms between 0.8 and 3 times fit', () => {
    expect(zoomAt(FIT, 10, null, frame).zoom).toBe(ZOOM_MAX);
    expect(zoomAt(FIT, 0.1, null, frame).zoom).toBe(ZOOM_MIN);
    expect(ZOOM_MIN).toBe(0.8);
    expect(ZOOM_MAX).toBe(3);
  });

  it('keeps the world point under the anchor where it was', () => {
    // At fit the point (50, 25) sits three quarters across and down; doubling the zoom keeps it there.
    const zoomed = viewRect(zoomAt(FIT, 2, { x: 50, y: 25 }, frame), frame);
    expect(zoomed).toEqual({ x: -25, y: -12.5, width: 100, height: 50 });
  });

  it('zooms about the centre with no anchor', () => {
    expect(viewRect(zoomAt(FIT, 2, null, frame), frame)).toEqual({ x: -50, y: -25, width: 100, height: 50 });
  });

  it('pans by a world distance', () => {
    expect(viewRect(panBy(zoomAt(FIT, 2, null, frame), 10, -5, frame), frame)).toEqual({ x: -40, y: -30, width: 100, height: 50 });
  });

  it('keeps the view inside the base frame when zoomed in, however far it is pushed', () => {
    const zoomed = zoomAt(FIT, 3, null, frame);
    for (const [dx, dy] of PUSHES) expect(holds(frame.bounds, viewRect(panBy(zoomed, dx, dy, frame), frame)), `${dx},${dy}`).toBe(true);
    const right = viewRect(panBy(zoomed, 1000, 0, frame), frame);
    expect(right.x + right.width).toBeCloseTo(100);
  });

  it('holds the base frame centred at fit, and whole in view below it, however far it is pushed', () => {
    for (const [dx, dy] of PUSHES) {
      expect(viewRect(panBy(FIT, dx, dy, frame), frame)).toEqual(frame.bounds);
      expect(holds(viewRect(panBy(zoomAt(FIT, ZOOM_MIN, null, frame), dx, dy, frame), frame), frame.bounds)).toBe(true);
    }
  });

  it('clamps a zoom out that would leave the hive behind', () => {
    const far = panBy(zoomAt(FIT, 3, null, frame), 1000, 0, frame);
    // Back out to fit, anchored far off to the right: centred on the whole frame again.
    expect(viewRect(zoomAt(far, 1 / 3, { x: 10000, y: 0 }, frame), frame)).toEqual(frame.bounds);
  });

  it('keeps the map\'s centre over the hive\'s cells at every zoom, however far it is pushed', () => {
    const cells = cellsWithin(HIVE_RADIUS).map(centre);
    const [xs, ys] = [cells.map(([x]) => x), cells.map(([, y]) => y)];
    for (const zoom of [ZOOM_MIN, 1, 2, ZOOM_MAX]) {
      for (const [dx, dy] of PUSHES) {
        const v = viewRect(panBy(zoomAt(FIT, zoom, null, MAP_FRAME), dx * SIZE, dy * SIZE, MAP_FRAME), MAP_FRAME);
        const [cx, cy] = [v.x + v.width / 2, v.y + v.height / 2];
        expect(cx).toBeGreaterThanOrEqual(Math.min(...xs));
        expect(cx).toBeLessThanOrEqual(Math.max(...xs));
        expect(cy).toBeGreaterThanOrEqual(Math.min(...ys));
        expect(cy).toBeLessThanOrEqual(Math.max(...ys));
      }
    }
  });

  it('reads a screen point as the world point drawn there, letterboxed', () => {
    // A 400×400 svg shows the 200×100 frame at 2px a unit, centred with 100px bands above and below.
    const screen = { left: 10, top: 20, width: 400, height: 400 };
    expect(unitsPerPixel(FIT, frame, screen)).toBe(0.5);
    expect(toWorld(FIT, frame, screen, { x: 10, y: 120 })).toEqual({ x: -100, y: -50 });
    expect(toWorld(FIT, frame, screen, { x: 410, y: 220 })).toEqual({ x: 100, y: 0 });
  });

  it('reads a plain wheel as a pan, in pixels, whatever its unit', () => {
    // Scrolling down moves the frame down the hive; lines count 16px, pages the map's height.
    expect(wheelInput({ deltaX: 3, deltaY: 40, deltaMode: 0, ctrlKey: false }, 600)).toEqual({ dx: 3, dy: 40, factor: 1 });
    expect(wheelInput({ deltaX: 0, deltaY: 2, deltaMode: 1, ctrlKey: false }, 600)).toEqual({ dx: 0, dy: 32, factor: 1 });
    expect(wheelInput({ deltaX: 0, deltaY: -1, deltaMode: 2, ctrlKey: false }, 600)).toEqual({ dx: 0, dy: -600, factor: 1 });
  });

  it('reads Ctrl+wheel and a trackpad pinch as a zoom, in by scrolling up', () => {
    const zoomIn = wheelInput({ deltaX: 5, deltaY: -100, deltaMode: 0, ctrlKey: true }, 600);
    expect(zoomIn.dx).toBe(0);
    expect(zoomIn.dy).toBe(0);
    expect(zoomIn.factor).toBeCloseTo(Math.E);
    expect(wheelInput({ deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: true }, 600).factor).toBeCloseTo(1 / Math.E);
  });

  it('batches a frame\'s wheel events into one: pans add, zooms multiply', () => {
    const batch = [
      { dx: 2, dy: 10, factor: 1 },
      { dx: 0, dy: 0, factor: 2 },
      { dx: -1, dy: 5, factor: 1.5 },
    ].reduce<WheelInput | null>(mergeWheel, null);
    expect(batch).toEqual({ dx: 1, dy: 15, factor: 3 });
  });

  it('glides back to fit over 200ms', () => {
    const from = panBy(zoomAt(FIT, 2, null, frame), 30, 10, frame);
    expect(GLIDE_MS).toBe(200);
    expect(viewRect(glide(from, FIT, 0, frame), frame)).toEqual(viewRect(from, frame));
    const half = glide(from, FIT, 100, frame);
    expect(half.zoom).toBeGreaterThan(1);
    expect(half.zoom).toBeLessThan(2);
    expect(viewRect(glide(from, FIT, 200, frame), frame)).toEqual(viewRect(FIT, frame));
    expect(glide(from, FIT, 500, frame)).toEqual(FIT);
  });

  it('writes the map\'s viewBox from the view', () => {
    expect(viewBox(FIT, frame)).toBe('-100.00 -50.00 200.00 100.00');
    expect(viewBox(zoomAt(FIT, 2, { x: 50, y: 25 }, frame), frame)).toBe('-25.00 -12.50 100.00 50.00');
  });
});
