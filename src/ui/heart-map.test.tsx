// @vitest-environment happy-dom
import { signal } from '@preact/signals';
import { render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld } from '../engine/ground.test-helper';
import { distance, heartOf, initialState, neighbours, shellById, unrest, type GameState, type ShellId } from '../engine/engine';
import { reachedTo, turnedTo, WOUND } from './heartArt';
import { CELL } from './mapArt';
import { readMap } from './mapReading';
import { ShellMap } from './ShellMap';
import { HEART_GROUND } from './sigils';
import { FIT } from './viewport';

/**
 * The shell's heart, the ground its unrest wakes, and what Buer reaches into
 * (#545; `DESIGN.md`, the map).
 */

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
const turn = (root: Element) => Number(/rotate\((.+)\)/.exec(root.querySelector('.winding')!.getAttribute('transform')!)![1]);
/** The cells whose ground is woken, by where they are drawn. */
const wokenCells = (s: GameState) => [...readMap(s).cells.values()].filter((c) => c.woken !== null).map((c) => c.key).sort();

/** The shell `id`, with the hive on every cell at least `steps` nearer its heart than it began, along the ground. */
const pressed = (id: ShellId, steps: number): GameState => {
  const s = initialState(5, id);
  const shell = shellById(id);
  const heart = heartOf(shell);
  const began = Math.min(...Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').map((k) => distance(shell, k, heart)));
  return alsoHeld(s, ...Object.keys(s.map.cells).filter((k) => distance(shell, k, heart) >= began - steps));
};

beforeEach(() => void vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the ground unrest wakes', () => {
  it('is every cell of the shell’s within as many steps of its heart, along the ground, as its unrest, and no other', () => {
    for (const steps of [0, 1, 4, 8]) {
      const s = pressed('lilith', steps);
      const shell = shellById('lilith');
      expect(unrest(s)).toBe(steps);
      const near = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && k !== heartOf(shell) && distance(shell, k, heartOf(shell)) <= steps);
      expect(wokenCells(s), `${steps}`).toEqual(near.sort());
      const { root } = drawn(s);
      expect(root.querySelectorAll('.ground[data-woken]')).toHaveLength(near.length);
      document.body.innerHTML = '';
    }
  });

  it('darkens toward the heart, which is black on every shell', () => {
    const near = readMap(pressed('lilith', 4)).cells;
    const shell = shellById('lilith');
    for (const c of near.values()) if (c.woken !== null) expect(c.woken).toBeCloseTo(1 - (distance(shell, c.key, heartOf(shell)) - 1) / 3);
    for (const id of ['propylaia', 'samael', 'ghagsheblah'] as const) {
      const { root } = drawn(initialState(5, id));
      expect(root.querySelector<SVGElement>('.void')!.style.fill, id).toBe(HEART_GROUND);
      expect(root.querySelector('.winding'), id).not.toBeNull();
      document.body.innerHTML = '';
    }
  });

  it('is none on Propylaia, which has no unrest, and none once the heart is taken, with nothing of the winding left', () => {
    expect(wokenCells(pressed('propylaia', 3))).toEqual([]);
    const s = pressed('lilith', 6);
    const { root } = drawn(alsoHeld(s, heartOf(shellById('lilith'))));
    expect(root.querySelectorAll('.winding, .void, .ground[data-woken]')).toHaveLength(0);
  });
});

describe('the winding', () => {
  /** How far from the heart its longest arm ends. */
  const reach = (root: Element) => Math.max(...[...root.querySelector('.winding')!.getAttribute('d')!.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Math.hypot(Number(m[1]), Number(m[2]))));

  it('lies on the bare sheet under the ground, and over the shell’s cells beside its heart and no others (#564)', () => {
    const s = pressed('lilith', 8);
    const shell = shellById('lilith');
    const heart = heartOf(shell);
    const { root, view } = drawn(s);
    const [sheet, over] = [root.querySelector('.winding:not(.on-ground)')!, root.querySelector('.winding.on-ground')!];
    expect(sheet.closest('.grounds')).toBeNull();
    expect(sheet.compareDocumentPosition(root.querySelector('.grounds')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(over.closest('[clip-path="url(#beside-heart)"]')).not.toBeNull();
    const beside = neighbours(shell, heart);
    expect(root.querySelectorAll('#beside-heart polygon')).toHaveLength(beside.filter((k) => s.map.cells[k]!.side === 'shell').length);
    view(alsoHeld(s, beside[0]!));
    expect(root.querySelectorAll('#beside-heart polygon')).toHaveLength(beside.length - 1);
  });

  it('reaches a little farther with unrest, a few cells at the most, however much ground is woken', () => {
    const reaches = [0, 4, 8].map((steps) => {
      const far = reach(drawn(pressed('lilith', steps)).root);
      document.body.innerHTML = '';
      return far;
    });
    expect(reaches[0]).toBeLessThanOrEqual(WOUND + 1);
    expect(reaches[1]).toBeGreaterThan(reaches[0]!);
    expect(reaches[2]).toBeGreaterThan(reaches[1]!);
    expect(reaches[2]).toBeLessThan(WOUND * 3);
  });

  it('leaves the gap between two cells to the sheet, so what lies behind shows through it', () => {
    const { root } = drawn(pressed('lilith', 4));
    expect(root.querySelector('.seam')).toBeNull();
    for (const p of root.querySelectorAll('.ground > polygon')) expect(p.getAttribute('points')).toBe(CELL);
  });

  it('spreads and draws back at an even speed while it turns, and is there at once otherwise', () => {
    expect(reachedTo(null, 90, 0, true)).toBe(90);
    expect(reachedTo(30, 90, 0.5, false)).toBe(90);
    const some = reachedTo(30, 90, 0.5, true);
    expect(some).toBeGreaterThan(30);
    expect(some).toBeLessThan(90);
    expect(90 - reachedTo(90, 30, 0.5, true)).toBeCloseTo(some - 30);
    expect(reachedTo(30, 90, 60, true)).toBe(90);
  });

  const focus = (s: GameState) => acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });

  it('turns while the hive plays, and is still in tending and in a pause, holding where it was', () => {
    const { root, view } = drawn(pressed('lilith', 4));
    view(pressed('lilith', 4), 900);
    expect(turn(root)).toBe(0);
    const playing = focus(pressed('lilith', 4));
    view(playing, 900);
    const was = turn(root);
    expect(was).toBeGreaterThan(0);
    view({ ...playing, session: { ...playing.session, paused: true } }, 900);
    expect(turn(root)).toBe(was);
  });

  it('is still under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const { root, view } = drawn(focus(pressed('lilith', 4)));
    view(focus(pressed('lilith', 4)), 900);
    expect(turn(root)).toBe(0);
  });

  it('turns quicker the higher the unrest, never jumping as that changes, nor after a tab left', () => {
    const by = (share: number) => turnedTo({ at: 0, by: 10 }, 500, share, true).by - 10;
    expect(by(0.5)).toBeGreaterThan(by(0));
    expect(by(1)).toBeGreaterThan(by(0.5));
    expect(turnedTo({ at: 0, by: 10 }, 0, 1, true).by).toBe(10);
    expect(turnedTo({ at: 0, by: 10 }, 3_600_000, 1, true).by - 10).toBeCloseTo(7.5);
  });
});

describe('Buer’s wheel', () => {
  const buer = '6,-1';
  const legs = (root: Element) => root.querySelector('[data-legs]')?.getAttribute('data-legs')?.split(' ').sort() ?? [];

  it('reaches a leg into each of the shell’s cells beside it, and loses one with each cell taken', () => {
    const s = initialState(3);
    const beside = neighbours(shellById('propylaia'), buer);
    const { root, view } = drawn(s);
    expect(legs(root)).toEqual([...beside].sort());
    expect(root.querySelectorAll('.buer-wheel .leg')).toHaveLength(beside.length);
    view(alsoHeld(s, beside[0]!));
    expect(legs(root)).toEqual(beside.slice(1).sort());
    view(alsoHeld(s, buer));
    expect(root.querySelector('.buer-wheel')).toBeNull();
  });

  it('reaches short of what stands in the middle of a cell, and leaves the shell’s heart black', () => {
    const s = initialState(3);
    const heart = heartOf(shellById('propylaia'));
    expect(readMap(s).cells.get(buer)!.mends).toContain(heart);
    const { root } = drawn(s);
    expect(new Set([...root.querySelectorAll('.buer-wheel .leg')].map((l) => l.getAttribute('d'))).size).toBe(2);
    // Its own cell and those beside it but the heart.
    expect(root.querySelectorAll('.buer-wheel clipPath polygon')).toHaveLength(neighbours(shellById('propylaia'), buer).length);
  });
});
