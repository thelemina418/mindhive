/**
 * A Grimoire entry is read when it is seen (#412, item 4): each unread entry on
 * the section's page is watched, and read the moment half of it is in view
 * (or, an entry taller than twice the view, once it fills half the view), so
 * its dot goes then, and the section's and the view's button's with the last.
 * Where the browser has no IntersectionObserver, opening the section reads
 * every entry on it, as before.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Concept } from '../engine/engine';

/** The share of an entry, or of the view, that must be in view for it to be read. */
export const SEEN = 0.5;

/** The ratios the observer reports at: every twentieth, so a tall entry is read as it comes to fill half the view. */
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/** Whether `e` shows enough of its entry to read it: half of it, or half the view. */
export function seenEnough(e: Pick<IntersectionObserverEntry, 'isIntersecting' | 'intersectionRatio' | 'intersectionRect' | 'rootBounds'>): boolean {
  if (!e.isIntersecting) return false;
  if (e.intersectionRatio >= SEEN) return true;
  const view = e.rootBounds?.height ?? 0;
  return view > 0 && e.intersectionRect.height >= SEEN * view;
}

/**
 * Reads each of `unread`, an entry on `page` (an `article[data-page]`), as it
 * comes into view. `key` names the page and what is unread on it: the
 * watch starts again when either changes.
 */
export function useReadOnSight(page: RefObject<HTMLElement | null>, unread: readonly Concept[], read: (concept: Concept) => void, key: string): void {
  const reader = useRef(read);
  reader.current = read;
  useLayoutEffect(() => {
    const root = page.current;
    if (!root || unread.length === 0) return;
    if (typeof IntersectionObserver === 'undefined') {
      for (const concept of unread) reader.current(concept);
      return;
    }
    const asked = new Set<string>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const concept = (e.target as HTMLElement).dataset.page;
          if (concept === undefined || asked.has(concept) || !seenEnough(e)) continue;
          asked.add(concept);
          watch.unobserve(e.target);
          reader.current(concept as Concept);
        }
      },
      { threshold: STEPS },
    );
    const wanted = new Set<string>(unread);
    for (const el of root.querySelectorAll<HTMLElement>('article[data-page]')) if (wanted.has(el.dataset.page!)) watch.observe(el);
    return () => watch.disconnect();
  }, [key]);
}
