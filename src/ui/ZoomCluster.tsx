import type { Signal } from '@preact/signals';
import { MAP_FRAME } from './mapGeometry';
import { glideTo, navigationFor, type NavigationOptions } from './mapNavigation';
import { FIT, zoomAt, type Viewport } from './viewport';

/**
 * The cluster at the map's bottom-right: a zoom slider, its reading, and
 * Reset. Both glide.
 */
export function ZoomCluster({ viewport, options }: { viewport: Signal<Viewport>; options: NavigationOptions }) {
  const nav = navigationFor(viewport, options);
  const percent = Math.round(viewport.value.zoom * 100);
  // The thumb sits where a glide is heading, so it never trails the pointer holding it.
  const heading = Math.round((nav.target ?? viewport.value).zoom * 100);
  return (
    <div class="zoom-cluster">
      <input
        type="range"
        min="80"
        max="300"
        step="1"
        value={heading}
        aria-label="Map zoom"
        onInput={(e) => {
          // Successive slider steps compound on where the glide is heading, not where it has reached.
          const base = nav.target ?? viewport.value;
          glideTo(nav, zoomAt(base, Number((e.currentTarget as HTMLInputElement).value) / 100 / base.zoom, null, MAP_FRAME));
        }}
      />
      <output>{percent}%</output>
      <button type="button" aria-label="Reset map position and zoom" onClick={() => glideTo(nav, FIT)}>
        Reset
      </button>
    </div>
  );
}
