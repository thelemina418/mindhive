/**
 * The map's pan and zoom wiring, recovered from the game as built: pointer,
 * wheel and pinch input, and the glide back to fit. The numbers live in
 * `viewport.ts`. It works in every mode of play, and nothing here is saved
 * or dispatched: pan and zoom are never tending actions. A drag that starts
 * on a cell the map says carries (a building or site, in tending; spec 04,
 * Placement and sites; else a talisman, spec 07) carries it instead of panning, and hands the cell it
 * is let go on to `onCarry`, which dispatches the move. A drag that starts
 * on a cell the map says traces (the hive's ground beside hers, in tending;
 * spec 04, The beeline) hands each cell it passes over to `trace.over`, and
 * its end to `trace.end`, instead of panning.
 */
import type { Signal } from '@preact/signals';
import { dragged, glide, mergeWheel, panBy, toWorld, unitsPerPixel, wheelInput, zoomAt, type Frame, type Point, type Viewport, type WheelInput } from './viewport';

/** A drag that carries what stands or is marked on a cell: whether one starting on `key` does, and what letting it go on `to` does. */
export interface Carry {
  readonly carries: (key: string) => boolean;
  readonly onCarry: (from: string, to: string) => void;
  /** A drag that draws the beeline: whether one starting on `key` does, each cell passed over, and its end, let go (`true`) or cancelled. None when absent. */
  readonly trace?: Trace;
}

/** A drag that draws through the cells it passes over. */
export interface Trace {
  readonly starts: (key: string) => boolean;
  readonly start: (key: string) => void;
  readonly over: (key: string) => void;
  readonly end: (letGo: boolean) => void;
}

/** One map's navigation: the viewport, the frame it is read against, and the glide toward a chosen view. */
export interface Navigator {
  viewport: Signal<Viewport>;
  /** The shell's ground the map is fitted to, refreshed each render. */
  frame: Frame;
  /** What a drag from a cell may carry, refreshed each render; null when nothing is carried. */
  carry: Carry | null;
  /** Where a glide in flight is heading, else null. */
  target: Viewport | null;
  tick: number | null;
}

const navigators = new WeakMap<Signal<Viewport>, Navigator>();

/** The navigation for `viewport`, made on first use; its frame and carry refreshed each render. */
export const navigationFor = (viewport: Signal<Viewport>, frame: Frame, carry: Carry | null = null): Navigator => {
  let nav = navigators.get(viewport);
  if (!nav) navigators.set(viewport, (nav = { viewport, frame, carry, target: null, tick: null }));
  nav.frame = frame;
  nav.carry = carry;
  return nav;
};

/** The map cell's key at or around `target`, or null off the cells. */
export const cellAt = (target: EventTarget | Element | null): string | null =>
  target instanceof Element ? (target.closest('svg.map [data-cell]')?.getAttribute('data-cell') ?? null) : null;

/** Sets the viewport now, ending any glide. */
function jump(nav: Navigator, next: Viewport): void {
  if (nav.tick !== null) cancelAnimationFrame(nav.tick);
  nav.tick = null;
  nav.target = null;
  nav.viewport.value = next;
}

/** Whether the player asks for reduced motion: a glide then jumps. */
export const still = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Glides to `to` over 200ms; under reduced motion, jumps. */
export function glideTo(nav: Navigator, to: Viewport): void {
  if (still() || typeof requestAnimationFrame !== 'function') return jump(nav, to);
  if (nav.tick !== null) cancelAnimationFrame(nav.tick);
  const from = nav.viewport.value;
  nav.target = to;
  let start: number | null = null;
  const step = (time: number) => {
    start ??= time;
    const next = glide(from, to, time - start, nav.frame);
    nav.viewport.value = next;
    nav.tick = next === to ? null : requestAnimationFrame(step);
    if (nav.tick === null) nav.target = null;
  };
  nav.tick = requestAnimationFrame(step);
}

/** Stable ref callbacks, one per viewport, so a re-render never rebinds. */
const refs = new WeakMap<Signal<Viewport>, (el: SVGSVGElement | null) => void>();

/** The ref for the map's svg: binds pan and zoom to it on mount and unbinds on unmount. */
export function navigationRef(nav: Navigator): (el: SVGSVGElement | null) => void {
  let ref = refs.get(nav.viewport);
  if (!ref) {
    let unbind: (() => void) | null = null;
    ref = (el) => {
      unbind?.();
      unbind = el ? bind(el, nav) : null;
    };
    refs.set(nav.viewport, ref);
  }
  return ref;
}

function bind(svg: SVGSVGElement, nav: Navigator): () => void {
  const cleanups: (() => void)[] = [];
  const listen = (target: EventTarget, type: string, handler: (e: never) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, handler as EventListener, opts);
    cleanups.push(() => target.removeEventListener(type, handler as EventListener, opts));
  };
  const screen = () => {
    const rect = svg.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  };
  const units = () => {
    const s = screen();
    return s ? unitsPerPixel(nav.viewport.value, nav.frame, s) : 1;
  };
  /** Pans the view by a screen distance: positive moves the view right and down, over the ground. */
  const panPixels = (dx: number, dy: number) => {
    const u = units();
    jump(nav, panBy(nav.viewport.value, dx * u, dy * u, nav.frame));
  };
  /** Zooms keeping the map point under screen point `at` where it is. */
  const zoomPixels = (factor: number, at: Point) => {
    const s = screen();
    const anchor = s ? toWorld(nav.viewport.value, nav.frame, s, at) : null;
    jump(nav, zoomAt(nav.viewport.value, factor, anchor, nav.frame));
  };

  // A drag past the threshold, or a pinch, swallows the click its release would make: it never counts as a click on a cell.
  let swallow = false;
  listen(
    svg,
    'click',
    (e: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true },
  );

  // Wheel input, batched once per frame: the wheel and a pinch zoom at the cursor, a sideways scroll pans.
  let batch: WheelInput | null = null;
  let at: Point = { x: 0, y: 0 };
  let wheelTick: number | null = null;
  const flushWheel = () => {
    wheelTick = null;
    const next = batch;
    batch = null;
    if (!next) return;
    if (next.dx !== 0 || next.dy !== 0) panPixels(next.dx, next.dy);
    if (next.factor !== 1) zoomPixels(next.factor, at);
  };
  listen(
    svg,
    'wheel',
    (e: WheelEvent) => {
      e.preventDefault();
      batch = mergeWheel(batch, wheelInput(e, screen()?.height ?? 0));
      at = { x: e.clientX, y: e.clientY };
      if (typeof requestAnimationFrame !== 'function') return flushWheel();
      wheelTick ??= requestAnimationFrame(flushWheel);
    },
    { passive: false },
  );
  cleanups.push(() => {
    if (wheelTick !== null) cancelAnimationFrame(wheelTick);
  });

  // Touch fingers down on the map, for the two-finger pinch.
  const fingers = new Map<number, Point>();
  let pinching = false;
  // A press, the cell whose building or site it carries (null when a drag from it pans), and whether it draws the beeline.
  let press: { id: number; x: number; y: number; moved: boolean; carrying: string | null; tracing: boolean } | null = null;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2, distance: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
  };

  listen(svg, 'pointerdown', (e: PointerEvent) => {
    swallow = false;
    if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size >= 2) {
      // A second finger takes over from a one-finger pan.
      pinching = true;
      press = null;
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    const at = cellAt(e.target);
    const carrying = at !== null && nav.carry?.carries(at) ? at : null;
    const tracing = carrying === null && at !== null && nav.carry?.trace?.starts(at) === true;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, carrying, tracing };
    if (tracing) nav.carry!.trace!.start(at);
  });

  listen(
    document,
    'pointermove',
    (e: PointerEvent) => {
      if (pinching && fingers.has(e.pointerId) && fingers.size >= 2) {
        const before = spread();
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const after = spread();
        // The ground follows the fingers, so the view moves the other way.
        panPixels(before.x - after.x, before.y - after.y);
        if (before.distance > 0) zoomPixels(after.distance / before.distance, after);
        e.preventDefault();
        return;
      }
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!press || press.id !== e.pointerId || pinching) return;
      const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
      if (!press.moved && !dragged(dx, dy)) return;
      press.moved = true;
      e.preventDefault();
      if (press.carrying !== null) return svg.classList.add('carrying');
      if (press.tracing) {
        const over = cellAt(document.elementFromPoint?.(e.clientX, e.clientY) ?? null);
        if (over !== null) nav.carry?.trace?.over(over);
        return svg.classList.add('tracing');
      }
      svg.classList.add('panning');
      panPixels(-dx, -dy);
      press.x = e.clientX;
      press.y = e.clientY;
    },
    { passive: false },
  );

  const finish = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (pinching || press?.moved) swallow = true;
    if (fingers.size === 0) pinching = false;
    if (press?.id === e.pointerId) {
      // A carry let go on another cell moves what it carried there.
      const to = press.moved && press.carrying !== null && e.type === 'pointerup' ? cellAt(document.elementFromPoint?.(e.clientX, e.clientY) ?? null) : null;
      if (to !== null && to !== press.carrying) nav.carry?.onCarry(press.carrying!, to);
      if (press.tracing) nav.carry?.trace?.end(press.moved && e.type === 'pointerup');
      press = null;
      svg.classList.remove('panning', 'carrying', 'tracing');
    }
  };
  listen(document, 'pointerup', finish);
  listen(document, 'pointercancel', finish);

  return () => {
    for (const cleanup of cleanups) cleanup();
    svg.classList.remove('panning', 'carrying', 'tracing');
  };
}
