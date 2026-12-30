import { signal } from '@preact/signals';

/**
 * The page's side of opening without a connection (ADR 0044; #679):
 * `public/sw.js` keeps the game, this starts it and asks how it stands.
 * Outside the tested seam, as `keeper.ts` is.
 */

/** Whether this browser holds the game, to open with no connection. */
export const offline = signal(false);

/** Whether this browser can keep the game at all: not over plain http, nor in some private windows. */
export const canKeep = (): boolean => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof caches !== 'undefined';

/** Looks for the page `sw.js` keeps last, so finding it means everything is kept. */
export async function lookForCopy(): Promise<void> {
  if (!canKeep()) return;
  offline.value = await caches.match('/', { cacheName: 'mindhive' }).then(Boolean, () => false);
}

/** Starts keeping the game. The save is not its business. */
export function keepGame(): void {
  if (!canKeep()) return;
  // Refused, or Next signed out: whatever was kept before stays.
  void navigator.serviceWorker.register('/sw.js').catch(() => {});
}
