/**
 * The sheet the page is drawn on (ADR 0024; #366). style.css gives every
 * colour its value on the light sheet and on the dark one, and follows the
 * system's setting (`prefers-color-scheme`) by itself; a sheet the player
 * picks in the Almanac's settings is set here on the root, over the system's.
 */
import type { Sheet } from '../engine/engine';

/** Draws the page on `sheet`: `light` or `dark` marks the root, `system` clears the mark so the system's setting decides. */
export function drawSheet(sheet: Sheet, root: HTMLElement): void {
  if (sheet === 'system') delete root.dataset.sheet;
  else root.dataset.sheet = sheet;
}
