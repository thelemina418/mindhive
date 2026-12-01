/**
 * Motion (spec 09): only where something is changing. Qi along its routes, the
 * bar's progress line, a 150ms fade when a cell or tab changes state, and the
 * Inspector fading its contents in. Reduced motion keeps the progress line only.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { advance, apply, initialState, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { cssRules } from './css.test-helper';
import { findAll } from './vnode.test-helper';
import type { Inspected } from './Inspector';
import { HiveMap } from './HiveMap';
import { centre } from './mapGeometry';
import type { Route } from '../engine/routing';

const rules = cssRules();
const plain = rules.filter((r) => !r.media);
/** The rules outside any at-rule whose selector list includes exactly `sel`. */
const rulesFor = (sel: string) => plain.filter((r) => r.sel.split(',').map((s) => s.trim()).includes(sel));
const fades = (sel: string) => rulesFor(sel).some((r) => /transition\s*:[^;]*\b150ms\b/.test(r.body));

const props = (s: GameState, extra: Record<string, unknown> = {}) => ({
  state: signal(s),
  dispatch: () => {},
  now: () => 0,
  picked: signal(null),
  drag: signal(null),
  inspected: signal<Inspected | null>(null),
  begin: signal(null),
  ...extra,
});
const focusing = () => {
  const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  return advance(startFocus(s, 0, 50), 60, 'focus');
};

describe('a change of state', () => {
  it('fades over 150ms on a map cell’s outline and marks', () => {
    for (const sel of ['.cell .outline', '.cell text']) expect(fades(sel), sel).toBe(true);
  });

  it('fades over 150ms on a tab, a planet-row control and a Zodiac cell', () => {
    for (const sel of ['.tabs button', '.planet-row button', '.zodiac button']) expect(fades(sel), sel).toBe(true);
  });

  it('never takes longer than 150ms, and nothing moves by transform (no bounce, no entrance choreography)', () => {
    const timed = rules.flatMap((r) => [...r.body.matchAll(/(?:transition|animation)\s*:([^;]+)/g)].map((m) => m[1]!));
    const durations = timed.flatMap((t) => [...t.matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)].map(([, n, u]) => Number(n) * (u === 's' ? 1000 : 1)));
    expect(durations.filter((d) => d > 150)).toEqual([]);
    expect(timed.filter((t) => /transform|\btop\b|\bleft\b|margin/.test(t))).toEqual([]);
  });
});

describe('the tab panel', () => {
  it('fades its contents in when the open tab changes, keyed by that tab', () => {
    const panel = findAll(App(props(initialState())), (n) => n.props.id === 'tab-panel')[0]!;
    expect(panel.key).toBe('zodiac');
    expect(rulesFor('.tab-panel').some((r) => /animation\s*:[^;]*150ms/.test(r.body))).toBe(true);
  });
});

describe('the Inspector', () => {
  it('fades its contents in when what it reads changes, one face per selection', () => {
    const asides = (s: GameState, inspected: Inspected | null) =>
      findAll(App(props(s, { inspected: signal(inspected) })), (n) => n.type === 'aside' && n.props.class === 'inspector');
    const heart = asides(initialState(), null)[0]!;
    const other = asides(initialState(), { q: 1, r: 0 })[0]!;
    expect(heart.key).toBeTruthy();
    expect(other.key).not.toBe(heart.key);
    expect(asides(initialState(), { q: 0, r: 0 })[0]!.key).toBe(heart.key);
    expect(rulesFor('.inspector').some((r) => /animation\s*:[^;]*150ms/.test(r.body))).toBe(true);
  });
});

describe('qi in focus', () => {
  const twoRoutes: Route[] = [
    { source: { q: 2, r: 0 }, cells: [{ q: 2, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 0 }], tints: [null, 'Water', 'Water'] },
    { source: { q: 0, r: 2 }, cells: [{ q: 0, r: 2 }, { q: 0, r: 1 }, { q: 0, r: 0 }], tints: [null, null, null] },
  ];
  const renderMap = (still = false) =>
    render(
      <HiveMap
        hive={initialState().hive}
        picked={null}
        inspected={null}
        available={() => false}
        onCell={() => {}}
        onDragStart={() => {}}
        onDrop={() => {}}
        routes={twoRoutes}
        paths={[]}
        onPath={() => {}}
        still={still}
      />,
    );
  const dots = (html: string) => [...html.matchAll(/<circle class="qi[^"]*"[^>]*data-source="([^"]+)"[^>]*>(.*?)<\/circle>/g)].map(([, source, inner]) => ({ source: source!, inner: inner! }));
  const attr = (html: string, tag: string, name: string) => html.match(new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]*)"`))?.[1];

  it('fades each dot out of sight between its turns, in time with its motion', () => {
    const all = dots(renderMap());
    expect(all.length).toBe(4);
    for (const { inner } of all) {
      expect(inner).toContain('<animateMotion');
      expect(attr(inner, 'animate', 'attributeName')).toBe('opacity');
      expect(attr(inner, 'animate', 'dur')).toBe(attr(inner, 'animateMotion', 'dur'));
      expect(attr(inner, 'animate', 'repeatCount')).toBe('indefinite');
      expect(attr(inner, 'animateMotion', 'repeatCount')).toBe('indefinite');
      expect(attr(inner, 'animateMotion', 'calcMode')).toBe('linear');
      const values = attr(inner, 'animate', 'values')!.split(';').map(Number);
      const times = attr(inner, 'animate', 'keyTimes')!.split(';').map(Number);
      expect(values.length).toBe(times.length);
      expect([values[0], values.at(-1)]).toEqual([0, 0]);
      expect([times[0], times.at(-1)]).toEqual([0, 1]);
      expect(Math.max(...values)).toBe(1);
    }
  });

  /** The value a linear SMIL track (`values` and `keyTimes`, as rendered) takes at time `at`, 0 to 1 of its cycle. */
  const sample = (inner: string, tag: string, at: number): number[] => {
    const values = attr(inner, tag, 'values')!.split(';').map((v) => v.split(',').map(Number));
    const times = attr(inner, tag, 'keyTimes')!.split(';').map(Number);
    const j = times.findIndex((k, n) => n > 0 && k >= at);
    const [t0, t1] = [times[j - 1]!, times[j]!];
    const f = t1 === t0 ? 1 : (at - t0) / (t1 - t0);
    return values[j - 1]!.map((v, d) => v + (values[j]![d]! - v) * f);
  };

  it('relays one dot along each route: each step’s dot is out only in its own share of the cycle, at its own step', () => {
    const route = dots(renderMap()).filter((d) => d.source === '2,0');
    expect(route.length).toBe(2);
    const durs = new Set(route.map((d) => attr(d.inner, 'animate', 'dur')));
    expect(durs.size).toBe(1);
    const cells = twoRoutes[0]!.cells!;
    route.forEach((_, slot) => {
      const at = (slot + 0.5) / route.length;
      const opaque = route.map((d) => sample(d.inner, 'animate', at)[0]!);
      expect(opaque.map((o, i) => (i === slot ? o === 1 : o === 0))).toEqual(route.map(() => true));
      const [[x1, y1], [x2, y2]] = [centre(cells[slot]!), centre(cells[slot + 1]!)];
      const [x, y] = sample(route[slot]!.inner, 'animateMotion', at);
      expect(x).toBeCloseTo((x1 + x2) / 2, 1);
      expect(y).toBeCloseTo((y1 + y2) / 2, 1);
    });
  });

  it('puts each route out of phase with the others, every step of a route in phase, the same every render', () => {
    const begins = (html: string) =>
      dots(html).map(({ source, inner }) => ({ source, motion: attr(inner, 'animateMotion', 'begin'), fade: attr(inner, 'animate', 'begin') }));
    const first = begins(renderMap());
    for (const b of first) expect(b.motion).toBe(b.fade);
    const bySource = new Map<string, Set<string | undefined>>();
    for (const b of first) bySource.set(b.source, (bySource.get(b.source) ?? new Set()).add(b.motion));
    expect([...bySource.values()].map((s) => s.size)).toEqual([1, 1]);
    const [a, b] = [...bySource.values()].map((s) => [...s][0]);
    expect(a).not.toBe(b);
    expect(begins(renderMap())).toEqual(first);
  });

  it('holds still, opaque and unanimated, under reduced motion', () => {
    const html = renderMap(true);
    expect(html).not.toMatch(/<animate/);
    expect(dots(html).length).toBe(4);
    expect(html).not.toMatch(/<circle class="qi[^"]*"[^>]*opacity="0"/);
    const [[x1, y1], [x2, y2]] = [centre({ q: 2, r: 0 }), centre({ q: 1, r: 0 })];
    expect(html).toContain(`cx="${((x1 + x2) / 2).toFixed(2)}" cy="${((y1 + y2) / 2).toFixed(2)}"`);
  });
});

describe('reduced motion', () => {
  const reduced = rules.filter((r) => r.media?.includes('prefers-reduced-motion: reduce'));

  it('stops every transition and animation of the page', () => {
    const all = reduced.find((r) => r.sel.split(',').map((s) => s.trim()).includes('*'));
    expect(all?.body).toMatch(/transition\s*:\s*none/);
    expect(all?.body).toMatch(/animation\s*:\s*none/);
  });

  it('holds the qi still on its routes, where it otherwise moves', () => {
    const moving = render(<App {...props(focusing())} />);
    expect(moving).toContain('<animateMotion');
    const still = render(<App {...props(focusing(), { still: signal(true) })} />);
    expect(still).not.toContain('<animateMotion');
    expect(still.match(/<circle class="qi[^"]*"[^>]*>/g)!.length).toBe(moving.match(/<circle class="qi[^"]*"[^>]*>/g)!.length);
    expect(still).toMatch(/<circle class="qi[^"]*"[^>]*\bcx="[-\d.]+"/);
  });

  it('keeps the progress line, which follows the clock frame by frame rather than by a transition', () => {
    const bar = render(<App {...props(focusing(), { still: signal(true) })} />);
    expect(bar).toMatch(/class="progress"[^>]*style="transform: ?scaleX\(0\.0[0-9]+\)/);
  });
});

describe('a paused focus session (#93)', () => {
  /** The hive svg's markup. */
  const map = (s: GameState, extra: Record<string, unknown> = {}) => render(<App {...props(s, extra)} />).match(/<svg class="hive-map"[\s\S]*?<\/svg>/)![0];
  const paused = () => apply(focusing(), { type: 'pause', at: 60_000 });
  const qi = (h: string) => h.match(/<circle class="qi[^"]*"[^>]*>/g) ?? [];

  it('moves nothing on the map: no qi dot, mote or pulse is animated', () => {
    expect(map(focusing())).toContain('<animateMotion');
    const s = paused().session;
    expect(s.mode === 'focus' && s.paused).toBe(true);
    expect(map(paused())).not.toMatch(/<animate/);
  });

  it('holds the qi still on its routes, each dot where it stands under reduced motion', () => {
    expect(qi(map(paused())).length).toBeGreaterThan(0);
    expect(qi(map(paused()))).toEqual(qi(map(focusing(), { still: signal(true) })));
  });

  it('sets the qi moving again once resumed', () => {
    expect(map(apply(paused(), { type: 'resume', at: 61_000 }))).toContain('<animateMotion');
  });
});
