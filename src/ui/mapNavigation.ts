/** The map's pan and zoom wiring: pointer, wheel and Space input, and the glide. Pure logic lives in `viewport.ts`. */
import type { ReadonlySignal, Signal } from '@preact/signals';
import { MAP_FRAME } from './mapGeometry';
import {
  glide,
  mergeWheel,
  panBy,
  toWorld,
  unitsPerPixel,
  wheelInput,
  zoomAt,
  type Point,
  type Viewport,
  type WheelInput,
} from './viewport';

/** How far, in CSS pixels, a press must travel before it pans: shorter is a click. */
const PAN_THRESHOLD_PX = 5;

/** What the map's navigation reads and writes beyond its viewport. */
export interface NavigationOptions {
  /** Reduced motion: Reset and the slider jump instead of gliding. */
  still?: ReadonlySignal<boolean>;
  /** A second finger takes over: the glyph drag under way, if any, is dropped. */
  cancelDrag: () => void;
}

/** One map's navigation: the viewport, and the glide toward a chosen one. */
export interface Navigator {
  viewport: Signal<Viewport>;
  options: NavigationOptions;
  /** Where a glide in flight is heading, else null. */
  target: Viewport | null;
  frame: number | null;
}

const navigators = new WeakMap<Signal<Viewport>, Navigator>();

/** The navigation for `viewport`, made on first use; `options` refreshed each render. */
export const navigationFor = (viewport: Signal<Viewport>, options: NavigationOptions): Navigator => {
  let nav = navigators.get(viewport);
  if (!nav) navigators.set(viewport, (nav = { viewport, options, target: null, frame: null }));
  nav.options = options;
  return nav;
};

/** Sets the viewport now, ending any glide. */
function jump(nav: Navigator, next: Viewport): void {
  if (nav.frame !== null) cancelAnimationFrame(nav.frame);
  nav.frame = null;
  nav.target = null;
  nav.viewport.value = next;
}

/** Glides to `to` over 200ms; under reduced motion, jumps. */
export function glideTo(nav: Navigator, to: Viewport): void {
  if (nav.options.still?.value || typeof requestAnimationFrame !== 'function') return jump(nav, to);
  if (nav.frame !== null) cancelAnimationFrame(nav.frame);
  const from = nav.viewport.value;
  nav.target = to;
  let start: number | null = null;
  const step = (time: number) => {
    start ??= time;
    const next = glide(from, to, time - start, MAP_FRAME);
    nav.viewport.value = next;
    nav.frame = next === to ? null : requestAnimationFrame(step);
    if (nav.frame === null) nav.target = null;
  };
  nav.frame = requestAnimationFrame(step);
}

/** Whether a key press belongs to a control, not to the map. */
const editing = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('input, textarea, select, button, a, [contenteditable], [role=button], [role=slider], [role=dialog], dialog') !== null;

/** Stable ref callbacks, one per viewport, so a re-render never rebinds. */
const refs = new WeakMap<Signal<Viewport>, (el: HTMLElement | null) => void>();

/**
 * The ref for the map's container: binds pan and zoom to it on mount and
 * unbinds on unmount. Works in every mode; nothing here is saved.
 */
export function navigationRef(viewport: Signal<Viewport>, options: NavigationOptions): (el: HTMLElement | null) => void {
  const nav = navigationFor(viewport, options);
  let ref = refs.get(viewport);
  if (!ref) {
    let unbind: (() => void) | null = null;
    ref = (el) => {
      unbind?.();
      unbind = el ? bind(el, nav) : null;
    };
    refs.set(viewport, ref);
  }
  return ref;
}

function bind(el: HTMLElement, nav: Navigator): () => void {
  const cleanups: (() => void)[] = [];
  const listen = <K extends string>(target: EventTarget, type: K, handler: (e: never) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, handler as EventListener, opts);
    cleanups.push(() => target.removeEventListener(type, handler as EventListener, opts));
  };
  const svg = (): SVGSVGElement | null => el.querySelector('svg.hive-map');
  const screen = () => {
    const rect = svg()?.getBoundingClientRect();
    return rect && rect.width > 0 && rect.height > 0 ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  };
  const units = () => {
    const s = screen();
    return s ? unitsPerPixel(nav.viewport.value, MAP_FRAME, s) : 1;
  };
  /** Pans the frame by a screen distance: positive moves the frame right and down, over the hive. */
  const panPixels = (dx: number, dy: number) => {
    const u = units();
    jump(nav, panBy(nav.viewport.value, dx * u, dy * u, MAP_FRAME));
  };
  /** Zooms keeping the world point under screen point `at` where it is. */
  const zoomPixels = (factor: number, at: Point) => {
    const s = screen();
    const anchor = s ? toWorld(nav.viewport.value, MAP_FRAME, s, at) : null;
    jump(nav, zoomAt(nav.viewport.value, factor, anchor, MAP_FRAME));
  };

  // A pan or pinch swallows the click its release would make.
  let swallow = false;
  listen(el, 'click', (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true });

  // Space held: any drag on the map pans, even from a glyph.
  let space = false;
  listen(document, 'keydown', (e: KeyboardEvent) => {
    if (e.code !== 'Space' || editing(e.target)) return;
    space = true;
    el.classList.add('pan-ready');
    e.preventDefault();
  });
  const releaseSpace = () => {
    space = false;
    el.classList.remove('pan-ready');
  };
  listen(document, 'keyup', (e: KeyboardEvent) => e.code === 'Space' && releaseSpace());
  listen(window, 'blur', releaseSpace);

  // Wheel input, batched once per frame: Ctrl+wheel and a pinch zoom at the cursor, any other wheel pans.
  let batch: WheelInput | null = null;
  let at: Point = { x: 0, y: 0 };
  let wheelFrame: number | null = null;
  const flushWheel = () => {
    wheelFrame = null;
    const next = batch;
    batch = null;
    if (!next) return;
    if (next.dx !== 0 || next.dy !== 0) panPixels(next.dx, next.dy);
    if (next.factor !== 1) zoomPixels(next.factor, at);
  };
  listen(el, 'wheel', (e: WheelEvent) => {
    if (!(e.target instanceof Element) || !e.target.closest('svg.hive-map')) return;
    e.preventDefault();
    batch = mergeWheel(batch, wheelInput(e, screen()?.height ?? 0));
    at = { x: e.clientX, y: e.clientY };
    wheelFrame ??= requestAnimationFrame(flushWheel);
  }, { passive: false });
  cleanups.push(() => {
    if (wheelFrame === null) return;
    cancelAnimationFrame(wheelFrame);
  });

  // Touch fingers down on the map, for the two-finger pinch.
  const fingers = new Map<number, Point>();
  let pinching = false;
  let press: { id: number; x: number; y: number; moved: boolean } | null = null;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2, distance: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
  };

  listen(el, 'pointerdown', (e: PointerEvent) => {
    const target = e.target as Element;
    if (!target.closest?.('svg.hive-map')) return;
    swallow = false;
    if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size >= 2) {
      // A second finger takes over from a glyph drag or a one-finger pan.
      nav.options.cancelDrag();
      pinching = true;
      press = null;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.button !== 0) return;
    // A drag from a glyph moves the glyph; from anywhere else on the map, or with Space held, it pans.
    if (!space && target.closest('[data-content]')) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    if (space) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, { capture: true });

  listen(document, 'pointermove', (e: PointerEvent) => {
    if (pinching && fingers.has(e.pointerId) && fingers.size >= 2) {
      const before = spread();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const after = spread();
      // Drag-sense: the hive follows the fingers, so the frame moves the other way.
      panPixels(before.x - after.x, before.y - after.y);
      if (before.distance > 0) zoomPixels(after.distance / before.distance, after);
      e.preventDefault();
      return;
    }
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!press || press.id !== e.pointerId || pinching) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    if (!press.moved && Math.hypot(dx, dy) <= PAN_THRESHOLD_PX) return;
    press.moved = true;
    el.classList.add('panning');
    panPixels(-dx, -dy);
    press.x = e.clientX;
    press.y = e.clientY;
    e.preventDefault();
  }, { passive: false });

  const finish = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (pinching || press?.moved) swallow = true;
    if (fingers.size === 0) pinching = false;
    if (press?.id === e.pointerId) {
      press = null;
      el.classList.remove('panning');
    }
  };
  listen(document, 'pointerup', finish);
  listen(document, 'pointercancel', finish);

  return () => {
    for (const cleanup of cleanups) cleanup();
    releaseSpace();
    el.classList.remove('panning');
  };
}
