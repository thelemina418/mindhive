/** A fake IntersectionObserver for happy-dom, whose own never reports: the test says what comes into view. */
import { vi } from 'vitest';

class FakeObserver {
  static readonly live = new Set<FakeObserver>();
  readonly targets = new Set<Element>();
  constructor(readonly report: IntersectionObserverCallback) {
    FakeObserver.live.add(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
    FakeObserver.live.delete(this);
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

/** The height of the fake view, in pixels. */
const VIEW = 800;

/**
 * Installs the fake for the test. `show(label, ratio, height)` reports the
 * watched element named `label` as `ratio` in view, `height` pixels of it
 * (by default `ratio` of a 200-pixel entry), to every observer watching it;
 * `watched()` names the elements watched now.
 */
export function fakeIntersections() {
  FakeObserver.live.clear();
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  const named = (el: Element) => el.getAttribute('aria-label');
  return {
    show(label: string, ratio: number, height = ratio * 200) {
      for (const o of [...FakeObserver.live]) {
        for (const target of [...o.targets].filter((t) => named(t) === label)) {
          const entry = { target, isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height }, rootBounds: { height: VIEW } } as unknown as IntersectionObserverEntry;
          o.report([entry], o as unknown as IntersectionObserver);
        }
      }
    },
    watched: (): string[] => [...FakeObserver.live].flatMap((o) => [...o.targets].map((t) => named(t) ?? '')),
  };
}
