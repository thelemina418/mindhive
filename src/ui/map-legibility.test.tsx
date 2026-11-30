import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { initialState, SIGNS, type CellState, type Element, type GameState } from '../engine/engine';
import { ELEMENT_SYMBOL } from './format';
import { citrinitasState } from '../engine/abyss.test-helper';
import { allCss } from './css.test-helper';

const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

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

describe('the unmapped field', () => {
  const h = html(initialState());
  const dots = [...h.matchAll(/<circle class="lattice" cx="([^"]+)" cy="([^"]+)" r="[^"]+" opacity="([^"]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), opacity: Number(m[3]) }));

  it('draws a dot at every corner of every unmapped cell, once', () => {
    const unmapped = [...h.matchAll(/<g[^>]*data-cell="([^"]+)"[^>]*data-state="unmapped"|<g[^>]*data-state="unmapped"[^>]*data-cell="([^"]+)"/g)].map((m) => m[1] ?? m[2]!);
    expect(unmapped).toHaveLength(18 + 24 + 30);
    for (const k of unmapped) {
      const corners = cellAt(h, k).match(/<polygon class="outline" points="([^"]+)"/)![1]!.split(' ').map((p) => p.split(',').map(Number));
      // The outline sits just inside the hex; each corner's dot is a little further out, on the line from the centre.
      const [cx, cy] = centreOf(cellAt(h, k));
      for (const [px, py] of corners) {
        const [x, y] = [cx + (px! - cx) / 0.94, cy + (py! - cy) / 0.94];
        expect(dots.some((d) => Math.hypot(d.x - x, d.y - y) < 0.05), `${k} corner ${x},${y}`).toBe(true);
      }
    }
    const keys = dots.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('fades the dots toward the map’s edge', () => {
    const byDistance = [...dots].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    expect(byDistance[0]!.opacity).toBeGreaterThan(byDistance.at(-1)!.opacity);
    for (let i = 1; i < byDistance.length; i++) {
      if (Math.hypot(byDistance[i]!.x, byDistance[i]!.y) - Math.hypot(byDistance[i - 1]!.x, byDistance[i - 1]!.y) > 0.01) {
        expect(byDistance[i]!.opacity).toBeLessThanOrEqual(byDistance[i - 1]!.opacity);
      }
    }
  });

  it('draws no unmapped cell’s outline, so the dots are the field', () => {
    expect(allCss()).toMatch(/\.cell\.unmapped \.outline\s*\{[^}]*stroke\s*:\s*none/);
  });

  it('keeps every unmapped cell clickable, as before', () => {
    expect(allCss()).toMatch(/\.cell\.unmapped \.outline\s*\{[^}]*pointer-events\s*:\s*all/);
  });
});
