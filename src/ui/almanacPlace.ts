/**
 * Where the Almanac is open: the day, the month and the planet it shows. UI
 * state, never saved, and gone as the Almanac is left, so it opens on today
 * and on all focus.
 */
import { signal } from '@preact/signals';
import type { Planet } from '../engine/engine';

/** The day shown, as a `localDay` key, or null for today, whichever day that is by now. */
export const shownDay = signal<string | null>(null);

/** The month on the calendar (`YYYY-MM`), or null for the shown day's. */
export const shownMonth = signal<string | null>(null);

/** The planet whose page is open under the comb, or null for all focus. */
export const shownPlanet = signal<Planet | null>(null);

/** Shows `day` (null: today), its month on the calendar. */
export function showDay(day: string | null): void {
  shownDay.value = day;
  shownMonth.value = null;
}

/** Opens `planet`'s page, or closes it where it is open. */
export function pressPlanet(planet: Planet): void {
  shownPlanet.value = shownPlanet.value === planet ? null : planet;
}

/** Back to where the Almanac opens. */
export function leaveAlmanac(): void {
  showDay(null);
  shownPlanet.value = null;
}
