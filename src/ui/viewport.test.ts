import { describe, expect, it } from 'vitest';
import { clamp, dragged, FIT, GLIDE_MS, glide, mergeWheel, PAN_THRESHOLD_PX, panBy, reveal, toWorld, unitsPerPixel, viewBox, viewRect, wheelInput, zoomAt, ZOOM_MAX, ZOOM_MIN, type Frame, type Rect, type WheelInput } from './viewport';

/** A 200×100 frame around the origin. */
const frame: Frame = { bounds: { x: -100, y: -50, width: 200, height: 100 } };

/** Whether `outer` holds `inner` whole, to float rounding. */
const holds = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.width <= outer.x + outer.width + 1e-9 && inner.y + inner.height <= outer.y + outer.height + 1e-9;
const PUSHES = [
  [1000, 0],
  [-1000, -1000],
  [1000, -1000],
  [0, 1000],
] as const;

describe('the viewport (#298)', () => {
  it('shows the whole frame when fitted', () => {
    expect(viewRect(FIT, frame)).toEqual({ x: -100, y: -50, width: 200, height: 100 });
  });

  it('zooms between 0.8 and 3 times fit', () => {
    expect(zoomAt(FIT, 10, null, frame).zoom).toBe(ZOOM_MAX);
    expect(zoomAt(FIT, 0.1, null, frame).zoom).toBe(ZOOM_MIN);
    expect(ZOOM_MIN).toBe(0.8);
    expect(ZOOM_MAX).toBe(3);
  });

  it('keeps the map point under the anchor where it was', () => {
    // At fit the point (50, 25) sits three quarters across and down; doubling the zoom keeps it there.
    expect(viewRect(zoomAt(FIT, 2, { x: 50, y: 25 }, frame), frame)).toEqual({ x: -25, y: -12.5, width: 100, height: 50 });
  });

  it('zooms about the centre with no anchor', () => {
    expect(viewRect(zoomAt(FIT, 2, null, frame), frame)).toEqual({ x: -50, y: -25, width: 100, height: 50 });
  });

  it('pans by a map distance', () => {
    expect(viewRect(panBy(zoomAt(FIT, 2, null, frame), 10, -5, frame), frame)).toEqual({ x: -40, y: -30, width: 100, height: 50 });
  });

  it('keeps the view inside the frame when zoomed in, however far it is pushed', () => {
    const zoomed = zoomAt(FIT, 3, null, frame);
    for (const [dx, dy] of PUSHES) expect(holds(frame.bounds, viewRect(panBy(zoomed, dx, dy, frame), frame)), `${dx},${dy}`).toBe(true);
    const right = viewRect(panBy(zoomed, 1000, 0, frame), frame);
    expect(right.x + right.width).toBeCloseTo(100);
  });

  it('holds the frame centred at fit, and whole in view below it, however far it is pushed', () => {
    for (const [dx, dy] of PUSHES) {
      expect(viewRect(panBy(FIT, dx, dy, frame), frame)).toEqual(frame.bounds);
      expect(holds(viewRect(panBy(zoomAt(FIT, ZOOM_MIN, null, frame), dx, dy, frame), frame), frame.bounds)).toBe(true);
    }
  });

  it('clamps a zoom out that would leave the ground behind', () => {
    const far = panBy(zoomAt(FIT, 3, null, frame), 1000, 0, frame);
    expect(viewRect(zoomAt(far, 1 / 3, { x: 10000, y: 0 }, frame), frame)).toEqual(frame.bounds);
  });

  it('pulls a view left from another frame back into this one', () => {
    const elsewhere = { zoom: 2, centre: { x: 5000, y: -5000 } };
    expect(holds(frame.bounds, viewRect(clamp(elsewhere, frame), frame))).toBe(true);
    expect(viewBox(elsewhere, frame)).toBe('0.00 -50.00 100.00 50.00');
  });

  it('reads a screen point as the map point drawn there, letterboxed', () => {
    // A 400×400 svg shows the 200×100 frame at 2px a unit, centred with 100px bands above and below.
    const screen = { left: 10, top: 20, width: 400, height: 400 };
    expect(unitsPerPixel(FIT, frame, screen)).toBe(0.5);
    expect(toWorld(FIT, frame, screen, { x: 10, y: 120 })).toEqual({ x: -100, y: -50 });
    expect(toWorld(FIT, frame, screen, { x: 410, y: 220 })).toEqual({ x: 100, y: 0 });
  });

  it('reads the wheel as a zoom, in by scrolling up, whatever its unit', () => {
    // Lines count 16px, pages the map's height; e-fold per 100px.
    expect(wheelInput({ deltaX: 0, deltaY: -100, deltaMode: 0, ctrlKey: false }, 600).factor).toBeCloseTo(Math.E);
    expect(wheelInput({ deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: false }, 600).factor).toBeCloseTo(1 / Math.E);
    expect(wheelInput({ deltaX: 0, deltaY: 2, deltaMode: 1, ctrlKey: false }, 600).factor).toBeCloseTo(Math.exp(-0.32));
    expect(wheelInput({ deltaX: 0, deltaY: -1, deltaMode: 2, ctrlKey: false }, 600).factor).toBeCloseTo(Math.exp(6));
  });

  it('reads a sideways scroll as a pan, and a pinch (Ctrl+wheel) as a zoom alone', () => {
    expect(wheelInput({ deltaX: 3, deltaY: 0, deltaMode: 0, ctrlKey: false }, 600)).toEqual({ dx: 3, dy: 0, factor: 1 });
    const pinch = wheelInput({ deltaX: 5, deltaY: -100, deltaMode: 0, ctrlKey: true }, 600);
    expect([pinch.dx, pinch.dy]).toEqual([0, 0]);
    expect(pinch.factor).toBeCloseTo(Math.E);
  });

  it("batches a frame's wheel events into one: pans add, zooms multiply", () => {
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

  it("writes the map's viewBox from the view", () => {
    expect(viewBox(FIT, frame)).toBe('-100.00 -50.00 200.00 100.00');
    expect(viewBox(zoomAt(FIT, 2, { x: 50, y: 25 }, frame), frame)).toBe('-25.00 -12.50 100.00 50.00');
  });
});

describe('a click or a drag (#298)', () => {
  it('counts a press that travels 5px or less as a click, and any further as a drag', () => {
    expect(PAN_THRESHOLD_PX).toBe(5);
    expect(dragged(0, 0)).toBe(false);
    expect(dragged(3, 4)).toBe(false);
    expect(dragged(5, 0)).toBe(false);
    expect(dragged(4, 4)).toBe(true);
    expect(dragged(0, -6)).toBe(true);
  });
});

describe('a cell focused by keyboard is panned into view (#369, #372)', () => {
  it('leaves the view alone when the cell is in it, fitted or zoomed', () => {
    expect(reveal(FIT, { x: 90, y: 40 }, 5, frame)).toBe(FIT);
    const zoomed = zoomAt(FIT, 2, null, frame);
    expect(reveal(zoomed, { x: 10, y: 10 }, 5, frame)).toBe(zoomed);
  });

  it('pans the least that brings the cell and its margin inside, on each axis', () => {
    // Zoomed ×2 on the middle: the view is x −50…50, y −25…25.
    const zoomed = zoomAt(FIT, 2, null, frame);
    expect(viewRect(reveal(zoomed, { x: 70, y: 0 }, 5, frame), frame)).toEqual({ x: -25, y: -25, width: 100, height: 50 });
    expect(viewRect(reveal(zoomed, { x: -60, y: -30 }, 5, frame), frame)).toEqual({ x: -65, y: -35, width: 100, height: 50 });
  });
});
