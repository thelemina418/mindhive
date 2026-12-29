// @vitest-environment happy-dom
/**
 * The map's words (ADR 0024; `DESIGN.md`, the map; #367):
 * nothing is written over a cell except a number, and two numbers are
 * drawn and no others: the time left in a struck cell that is falling,
 * and soldiers striking against the places of an edge that is not full. Every other reading is a mark, and each cell's accessible name
 * still says them all.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { advance, unrestReadout, initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { armed, alsoHeld, army, broodOf, crafted, LILITH_HEART, trained } from '../engine/ground.test-helper';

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

/** The two numbers, each by its class and the form it is written in. */
const NUMBERS: readonly (readonly [string, RegExp])[] = [
  ['falls', /^(\d{1,3}|\d\dm|\d+h)$/],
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

/** Lilith mid-attempt, by hand, the Armoury's Queen power held: 1,1, 0,2 and 2,-2 held past the Heart's ring, walls whole, being laid and short of one, a beeline, and a husk in flight. */
function lilithMidAttempt(): GameState {
  const s = trained(withBrood(armed(alsoHeld(initialState(5, 'lilith'), '1,1', '0,2', '2,-2')), 40), { nurses: 0, builders: 2, soldiers: 9, chandlers: 1 });
  const { takes } = unrestReadout(s)!;
  return {
    ...s,
    levels: { '1,1': { level: 2, work: 0 }, '0,2': { level: 3, work: 0 } },
    wax: { '1,1': 3 * takes, '0,2': 1.55 * takes, '2,-2': 0.6 * takes },
    husks: { next: 42, flying: [{ target: '2,-2', left: 9 }], demons: {} },
    orders: { ...s.orders, aim: 'beeline', beeline: { cells: ['2,-1'], was: 'wide' } },
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('nothing but the two numbers is text on the map (#367)', () => {
  it('on Propylaia from the first tending: the time left where a cell is falling', () => {
    const drawn = texts(draw(withBrood(initialState(3), 12)));
    expect(drawn.filter((t) => t.startsWith('other'))).toEqual([]);
    // One cell falling; Propylaia sends no husks, so its heart carries no time.
    expect(drawn.sort()).toEqual(['falls']);
  });

  it('on Propylaia with an edge not full, and with every edge full', () => {
    expect(texts(draw(withBrood(initialState(3), 15))).sort()).toEqual(['edge', 'falls']);
    const pressed = texts(draw(withBrood(initialState(3), 400)));
    expect(pressed.filter((t) => t.startsWith('other'))).toEqual([]);
    expect(new Set(pressed)).toEqual(new Set(['falls']));
  });

  it('on Lilith mid-attempt, with walls, a husk in flight, and a beeline', () => {
    const root = draw(lilithMidAttempt());
    const drawn = texts(root);
    expect(drawn.filter((t) => t.startsWith('other'))).toEqual([]);
    expect(new Set(drawn)).toEqual(new Set(['falls', 'edge']));
    // The shell's unrest and its next surge are the line's over the map, not its heart's (#518).
    expect(root.querySelector('svg.map .due, svg.map .unrest')).toBeNull();
    // Every mark of the state is there, wordless.
    for (const mark of ['.walls', '.bite', '[data-husk] .dart', '[data-beeline-end]', '[data-beeline]', '.pip', '.corner']) expect(root.querySelector(`svg.map ${mark}`), mark).not.toBeNull();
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

  it('writes the time before a fallen demon comes back over its mark, and nothing where the ground round it is all held (#623)', () => {
    const under = (...held: string[]) => {
      const s = crafted(Object.fromEntries(held.map((k) => [k, { side: 'hive' as const }])));
      return draw({ ...s, vow: 6, hive: { ...s.hive, returning: { '6,0': 299 } } }).querySelector('svg.map [data-cell="6,0"]')!;
    };
    const cell = under('6,0');
    expect(cell.querySelector('text.falls')!.textContent).toBe('299');
    expect(cell.querySelector('.demon')).not.toBeNull();
    expect(cell.getAttribute('aria-label')).toContain('its demon, buer, comes back in 299 s');
    expect(under('6,0', '7,0', '5,0', '6,1', '6,-1', '7,-1', '5,1').querySelector('text.falls')).toBeNull();
  });

  it('names a held cell’s level, walls, husk and bees', () => {
    const root = draw(lilithMidAttempt());
    expect(named(root, '1,1')).toMatch(/^Cell · the hive’s · depth 2 · level 2 · 3 of 3 walls/);
    expect(named(root, '0,2')).toContain('1 of 3 walls, the next 55% laid');
    expect(named(root, '2,-2')).toContain('0 of 3 walls, the next 60% laid · falls to the next surge · a husk flying at it');
    expect(named(root, '0,0')).toMatch(/^Heart · depth 0/);
  });

  it('names the shell’s cell’s demon, beeline, strike and time left, and its heart’s unrest and next surge', () => {
    const root = draw(lilithMidAttempt());
    expect(named(root, '2,-1')).toContain('beeline, cell 1, its end');
    expect(named(root, LILITH_HEART)).toBe('Galleria’s heart · depth 17 · unrest 1 of 15 · next surge in 0:42');
    // Under the vow at II the shell's unrest starts 4 higher, and reaches 4 further.
    expect(named(draw({ ...lilithMidAttempt(), vow: 2 }), LILITH_HEART)).toMatch(/^Galleria’s heart · depth 17 · hold 0% · unrest 5 of 19 · /);
    const struck = [...root.querySelectorAll('svg.map [data-cell][data-struck]')];
    expect(struck.length).toBeGreaterThan(0);
    for (const cell of struck) expect(cell.getAttribute('aria-label')).toMatch(/struck, falls in \d+ s · soldiers striking \d of \d/);
    const p = draw(initialState(3));
    expect(named(p, '4,0')).toBe('Cell · the Gate’s · depth 4 · demon, malphas');
  });
});
