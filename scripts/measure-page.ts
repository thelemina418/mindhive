/**
 * What `npm run measure` runs inside the page (#233, #299). Each function is
 * passed to Playwright whole, so it may use nothing from outside its own
 * body.
 */
import type { Frame } from './measure-record';
import type { Region, Sample } from './measure-layout';

/**
 * Before the app loads: replaces `Math.random` with a generator seeded by
 * `seed` (mulberry32), so the new game's map is the same each run, and notes
 * the wall time the page opened, which `played` counts from.
 */
export function prepare(seed: number): void {
  (window as unknown as { measureOpened: number }).measureOpened = Date.now();
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/**
 * Samples the map once a frame for `ms` of wall time, through its data
 * attributes: each bee mark (`.bee[data-mark]`: `data-mark`, `data-at`, and
 * where it is drawn, `data-x` and `data-y`) and each struck cell
 * (`[data-struck]`, and the trace of the strike along its hexagon, `.trace.strike`).
 */
export function record(ms: number): Promise<Frame[]> {
  const frames: Frame[] = [];
  const start = performance.now();
  const sample = (at: number): Frame => ({
    ms: Math.round((at - start) * 10) / 10,
    dots: [...document.querySelectorAll('svg.map .bee[data-mark]')].map((c) => ({
      id: c.getAttribute('data-mark')!,
      at: c.getAttribute('data-at')!,
      x: Number(c.getAttribute('data-x')),
      y: Number(c.getAttribute('data-y')),
    })),
    struck: [...document.querySelectorAll('svg.map [data-cell][data-struck]')].map((g) => ({ cell: g.getAttribute('data-cell')!, notches: g.querySelectorAll('.trace.strike').length })),
  });
  return new Promise((done) => {
    const tick = (at: number) => {
      frames.push(sample(at));
      if (at - start < ms) requestAnimationFrame(tick);
      else done(frames);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * The game's time played since the page opened, ms: has the app save now (it
 * saves on `visibilitychange`) and reads the saved state's clock, which runs
 * at `?speed=`. NaN when there is no save to read.
 */
export function played(key: string): number {
  document.dispatchEvent(new Event('visibilitychange'));
  const clock = (JSON.parse(localStorage.getItem(key) ?? 'null') as { state?: { clock?: number } } | null)?.state?.clock;
  return typeof clock === 'number' ? clock - (window as unknown as { measureOpened: number }).measureOpened : NaN;
}

/**
 * Samples the hive screen's layout once a frame for `ms` of wall time (one
 * frame at least), as `step`: each region's box (null when absent), and the
 * ledger's honey (`1 204 · +2.0/s`). Each frame's time is counted from
 * `since`, the run's start (wall ms).
 */
export function sampleLayout({ regions, step, ms, since }: { regions: readonly Region[]; step: string; ms: number; since: number }): Promise<Sample[]> {
  const samples: Sample[] = [];
  const start = performance.now();
  const sample = (): Sample => ({
    step,
    ms: Date.now() - since,
    boxes: Object.fromEntries(
      regions.map(({ name, selector }) => {
        const el = document.querySelector(selector);
        if (!el) return [name, null];
        const r = el.getBoundingClientRect();
        return [name, { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }];
      }),
    ),
    honey: document.querySelector('.ledger[data-slot="honey"] .value')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  });
  return new Promise((done) => {
    const tick = (at: number) => {
      samples.push(sample());
      if (at - start < ms) requestAnimationFrame(tick);
      else done(samples);
    };
    requestAnimationFrame(tick);
  });
}
