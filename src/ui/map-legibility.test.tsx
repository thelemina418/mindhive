import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { advance, apply, initialState, keyOf, SIGNS, type Action, type CellState, type Element, type GameState, type Hex } from '../engine/engine';
import { isTargetable } from '../engine/target';
import { fmt, sub, ZERO } from '../engine/num';
import { startFocus } from '../engine/focus.test-helper';
import { findAll } from './vnode.test-helper';
import { HiveMap } from './HiveMap';
import { centre, SIZE } from './mapGeometry';
import type { Inspected } from './Inspector';
import { ELEMENT_SYMBOL } from './format';
import { citrinitasState } from '../engine/abyss.test-helper';
import { allCss, cssRules } from './css.test-helper';

const html = (s: GameState, inspected: Inspected | null = null, still = false) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} still={signal(still)} />);

/** The markup of the cell at `k` as the map draws it. */
const cellAt = (h: string, k: string) => h.match(new RegExp(`<g[^>]*data-cell="${k}"[^>]*>(.*?)</g>`))![1]!;

/** A cell's centre, read off its outline's six corners. */
function centreOf(inner: string): [number, number] {
  const points = inner.match(/<polygon class="outline" points="([^"]+)"/)![1]!.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
  return [points.reduce((a, [x]) => a + x, 0) / 6, points.reduce((a, [, y]) => a + y, 0) / 6];
}

/** The x, y and class of the `<text>` of class `cls` in `inner`. */
function textOf(inner: string, cls: string): { x: number; y: number; cls: string; body: string } | null {
  const m = inner.match(new RegExp(`<text class="(${cls}[^"]*)" x="([^"]+)" y="([^"]+)"[^>]*>([\\s\\S]*?)</text>`));
  // The body's text, inside any <tspan> (an element symbol is drawn in one).
  return m ? { cls: m[1]!, x: Number(m[2]), y: Number(m[3]), body: m[4]!.replace(/<[^>]*>/g, '') } : null;
}

type Sealed = Extract<CellState, { kind: 'sealed' }>;

/** `s` with the sealed cell at `k` locked to `lock`. */
const lockedAt = (s: GameState, k: string, lock: Element | null): GameState => ({
  ...s,
  hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { ...(s.hive.cells[k] as Sealed), lock } } },
});

const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.05);

/** The value `prop` takes in the rule whose selector list includes `sel`, or undefined. */
const declared = (sel: string, prop: string) =>
  cssRules()
    .find((r) => r.sel.split(/,(?![^(]*\))/).map((x) => x.trim()).includes(sel))
    ?.body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`))?.[1]
    ?.trim();

describe('an element-locked qliphah (#93)', () => {
  const K = '0,-1';

  it('draws its broken stroke in its element’s hue, with no fill', () => {
    for (const lock of ['Fire', 'Water', 'Air', 'Earth'] as const) {
      const g = html(lockedAt(initialState(), K, lock)).match(new RegExp(`<g class="([^"]*)"[^>]*data-cell="${K}"`))![1]!.split(' ');
      expect(g).toContain('locked');
      const el = lock.toLowerCase();
      expect(g).toContain(el);
      expect(declared(`.locked.${el}`, '--hue')).toBe(`var(--${el})`);
    }
    expect(declared('.cell.qliphah.locked .outline', 'stroke')).toBe('var(--hue)');
    expect(declared('.cell.qliphah.locked .outline', 'fill') ?? declared('.cell.qliphah .outline', 'fill')).toBe('none');
  });

  it('keeps its broken stroke: the dash is unchanged', () => {
    expect(declared('.cell.qliphah.locked .outline', 'stroke-dasharray')).toBeUndefined();
    expect(declared('.cell.qliphah .outline', 'stroke-dasharray')).toBeTruthy();
  });

  it('draws an unlocked qliphah in gold, no element in its class', () => {
    const g = html(lockedAt(initialState(), K, null)).match(new RegExp(`<g class="([^"]*)"[^>]*data-cell="${K}"`))![1]!.split(' ');
    expect(g).not.toContain('locked');
    expect(declared('.cell.qliphah .outline', 'stroke')).toBe('var(--gold)');
  });

  it('draws its element symbol in the same hue', () => {
    const inner = cellAt(html(lockedAt(initialState(), K, 'Earth')), K);
    expect(inner).toMatch(/<text[^>]*class="lock"[^>]*><tspan class="element earth">/);
  });
});

describe('one mark at a cell’s centre', () => {
  // The first hive holds the ☿ sanctum at (-1,2).
  const SANCTUM = '-1,2';

  it('sets an unlocked sanctum’s planet at the centre', () => {
    const inner = cellAt(html(lockedAt(initialState(), SANCTUM, null)), SANCTUM);
    const [cx, cy] = centreOf(inner);
    const mark = textOf(inner, 'sanctum')!;
    expect(mark.cls).toBe('sanctum');
    close(mark.x, cx);
    close(mark.y, cy);
  });

  it('gives an element-locked sanctum’s centre to the lock, its planet a small mark at the top corner', () => {
    const inner = cellAt(html(lockedAt(initialState(), SANCTUM, 'Water')), SANCTUM);
    const [cx, cy] = centreOf(inner);
    const lock = textOf(inner, 'lock')!;
    expect(lock.body).toBe(ELEMENT_SYMBOL.Water);
    close(lock.x, cx);
    close(lock.y, cy);
    const mark = textOf(inner, 'sanctum')!;
    expect(mark.cls).toBe('sanctum corner');
    expect(mark.body).toBe('☿');
    expect(mark.y).toBeLessThan(cy - 4);
  });

  it('gives an element-locked shell’s centre to the lock, its averse glyph to the top corner, still inverted', () => {
    const s = citrinitasState();
    const k = s.hive.shells.Moon!;
    const inner = cellAt(html(lockedAt(s, k, 'Air')), k);
    const [cx, cy] = centreOf(inner);
    const lock = textOf(inner, 'lock')!;
    close(lock.x, cx);
    close(lock.y, cy);
    const mark = textOf(inner, 'averse')!;
    expect(mark.cls).toBe('averse corner');
    expect(mark.y).toBeLessThan(cy - 4);
    expect(inner).toMatch(/<text class="averse corner"[^>]*transform="rotate\(180 /);
  });

  it('sets an unlocked shell’s averse glyph at the centre', () => {
    const s = citrinitasState();
    const k = s.hive.shells.Moon!;
    const inner = cellAt(html(lockedAt(s, k, null)), k);
    const [cx, cy] = centreOf(inner);
    const mark = textOf(inner, 'averse')!;
    expect(mark.cls).toBe('averse');
    close(mark.x, cx);
    close(mark.y, cy);
  });

  it('draws the corner mark smaller than a centred one', () => {
    const css = allCss();
    const size = (sel: string) => Number(css.match(new RegExp(`${sel}\\s*\\{[^}]*font-size\\s*:\\s*([\\d.]+)px`))?.[1]);
    expect(size('\\.cell\\.qliphah \\.corner')).toBeLessThan(size('\\.cell\\.qliphah \\.sanctum'));
  });
});

describe('the zodiacal shells on the map', () => {
  it('ask for each sign as a line glyph, never a colour-emoji disc', () => {
    const s = citrinitasState();
    const h = html(s);
    for (const [sign, k] of Object.entries(s.hive.signShells)) {
      const { symbol } = SIGNS.find((x) => x.name === sign)!;
      expect(textOf(cellAt(h, k!), 'averse')!.body).toBe(`${symbol}︎`);
    }
  });
});

describe('the sealed outline says sealed alone', () => {
  it('draws no inner triangle on any qliphah', () => {
    const h = html(citrinitasState());
    expect(h).not.toContain('class="shell"');
  });
});

describe('the fog over unmapped cells', () => {
  const h = html(initialState());
  const dots = [...h.matchAll(/<circle class="lattice" cx="([^"]+)" cy="([^"]+)" r="[^"]+" opacity="([^"]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), opacity: Number(m[3]) }));
  const unmapped = [...h.matchAll(/<g[^>]*data-cell="([^"]+)"[^>]*data-state="unmapped"|<g[^>]*data-state="unmapped"[^>]*data-cell="([^"]+)"/g)].map((m) => m[1] ?? m[2]!);

  it('draws a dot at every corner of every unmapped cell, once', () => {
    expect(unmapped).toHaveLength(18 + 24 + 30);
    for (const k of unmapped) {
      const [q, r] = k.split(',').map(Number) as [number, number];
      const [cx, cy] = centre({ q, r });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const [x, y] = [cx + SIZE * Math.cos(a), cy + SIZE * Math.sin(a)];
        expect(dots.some((d) => Math.hypot(d.x - x, d.y - y) < 0.05), `${k} corner ${x},${y}`).toBe(true);
      }
    }
    const keys = dots.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('fades the dots toward the map’s edge', () => {
    const byDistance = [...dots].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    expect(byDistance[0]!.opacity).toBeGreaterThan(byDistance.at(-1)!.opacity);
  });

  it('lays a veil over the lattice, one per unmapped cell, thicker toward the edge, in ground only', () => {
    const fog = h.match(/<g class="fog"[^>]*>([\s\S]*?)<\/g>/)![1]!;
    expect(h.indexOf('<g class="fog"')).toBeGreaterThan(h.indexOf('<g class="lattice"'));
    const veils = [...fog.matchAll(/<polygon class="veil" points="([^"]+)" opacity="([^"]+)"/g)].map((m) => {
      const pts = m[1]!.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
      return { d: Math.hypot(pts.reduce((a, [x]) => a + x, 0) / 6, pts.reduce((a, [, y]) => a + y, 0) / 6), opacity: Number(m[2]) };
    });
    expect(veils).toHaveLength(unmapped.length);
    const sorted = [...veils].sort((a, b) => a.d - b.d);
    expect(sorted[0]!.opacity).toBeLessThan(sorted.at(-1)!.opacity);
    expect(allCss()).toMatch(/\.fog \.veil\s*\{[^}]*fill\s*:\s*var\(--ground\)/);
    expect(allCss()).toMatch(/\.fog\s*\{[^}]*pointer-events\s*:\s*none/);
  });

  it('leaves unmapped cells inert: no click, no drag, no drop, default cursor', () => {
    const map = HiveMap({
      hive: initialState().hive,
      picked: null,
      inspected: null,
      available: () => false,
      onCell: () => {},
      onDragStart: () => {},
      onDrop: () => {},
      routes: [],
      paths: [],
      onPath: () => {},
    });
    const cells = findAll(map, (n) => n.props['data-cell'] !== undefined);
    const fogged = cells.filter((n) => n.props['data-state'] === 'unmapped');
    expect(fogged).toHaveLength(18 + 24 + 30);
    for (const c of fogged) expect([c.props.onClick, c.props.onPointerDown, c.props.onPointerUp]).toEqual([undefined, undefined, undefined]);
    expect(cells.find((n) => n.props['data-state'] === 'heart')!.props.onClick).toBeTypeOf('function');
    const css = allCss();
    expect(css).toMatch(/\.cell\.unmapped\s*\{[^}]*pointer-events\s*:\s*none/);
    expect(css).toMatch(/\.cell\.unmapped\s*\{[^}]*cursor\s*:\s*default/);
    expect(css).not.toMatch(/\.cell\.unmapped \.outline\s*\{[^}]*pointer-events\s*:\s*all/);
  });
});

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A (Luna) that does not border B (Sol). */
const BESIDE_A: Hex = { q: 1, r: -1 };
/** Sol on B, Luna on A diverting Water-tinted qi into the target beside A. */
const aimed = () =>
  run(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 }, { type: 'place', variety: 'Luna', cell: A, at: 0 }, { type: 'target', cell: BESIDE_A, at: 0 });
/** `aimed`, `seconds` into a visible focus session: 0.252 qi/s absorbed. */
const focusing = (seconds = 2000) => advance(startFocus(aimed(), 0, 90), seconds, 'focus');

/** A hatch path's segments, as [x1, y1, x2, y2]. */
const hatchOf = (inner: string): number[][] | null => {
  const d = inner.match(/<path class="hatch" d="([^"]+)"/)?.[1];
  return d ? [...d.matchAll(/M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)/g)].map((m) => m.slice(1).map(Number)) : null;
};
const cellKeys = (h: string, state: string) =>
  [...h.matchAll(new RegExp(`<g[^>]*data-state="${state}"[^>]*data-cell="([^"]+)"`, 'g'))].map((m) => m[1]!);

describe('hatching on sealed cells', () => {
  const s = aimed();
  const h = html(s);

  it('cross-hatches every sealed cell, and no other', () => {
    const sealed = cellKeys(h, 'sealed');
    expect(sealed.length).toBeGreaterThan(0);
    for (const k of sealed) {
      const lines = hatchOf(cellAt(h, k))!;
      expect(lines.length, k).toBeGreaterThan(4);
      // Two directions crossing.
      const slopes = new Set(lines.map(([x1, y1, x2, y2]) => Math.sign((y2! - y1!) * (x2! - x1!))));
      expect(slopes.size, k).toBe(2);
    }
    for (const state of ['heart', 'open', 'unmapped']) for (const k of cellKeys(h, state)) expect(hatchOf(cellAt(h, k)), k).toBeNull();
  });

  it('keeps every hatch line inside its hex', () => {
    for (const k of cellKeys(h, 'sealed')) {
      const [q, r] = k.split(',').map(Number) as [number, number];
      const [cx, cy] = centre({ q, r });
      for (const [x1, y1, x2, y2] of hatchOf(cellAt(h, k))!) {
        expect(Math.hypot(x1! - cx, y1! - cy)).toBeLessThanOrEqual(SIZE + 0.01);
        expect(Math.hypot(x2! - cx, y2! - cy)).toBeLessThanOrEqual(SIZE + 0.01);
      }
    }
  });

  it('hatches the target denser than any other sealed cell', () => {
    const target = hatchOf(cellAt(h, keyOf(BESIDE_A)))!.length;
    for (const k of cellKeys(h, 'sealed').filter((k) => k !== keyOf(BESIDE_A))) expect(hatchOf(cellAt(h, k))!.length, k).toBeLessThan(target);
  });

  it('does not change the hatching as resistance falls', () => {
    expect(hatchOf(cellAt(html(focusing(2000)), keyOf(BESIDE_A)))).toEqual(hatchOf(cellAt(h, keyOf(BESIDE_A))));
  });

  it('draws the hatching as dim gold line, never a fill', () => {
    const css = allCss();
    expect(css).toMatch(/\.cell \.hatch\s*\{[^}]*fill\s*:\s*none/);
    expect(css).toMatch(/\.cell \.hatch\s*\{[^}]*stroke\s*:\s*var\(--gold\)/);
  });
});

describe('remaining resistance in the cell', () => {
  it('labels every targetable qliphah with its remaining resistance below its centre, and no other cell', () => {
    const s = focusing(2000);
    const h = html(s);
    const labelled = [...h.matchAll(/<g[^>]*data-cell="([^"]+)"[^>]*>(?:(?!<g[^>]*data-cell).)*?<text class="resistance"/g)].map((m) => m[1]!);
    const targetable = cellKeys(h, 'sealed').filter((k) => {
      const [q, r] = k.split(',').map(Number) as [number, number];
      return isTargetable(s.hive, { q, r });
    });
    expect(targetable.length).toBeGreaterThan(1);
    expect(new Set(labelled)).toEqual(new Set(targetable));
    for (const k of targetable) {
      const inner = cellAt(h, k);
      const at = s.hive.cells[k] as Sealed;
      const label = textOf(inner, 'resistance')!;
      expect(label.body).toBe(fmt(sub(at.resistance, s.absorbed[k] ?? ZERO)));
      const [cx, cy] = centreOf(inner);
      close(label.x, cx);
      expect(label.y).toBeGreaterThan(cy + 3);
    }
    // The target's has fallen: 2 000 s at 0.252 qi/s, 504 of 1 000.
    expect(textOf(cellAt(h, keyOf(BESIDE_A)), 'resistance')!.body).toBe('496');
  });
});

describe('the target’s outline trace', () => {
  /** The trace's points, from the target's markup. */
  const traceOf = (s: GameState) => {
    const m = cellAt(html(s), keyOf(BESIDE_A)).match(/<polyline class="trace"[^>]*points="([^"]+)"/);
    return m ? m[1]!.split(' ').map((p) => p.split(',').map(Number) as [number, number]) : null;
  };
  const length = (pts: [number, number][]) => pts.slice(1).reduce((a, [x, y], i) => a + Math.hypot(x - pts[i]![0], y - pts[i]![1]), 0);

  it('traces the absorbed share of the outline, clockwise from the top corner', () => {
    const pts = traceOf(focusing(2000))!;
    const [cx, cy] = centre(BESIDE_A);
    const r = SIZE * 0.94;
    // Starts at the top-left corner and runs right along the top edge first.
    close(pts[0]![0], cx - r / 2);
    close(pts[0]![1], cy - (r * Math.sqrt(3)) / 2);
    expect(pts[1]![0]).toBeGreaterThan(pts[0]![0]);
    // 504 of 1 000 absorbed: just over half the perimeter.
    expect(length(pts) / (6 * r)).toBeCloseTo(0.504, 2);
  });

  it('draws no trace before any is absorbed, and no bar', () => {
    expect(traceOf(aimed())).toBeNull();
    expect(html(focusing(2000))).not.toMatch(/class="bar(-fill)?"/);
  });

  it('draws the trace heavier than the outline, as a stroke', () => {
    const css = allCss();
    const width = (sel: string) => Number(css.match(new RegExp(`${sel}\\s*\\{[^}]*stroke-width\\s*:\\s*([\\d.]+)`))?.[1]);
    expect(width('\\.cell \\.trace')).toBeGreaterThan(width('\\.cell\\.qliphah \\.outline'));
    expect(css).toMatch(/\.cell \.trace\s*\{[^}]*fill\s*:\s*none/);
  });
});

describe('the selection outline', () => {
  /** The selection outline's centre and size, or null. */
  const selectionOf = (h: string) => {
    const m = h.match(/<polygon class="selection" points="([^"]+)"/);
    if (!m) return null;
    const pts = m[1]!.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
    const [x, y] = [pts.reduce((a, [x]) => a + x, 0) / 6, pts.reduce((a, [, y]) => a + y, 0) / 6];
    return { x, y, r: Math.hypot(pts[0]![0] - x, pts[0]![1] - y) };
  };

  it('draws a full-gold outline just outside the Heart when it is inspected', () => {
    const h = html(initialState(), { q: 0, r: 0 });
    const sel = selectionOf(h)!;
    close(sel.x, 0);
    close(sel.y, 0);
    expect(sel.r).toBeGreaterThan(SIZE);
    expect(sel.r).toBeLessThan(SIZE * 1.1);
  });

  it('draws it on a sealed cell outside the cell’s dimmed group, so it is never dimmed', () => {
    const k = '0,1';
    const h = html(initialState(), { q: 0, r: 1 });
    expect(cellAt(h, k)).not.toContain('class="selection"');
    const sel = selectionOf(h)!;
    const [x, y] = centre({ q: 0, r: 1 });
    close(sel.x, x);
    close(sel.y, y);
    const css = allCss();
    expect(css).toMatch(/\.selection\s*\{[^}]*stroke\s*:\s*var\(--gold\)/);
    expect(css).toMatch(/\.selection\s*\{[^}]*opacity\s*:\s*1/);
  });

  it('draws none with nothing inspected, and no heavier outline for the selection', () => {
    expect(selectionOf(html(initialState()))).toBeNull();
    expect(allCss()).not.toMatch(/\.cell\.inspected \.outline/);
  });
});

describe('diversion motes', () => {
  const motes = (h: string) => [...h.matchAll(/<circle class="mote ([^"]+)"[^>]*>(.*?)<\/circle>/g)].map((m) => ({ tint: m[1]!, inner: m[2]! }));

  it('carry the diverted qi from each diverting glyph into the target in focus, in its tint, the target pulsing', () => {
    const h = html(focusing(60));
    const all = motes(h);
    expect(all.length).toBeGreaterThan(0);
    // Luna tints Water; Sol does not border the target.
    expect(new Set(all.map((m) => m.tint))).toEqual(new Set(['water']));
    const [ax, ay] = centre(A);
    const [tx, ty] = centre(BESIDE_A);
    for (const { inner } of all) {
      const path = inner.match(/<animateMotion[^>]*values="([^"]+)"/)![1]!.split(';').map((p) => p.split(',').map(Number));
      close(path[0]![0]!, ax);
      close(path[0]![1]!, ay);
      close(path.at(-1)![0]!, tx);
      close(path.at(-1)![1]!, ty);
    }
    expect(h).toMatch(/<circle class="pulse"[^>]*>.*?<animate /);
  });

  it('carry them in a breather too', () => {
    const s = advance(apply({ ...aimed(), banked: 300 }, { type: 'takeBreather', at: 0 }), 60, 'breather');
    expect(s.session.mode).toBe('breather');
    expect(motes(html(s)).length).toBeGreaterThan(0);
  });

  it('are absent in tending and under reduced motion', () => {
    expect(motes(html(aimed()))).toEqual([]);
    expect(html(aimed())).not.toContain('class="pulse"');
    expect(motes(html(focusing(60), null, true))).toEqual([]);
    expect(html(focusing(60), null, true)).not.toContain('class="pulse"');
  });

  it('are absent while the focus session is paused: a paused session diverts nothing', () => {
    const paused = apply(focusing(60), { type: 'pause', at: 60_000 });
    expect(motes(html(paused))).toEqual([]);
    expect(html(paused)).not.toContain('class="pulse"');
  });

  it('come more often as the diversion rate rises, in steps', () => {
    const map = (diverted: number) => {
      const s = focusing(60);
      return render(
        <HiveMap
          hive={s.hive}
          picked={null}
          inspected={null}
          available={() => false}
          onCell={() => {}}
          onDragStart={() => {}}
          onDrop={() => {}}
          routes={[]}
          paths={[]}
          onPath={() => {}}
          motes={[{ from: A, tint: 'Water', rate: diverted }]}
        />,
      );
    };
    const count = (rate: number) => motes(map(rate)).length;
    expect(count(0.25)).toBeLessThan(count(5));
    expect(count(5)).toBeLessThan(count(500));
    expect(count(0.25)).toBe(count(0.5));
  });
});
