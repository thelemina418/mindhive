/**
 * The last copy the player took of the save (#629): the focus credited when
 * it was taken, kept in this browser and never in the save, since it is about
 * what this browser alone holds.
 */
import { signal } from '@preact/signals';

const KEY = 'mindhive:copied';

/** Focus since the last copy that is worth another, in seconds: five hours, a few days' work. */
export const COPY_AFTER = 5 * 3600;

function read(): number | null {
  try {
    const at = Number(globalThis.localStorage?.getItem(KEY) ?? NaN);
    return Number.isFinite(at) ? at : null;
  } catch {
    return null;
  }
}

/** The focus credited at the last copy, in seconds, or null with none taken. */
export const copiedAt = signal(read());

/** A copy taken with `credited` seconds of focus in it. */
export function noteCopy(credited: number): void {
  copiedAt.value = credited;
  try {
    globalThis.localStorage?.setItem(KEY, String(credited));
  } catch {
    // A browser that keeps nothing remembers it for the page's life.
  }
}

/** Focus the save holds that no copy does, in seconds. A copy with more in it was of a game since cleared. */
export const sinceCopy = (credited: number): number => (copiedAt.value !== null && copiedAt.value <= credited ? credited - copiedAt.value : credited);

/** Whether a copy is worth taking: the quiet dot on the Almanac's button and on Save. */
export const copyDue = (credited: number): boolean => sinceCopy(credited) >= COPY_AFTER;
