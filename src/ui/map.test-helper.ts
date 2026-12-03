/** Fixtures the map's legibility tests share: the app's markup, a cell's markup, centre and text, and the CSS. */
import { expect } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { h } from 'preact';
import { App } from './App';
import type { CellState, Element, GameState } from '../engine/engine';
import type { Inspected } from './Inspector';
import { cssRules } from './css.test-helper';

export const html = (s: GameState, inspected: Inspected | null = null, still = false) =>
  render(h(App, { state: signal(s), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(inspected), begin: signal(null), still: signal(still) }));

/** The markup of the cell at `k` as the map draws it. */
export const cellAt = (h: string, k: string) => h.match(new RegExp(`<g[^>]*data-cell="${k}"[^>]*>(.*?)</g>`))![1]!;

/** A cell's centre, read off its outline's six corners. */
export function centreOf(inner: string): [number, number] {
  const points = inner.match(/<polygon class="outline" points="([^"]+)"/)![1]!.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
  return [points.reduce((a, [x]) => a + x, 0) / 6, points.reduce((a, [, y]) => a + y, 0) / 6];
}

/** The x, y and class of the `<text>` of class `cls` in `inner`. */
export function textOf(inner: string, cls: string): { x: number; y: number; cls: string; body: string } | null {
  const m = inner.match(new RegExp(`<text class="(${cls}[^"]*)" x="([^"]+)" y="([^"]+)"[^>]*>([\\s\\S]*?)</text>`));
  // The body's text, inside any <tspan> (an element symbol is drawn in one).
  return m ? { cls: m[1]!, x: Number(m[2]), y: Number(m[3]), body: m[4]!.replace(/<[^>]*>/g, '') } : null;
}

export type Sealed = Extract<CellState, { kind: 'sealed' }>;

/** `s` with the sealed cell at `k` locked to `lock`. */
export const lockedAt = (s: GameState, k: string, lock: Element | null): GameState => ({
  ...s,
  hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { ...(s.hive.cells[k] as Sealed), lock } } },
});

export const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.05);

/** The value `prop` takes in the rule whose selector list includes `sel`, or undefined. */
export const declared = (sel: string, prop: string) =>
  cssRules()
    .find((r) => r.sel.split(/,(?![^(]*\))/).map((x) => x.trim()).includes(sel))
    ?.body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`))?.[1]
    ?.trim();
