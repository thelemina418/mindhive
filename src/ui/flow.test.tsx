/**
 * The route flow shows tint and amount (#203, spec 18): each step's dot in
 * the hue of the qi on it, sized by how much qi flows there on a log scale,
 * and the drain as dots fading out beside the qliphoth.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { HiveMap } from './HiveMap';
import { centre } from './mapGeometry';
import { scenario, focusing, laid } from '../engine/scenario.test-helper';
import { D, ZERO } from '../engine/num';
import { neighbours, keyOf, type CellFlow, type CellKey, type Route } from '../engine/engine';
import { appProps } from './app.test-helper';
import type { ActsOn } from './highlight';

const flowOf = (through: number, drain = 0): CellFlow => ({ through: D(through), sources: [], fixed: ZERO, drain, diverted: ZERO, meeting: false, spirit: ZERO });

/** Two routes into the Heart: a strong one from 2,0 tinted Water then Spirit, and a trickle from 0,2. */
const routes: Route[] = [
  { source: { q: 2, r: 0 }, cells: [{ q: 2, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 0 }], tints: [null, 'Spirit', 'Spirit'] },
  { source: { q: 0, r: 2 }, cells: [{ q: 0, r: 2 }, { q: 0, r: 1 }, { q: 0, r: 0 }], tints: ['Water', 'Water', 'Water'] },
];

const renderMap = (flow: Readonly<Record<CellKey, CellFlow>>, still = false, actsOn: ActsOn | null = null) =>
  render(
    <HiveMap
      hive={scenario().hive}
      picked={null}
      inspected={null}
      available={() => false}
      onCell={() => {}}
      onDragStart={() => {}}
      onDrop={() => {}}
      routes={routes}
      byCell={flow}
      actsOn={actsOn}
      paths={[]}
      onPath={() => {}}
      still={still}
    />,
  );

/** Each qi dot's source, step index (in render order per source), class and radius. */
const dots = (html: string) =>
  [...html.matchAll(/<circle class="qi ([^"]*)"[^>]*data-source="([^"]+)"[^>]*\br="([\d.]+)"/g)].map(([, cls, source, r]) => ({ cls: cls!, source: source!, r: Number(r) }));

describe('route dots', () => {
  it('take the hue of the qi on each step, Spirit its own', () => {
    const flow = { '2,0': flowOf(1000), '1,0': flowOf(1000), '0,2': flowOf(1000), '0,1': flowOf(1000) };
    expect(dots(renderMap(flow)).map((d) => d.cls)).toEqual(['raw', 'spirit', 'water', 'water']);
  });

  it('grow with the qi on their step on a log scale, so a strong route reads apart from a trickle', () => {
    // A step carries what enters its far cell; the step into the Heart, what entered its last glyph.
    const radii = (trickle: number) => dots(renderMap({ '1,0': flowOf(1000), '0,1': flowOf(trickle) })).map((d) => d.r);
    const [strong, strongLast, ten, tenLast] = radii(10);
    const hundred = radii(100)[2]!;
    expect(strongLast).toBe(strong);
    expect(tenLast).toBe(ten);
    expect(ten!).toBeLessThan(hundred);
    expect(hundred).toBeLessThan(strong!);
    // Each tenfold adds the same: 10 → 100 → 1000 qi/s in equal steps.
    expect(strong! - hundred).toBeCloseTo(hundred - ten!, 6);
  });

  it('keep one scale while a readout is hovered, the routes it acts on and the dimmed rest alike', () => {
    const flow = { '1,0': flowOf(1000), '0,1': flowOf(10) };
    const trickleOnly: ActsOn = { glyphs: new Set(['0,2']), routes: new Set(['0,2']), carries: new Set(['0,2', '0,1', '0,0']) };
    const bySource = (html: string) => dots(html).map((d) => `${d.source}:${d.r}`).sort();
    expect(bySource(renderMap(flow, false, trickleOnly))).toEqual(bySource(renderMap(flow)));
  });

  it('keep a floor: a trickle thousands of times weaker is still drawn, no smaller than one a thousandth as strong', () => {
    const tiny = dots(renderMap({ '2,0': flowOf(1e6), '1,0': flowOf(1e6), '0,2': flowOf(1e-3), '0,1': flowOf(1) }));
    const thousandth = dots(renderMap({ '2,0': flowOf(1e6), '1,0': flowOf(1e6), '0,2': flowOf(1e3), '0,1': flowOf(1e3) }));
    expect(tiny[2]!.r).toBeGreaterThan(0);
    expect(tiny[2]!.r).toBe(thousandth[2]!.r);
  });
});

/** A Sol at 1,0 in focus, beside the qliphoth at 1,-1 and 0,1 (and the cells off the hive, which drain nothing). */
const drained = () => scenario(laid({ '1,0': 'Sol' }), focusing(25));
const drains = (html: string) => [...html.matchAll(/<circle class="drained ([^"]*)"[^>]*data-cell="([^"]+)"[^>]*data-into="([^"]+)"[^>]*>(.*?)<\/circle>/g)].map(([, cls, cell, into, inner]) => ({ cls: cls!, cell: cell!, into: into!, inner: inner! }));
const attr = (html: string, tag: string, name: string) => html.match(new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]*)"`))?.[1];

describe('the drain', () => {
  it('shows as a dot from a drained glyph toward each qliphah beside it, fading out as it reaches it', () => {
    const s = drained();
    const sealedBeside = neighbours({ q: 1, r: 0 })
      .filter((n) => s.hive.cells[keyOf(n)]?.kind === 'sealed')
      .map(keyOf)
      .sort();
    expect(sealedBeside.length).toBeGreaterThan(0);
    const all = drains(render(<App {...appProps(s)} />));
    expect(all.map((d) => d.into).sort()).toEqual(sealedBeside);
    for (const { cell, inner, cls } of all) {
      expect(cell).toBe('1,0');
      expect(cls).toBe('raw');
      const opacity = attr(inner, 'animate', 'values')!.split(';').map(Number);
      expect([opacity[0], opacity.at(-1)]).toEqual([0, 0]);
      expect(Math.max(...opacity)).toBeGreaterThan(0);
      expect(attr(inner, 'animateMotion', 'values')).toBeTruthy();
    }
  });

  it('is drawn once for a cell on both a route a hovered readout acts on and a dimmed one', () => {
    // The Heart lies on both routes; give it a drain so each route would draw it.
    const flow = { '1,0': flowOf(1000), '0,1': flowOf(10), '0,0': flowOf(100, 0.1) };
    const trickleOnly: ActsOn = { glyphs: new Set(['0,2']), routes: new Set(['0,2']), carries: new Set(['0,2', '0,1', '0,0']) };
    const keys = (html: string) => drains(html).map((d) => `${d.cell}>${d.into}`).sort();
    const plain = keys(renderMap(flow));
    expect(plain.length).toBeGreaterThan(0);
    expect(keys(renderMap(flow, false, trickleOnly))).toEqual(plain);
  });

  it('is not drawn for a glyph that nothing drains', () => {
    expect(drains(renderMap({ '2,0': flowOf(10), '1,0': flowOf(10) }))).toEqual([]);
  });

  it('holds still beside the qliphah under reduced motion, faint and unanimated', () => {
    const html = render(<App {...appProps(drained(), { still: signal(true) })} />);
    const all = drains(html);
    expect(all.length).toBeGreaterThan(0);
    expect(html).not.toMatch(/<animate/);
    const [gx, gy] = centre({ q: 1, r: 0 });
    for (const d of all) {
      const tag = html.match(new RegExp(`<circle class="drained[^"]*"[^>]*data-into="${d.into}"[^>]*>`))![0];
      const [qx, qy] = centre({ q: Number(d.into.split(',')[0]), r: Number(d.into.split(',')[1]) });
      const [cx, cy] = [Number(attr(tag, 'circle', 'cx')), Number(attr(tag, 'circle', 'cy'))];
      // Past the cells' shared edge, on the qliphah's side.
      expect(Math.hypot(cx - qx, cy - qy)).toBeLessThan(Math.hypot(cx - gx, cy - gy));
      expect(Number(attr(tag, 'circle', 'opacity'))).toBeLessThan(1);
    }
  });
});
