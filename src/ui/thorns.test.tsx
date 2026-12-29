// @vitest-environment happy-dom
import { signal } from '@preact/signals';
import { render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alsoHeld } from '../engine/ground.test-helper';
import { distance, heartOf, initialState, neighbours, shellById, thornsOf, unrest, unrestAfter, type GameState, type ShellId } from '../engine/engine';
import { edgeTo } from './flourish';
import { inspectorLines } from './inspect';
import { readMap, spoken } from './mapReading';
import { ShellMap } from './ShellMap';
import { FIT } from './viewport';

/** The thorns (#550; `DESIGN.md`, the map): the line whose crossing stirs the shell, and what a cell past it says. */

const far = (id: ShellId, key: string) => distance(shellById(id), key, heartOf(shellById(id)));
const heldOf = (s: GameState) => Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive');
/** The shell `id`, with the hive on every cell at least `steps` nearer its heart than it began, along the ground. */
const pressed = (id: ShellId, steps: number): GameState => {
  const s = initialState(5, id);
  const began = Math.min(...heldOf(s).map((k) => far(id, k)));
  return alsoHeld(s, ...Object.keys(s.map.cells).filter((k) => far(id, k) >= began - steps));
};
const pasts = (s: GameState) => [...new Set(thornsOf(s).map((t) => t.to))];

const drawn = (first: GameState) => {
  const root = document.createElement('div');
  document.body.append(root);
  let at = 0;
  const view = (state: GameState, later = 0) => {
    at += later;
    render(<ShellMap state={state} selected={signal<string | null>(null)} wall={() => at} viewport={signal(FIT)} pointing={{ mouse: signal(null), keys: signal(null), row: signal(null) } as never} />, root);
    return root;
  };
  view(first);
  return { root, view };
};

beforeEach(() => void vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the line whose crossing stirs the shell', () => {
  it('runs between the nearest ground reached and the cells a step nearer the heart, each of which raises unrest a step', () => {
    for (const steps of [0, 1, 4, 8]) {
      const s = pressed('lilith', steps);
      const reached = Math.min(...heldOf(s).map((k) => far('lilith', k)));
      expect(thornsOf(s).length, `${steps}`).toBeGreaterThan(0);
      for (const { from, to } of thornsOf(s)) {
        expect([far('lilith', from), far('lilith', to)]).toEqual([reached, reached - 1]);
        expect(neighbours(shellById('lilith'), from)).toContain(to);
        expect(unrest(alsoHeld(s, to))).toBe(unrest(s) + 1);
      }
    }
  });

  it('leaves every cell short of it free to take', () => {
    const s = initialState(5, 'lilith');
    const reached = Math.min(...heldOf(s).map((k) => far('lilith', k)));
    const short = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && far('lilith', k) >= reached);
    expect(short.length).toBeGreaterThan(0);
    for (const key of short) expect(unrest(alsoHeld(s, key)), key).toBe(unrest(s));
  });

  it('goes on as it is crossed, and falls back as the shell takes the nearest ground again', () => {
    const s = initialState(5, 'lilith');
    const crossed = alsoHeld(s, pasts(s)[0]!);
    expect(thornsOf(crossed)).not.toEqual(thornsOf(s));
    const lost = { ...crossed, map: { ...crossed.map, cells: { ...crossed.map.cells, [pasts(s)[0]!]: s.map.cells[pasts(s)[0]!]! } } };
    expect(thornsOf(lost)).toEqual(thornsOf(s));
  });

  it('is none on Propylaia, none once only the heart lies past the hive, and none once the heart has fallen', () => {
    expect(thornsOf(initialState(5, 'propylaia'))).toEqual([]);
    const s = initialState(5, 'lilith');
    const heart = heartOf(shellById('lilith'));
    const all = alsoHeld(s, ...Object.keys(s.map.cells).filter((k) => k !== heart));
    expect(thornsOf(all)).toEqual([]);
    expect(thornsOf(alsoHeld(all, heart))).toEqual([]);
  });

  it('never leads into a cell whose taking lowers unrest, as an Amdusias near the hive does', () => {
    const s = initialState(5, 'samael');
    const shell = shellById('samael');
    const at = shell.formation.demons!.find((d) => d.kind === 'amdusias')!.cell;
    const near = alsoHeld(s, ...Object.keys(s.map.cells).filter((k) => k !== at && far('samael', k) > far('samael', at)));
    expect(unrestAfter(near, at)!.unrest).toBeLessThan(unrest(near));
    expect(pasts(near)).not.toContain(at);
    expect(inspectorLines(near, at).join(' ')).toContain('lowers unrest to');
  });
});

describe('the thorns on the map', () => {
  it('are drawn along each edge of the line, over the cells, two short ones either side of the next surge’s notch', () => {
    const s = pressed('lilith', 2);
    const { root } = drawn(s);
    const thorns = root.querySelector('.thorns')!;
    expect(thorns.getAttribute('data-thorns')).toBe(String(thornsOf(s).length));
    expect(thorns.querySelectorAll('.line .spikes')).toHaveLength(thornsOf(s).length);
    expect(thorns.compareDocumentPosition([...root.querySelectorAll('[data-cell]')].at(-1)!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    const bites = [...readMap(s).cells.values()].filter((c) => c.bite !== null && thornsOf(s).some((t) => t.from === c.key && edgeTo(t.from, t.to) === c.bite)).length;
    const notched = [...thorns.querySelectorAll('.line .spikes')].filter((p) => p.getAttribute('d')!.split('M').length === 3);
    expect(bites).toBeGreaterThan(0);
    expect(notched).toHaveLength(bites);
    document.body.innerHTML = '';
    expect(drawn(initialState(5, 'propylaia')).root.querySelector('.thorns')).toBeNull();
  });

  it('snap and grow again as the line is crossed, once, and stand already when the map opens or the ground is new', () => {
    const s = pressed('lilith', 2);
    const { root, view } = drawn(s);
    expect(root.querySelector('.thorns.still')).not.toBeNull();
    const crossed = alsoHeld(s, pasts(s)[0]!);
    view(crossed, 16);
    expect(root.querySelectorAll('.thorns.snapped .line .spikes')).toHaveLength(thornsOf(s).length);
    const grown = [...root.querySelectorAll('.thorns.grown')];
    expect(grown.reduce((n, g) => n + Number(g.getAttribute('data-thorns')), 0)).toBe(thornsOf(crossed).length);
    // Over honey the line is over the cells; over the shell's own ground, under their marks.
    const first = root.querySelector('[data-cell]')!;
    for (const g of grown) expect(Boolean(g.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(g.querySelector('.over-shell') !== null);
    view(crossed, 600);
    expect(root.querySelector('.thorns.snapped')).toBeNull();
    view(initialState(6, 'gamaliel'), 16);
    expect(root.querySelectorAll('.thorns')).toHaveLength(1);
    expect(root.querySelector('.thorns.still')).not.toBeNull();
  });

  it('are said on the cell past them: its label and its card', () => {
    const s = pressed('lilith', 2);
    const map = readMap(s);
    const key = pasts(s)[0]!;
    expect(spoken(s, map, key)).toContain('raises unrest to 3');
    expect(inspectorLines(s, key).join(' ')).toMatch(/raises unrest to 3 · (a husk|\d husks) every \d+ s/);
    // Deeper in, where other ground falls first, neither says it.
    const deep = [...map.cells.values()].find((c) => c.side === 'shell' && !c.reached && far('lilith', c.key) < far('lilith', key) - 1)!;
    expect(inspectorLines(s, deep.key).join(' ')).not.toContain('unrest to');
    const free = [...map.cells.values()].find((c) => c.reached && c.stirs === null);
    if (free) expect(spoken(s, map, free.key)).not.toContain('unrest');
  });
});
