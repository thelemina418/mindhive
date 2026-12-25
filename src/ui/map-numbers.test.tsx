// @vitest-environment happy-dom
/**
 * The map's words (ADR 0024; `DESIGN.md`, the map; #367):
 * nothing is written over a cell except a number, and four numbers are
 * drawn and no others: warmth on the hive's cells of the front, the time
 * left in a struck cell that is falling, soldiers striking against how many
 * may on an edge that is not full, and the time to her next husk in her
 * heart. Every other reading is a mark, and each cell's accessible name
 * still says them all.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { advance, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { army, broodOf, LILITH_HEART, trained } from '../engine/ground.test-helper';

function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  render(
    <App
      state={signal(state.openingSeen ? state : acted(state, { type: 'seeOpening', at: 0 }))}
      dispatch={() => {}}
      now={() => 0}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return root;
}

/** The four numbers, each by its class and the form it is written in. */
const NUMBERS: readonly (readonly [string, RegExp])[] = [
  ['warmth', /^[01]\.\d\d$/],
  ['falls', /^(\d{1,2}:\d\d|\d+h)$/],
  ['due', /^\d+:\d\d$/],
  ['edge', /^\d+\/\d+$/],
];

/** Every text drawn on the map, as the number it is (by class), or `other` with its words. */
function texts(root: Element): string[] {
  return [...root.querySelectorAll('svg.map text')].map((t) => {
    const words = t.textContent ?? '';
    const found = NUMBERS.find(([name, form]) => (name === 'edge' ? t.closest('.edge') !== null : t.classList.contains(name)) && form.test(words));
    return found ? found[0] : `other: ${words}`;
  });
}

/** `state` with that many bees, two in five of them soldiers, as many as the front can use. */
const withBrood = (state: GameState, bees: number): GameState => army({ ...state, hive: { ...state.hive, ...broodOf(bees) } });

/** Lilith mid-attempt, by hand: a nursery standing and the lodge stopped on 2,0, which she holds, walls full, filling and short, a beeline, and a husk in flight. */
function lilithMidAttempt(): GameState {
  const s = trained(withBrood(initialState(5, 'lilith'), 15), { nurses: 0, builders: 2, soldiers: 5 });
  return {
    ...s,
    levels: { '1,0': { level: 2, work: 0 }, '0,1': { level: 3, work: 0 } },
    buildings: { ...s.buildings, nursery: { level: 3, cell: '1,-1' }, lodge: { level: 1, cell: '2,0' }, armoury: { level: 1, cell: '1,0' } },
    walls: { '1,0': { wax: 300, scaffolds: 3 }, '0,1': { wax: 155, scaffolds: 2 }, '1,-1': { wax: 60, scaffolds: 1 } },
    husks: { next: 42, flying: [{ target: '1,-1', left: 9 }], demons: {} },
    orders: { ...s.orders, aim: 'beeline', beeline: { cells: ['2,-1'], was: 'wide' } },
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('nothing but the four numbers is text on the map (#367)', () => {
  it('on Propylaia from the first tending: warmth, and the time left where a cell is falling', () => {
    const drawn = texts(draw(withBrood(initialState(3), 12)));
    expect(drawn.filter((t) => t.startsWith('other'))).toEqual([]);
    // Three cells of the hive's on the front, one cell falling; Propylaia sends no husks, so her heart carries no time.
    expect(drawn.sort()).toEqual(['falls', 'warmth', 'warmth', 'warmth']);
  });

  it('on Propylaia with an edge not full, and with every edge full', () => {
    expect(texts(draw(withBrood(initialState(3), 15))).sort()).toEqual(['edge', 'falls', 'warmth', 'warmth', 'warmth']);
    const pressed = texts(draw(withBrood(initialState(3), 400)));
    expect(pressed.filter((t) => t.startsWith('other'))).toEqual([]);
    expect(new Set(pressed)).toEqual(new Set(['falls', 'warmth']));
  });

  it('on Lilith mid-attempt, with walls, a husk in flight, a building, one stopped, and a beeline', () => {
    const root = draw(lilithMidAttempt());
    const drawn = texts(root);
    expect(drawn.filter((t) => t.startsWith('other'))).toEqual([]);
    expect(new Set(drawn)).toEqual(new Set(['warmth', 'falls', 'due', 'edge']));
    expect(drawn.filter((t) => t === 'due')).toHaveLength(1);
    expect(root.querySelector('svg.map .number.due')!.textContent).toBe('0:42');
    // Her next husk's time is told from her heart's time to fall: her hue, and a husk's dart before it (#418).
    expect(root.querySelector('svg.map .due .due-dart')).not.toBeNull();
    // Every mark of the state is there, wordless.
    for (const mark of ['.walls', '.bite', '[data-husk] .dart', '[data-building="nursery"]', '[data-building="lodge"][data-stopped]', '[data-beeline-end]', '[data-beeline]', '[data-alarm]', '.pip', '.drop']) expect(root.querySelector(`svg.map ${mark}`), mark).not.toBeNull();
    expect(root.querySelectorAll('svg.map title, svg.map [title]')).toHaveLength(0);
  });

  it('through twenty minutes of play on Lilith, whatever the hive does', () => {
    let s = acted(withBrood(initialState(7, 'lilith'), 30), { type: 'seeOpening', at: 0 });
    for (let i = 0; i < 6; i++) {
      s = advance(s, 200, 'focus');
      expect(texts(draw(s)).filter((t) => t.startsWith('other')), `after ${(i + 1) * 200} s`).toEqual([]);
      document.body.innerHTML = '';
    }
  });
});

describe('the map’s accessible text says what its marks say (#367)', () => {
  const named = (root: Element, key: string) => root.querySelector(`svg.map [data-cell="${key}"]`)!.getAttribute('aria-label');

  it('names a held cell’s level, warmth, walls, husk, building and bees', () => {
    const root = draw(lilithMidAttempt());
    expect(named(root, '1,0')).toMatch(/^Cell · the hive’s · depth 1 · level 2 · warmth 0\.93 · 3 of 3 walls/);
    expect(named(root, '0,1')).toContain('1 of 3 walls, a scaffold filling');
    expect(named(root, '1,-1')).toContain('0 of 3 walls, a scaffold filling · falls to the next husk · a husk flying at it · nursery, level 3');
    expect(named(root, '0,0')).toMatch(/^Heart · depth 0/);
  });

  it('names her cell’s demon, building stopped, beeline, strike and time left, and her heart’s alarm and next husk', () => {
    const root = draw(lilithMidAttempt());
    expect(named(root, '2,0')).toContain('lodge, level 1, stopped');
    expect(named(root, '2,-1')).toContain('beeline, cell 1, its end');
    expect(named(root, LILITH_HEART)).toBe('Lilith’s heart · depth 17 · alarm 0 of 15 · next husk in 0:42');
    // Under Vigil II her alarm starts 6 higher, and reaches 6 further.
    expect(named(draw({ ...lilithMidAttempt(), vows: { vigil: 2 } }), LILITH_HEART)).toMatch(/^Lilith’s heart · depth 17 · alarm 6 of 21 · /);
    const struck = [...root.querySelectorAll('svg.map [data-cell][data-struck]')];
    expect(struck.length).toBeGreaterThan(0);
    for (const cell of struck) expect(cell.getAttribute('aria-label')).toMatch(/struck, falls in \d+:\d\d · soldiers striking \d of \d/);
    const p = draw(initialState(3));
    expect(named(p, '4,0')).toBe('Cell · Propylaia’s · depth 4 · demon, malphas');
  });
});
