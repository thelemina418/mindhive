/**
 * The newest release whose notes the player has read (#699), kept in this
 * browser and never in the save, as a copy's note is (`copies.ts`). A quiet
 * dot says there are newer ones; nothing calls the player to them.
 */
import { signal } from '@preact/signals';
import { RELEASES } from './patchNotes';

const KEY = 'mindhive:notes';

function read(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

/** The version whose notes were read last, or null with none noted in this browser. */
export const notesSeen = signal(read());

/** The newest notes read, or never news to this player. */
export function noteNotes(): void {
  const newest = RELEASES[0]!.version;
  if (notesSeen.value === newest) return;
  notesSeen.value = newest;
  try {
    globalThis.localStorage?.setItem(KEY, newest);
  } catch {
    // A browser that keeps nothing remembers it for the page's life.
  }
}

/** Whether there are notes the player hasn't read: the quiet dot on the gear and on `Patch notes`. */
export const notesDue = (): boolean => notesSeen.value !== RELEASES[0]!.version;

/** As the game opens: to someone who has not focused yet all of it is new, so no release of it is news. */
export function meetNotes(credited: number): void {
  if (notesSeen.value === null && credited === 0) noteNotes();
}
