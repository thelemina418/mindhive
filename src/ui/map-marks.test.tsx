import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { advance, apply, initialState, keyOf, type Action, type GameState, type Hex } from '../engine/engine';
import { isTargetable } from '../engine/target';
import { fmt, sub, ZERO } from '../engine/num';
import { startFocus } from '../engine/focus.test-helper';
import { HiveMap } from './HiveMap';
import { centre, SIZE } from './mapGeometry';
import { allCss } from './css.test-helper';
import { cellAt, centreOf, close, html, textOf, type Sealed } from './map.test-helper';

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
