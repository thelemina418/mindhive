import { describe, expect, it } from 'vitest';
import { initialState, SIGNS } from '../engine/engine';
import { findAll } from './vnode.test-helper';
import { HiveMap } from './HiveMap';
import { centre, SIZE } from './mapGeometry';
import { ELEMENT_SYMBOL } from './format';
import { citrinitasState } from '../engine/abyss.test-helper';
import { allCss } from './css.test-helper';
import { cellAt, centreOf, close, declared, html, lockedAt, textOf } from './map.test-helper';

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
