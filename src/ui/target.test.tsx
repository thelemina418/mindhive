import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { findAll } from './vnode.test-helper';
import { advance, apply, hiveRates, initialState, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A that does not border B. */
const BESIDE_A: Hex = { q: 1, r: -1 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });
const readout = (cell: Hex, s: GameState) => inspect(cell, s, hiveRates(s));
const puzzle = () => run(initialState(), place('Sol', B), place('Luna', A));

describe('the Inspector on a target', () => {
  it('shows what the target diverts and what it costs in honey', () => {
    expect(readout(BESIDE_A, run(puzzle(), target(BESIDE_A)))).toEqual([
      'Qliphah · ring 1',
      'Conquering it adds the cell to the hive',
      'Resistance 1 000 · 0%',
      'Diverting 0.25 qi/s · −0.25 honey/s',
    ]);
  });

  it('shows no Diverting line on a qliphah that is not the target', () => {
    expect(readout({ q: 0, r: 1 }, run(puzzle(), target(BESIDE_A))).join(' ')).not.toMatch(/Diverting/);
  });

  it('moves a bordering glyph’s drain onto its conquest line, with what it diverts', () => {
    const lines = readout(A, run(puzzle(), target(BESIDE_A)));
    expect(lines).toEqual([
      '☽ Luna · Salt · tints 🜄',
      'Fixes 30% of passing qi into Tide',
      'On route from Sol · 1.8 qi/s through',
      'Tide  0  · releases in next breather',
      'Drain 20% · Diverting 0.25 qi/s',
    ]);
  });

  it('gives a glyph not bordering the target its drain alone on the conquest line', () => {
    expect(readout(B, run(puzzle(), target(BESIDE_A)))).toEqual([
      '☉ Sol · Sulphur · source',
      'Emits raw qi and multiplies passing qi ×2',
      'On route to Heart · 1.0 qi/s through',
      'Honey · 0.7/s from this source',
      'Drain 10%',
    ]);
  });

  it('keeps a source beside the target within 5 lines: name, effect, route, honey, conquest', () => {
    const s = run(initialState(), place('Sol', A), target(BESIDE_A));
    const lines = readout(A, s);
    expect(lines).toHaveLength(5);
    expect(lines.at(-1)).toMatch(/^Drain 20% · Diverting /);
  });

  it('keeps every readout within 5 lines with a target set', () => {
    const s = run(puzzle(), target({ q: 1, r: 1 }));
    for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) expect(readout({ q, r }, s).length).toBeLessThanOrEqual(5);
  });
});

describe('the Inspector on an element-locked target', () => {
  /** Sol on A alone, its raw qi beside BESIDE_A, now locked to Water and targeted. */
  const waterLocked = (): GameState => {
    const s = run(initialState(), place('Sol', A));
    const at = s.hive.cells['1,-1'];
    if (at?.kind !== 'sealed') throw new Error('(1,-1) is not sealed');
    const locked: GameState = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, '1,-1': { ...at, lock: 'Water' } } } };
    return apply(locked, target(BESIDE_A));
  };

  it('shows what it accepts and a zero Diverting line when no bordering qi matches', () => {
    expect(readout(BESIDE_A, waterLocked())).toEqual([
      'Qliphah · ring 1',
      'Conquering it adds the cell to the hive',
      'Resistance 1\u2009000 · 0%',
      'Accepts 🜄 only',
      'Diverting 0 qi/s · −0 honey/s',
    ]);
  });

  it('shows the raw-qi glyph beside it diverting nothing', () => {
    expect(readout(A, waterLocked()).at(-1)).toBe('Drain 20% · Diverting 0 qi/s');
  });
});

describe('targeting from the Inspector', () => {
  const ui = (state: GameState, cell: Hex, sent: Action[] = []) => {
    const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected: signal(cell), begin: signal(null) });
    const button = (label: string) => findAll(tree, (n) => n.type === 'button' && n.props.children === label)[0];
    return { tree, button };
  };

  it('offers Target in tending on a bordering qliphah, dispatching target stamped with the time', () => {
    const sent: Action[] = [];
    const { button } = ui(initialState(), BESIDE_A, sent);
    (button('Target')!.props.onClick as () => void)();
    expect(sent).toEqual([{ type: 'target', cell: BESIDE_A, at: 1234 }]);
  });

  it('offers no Target outside tending, on a qliphah not bordering the hive, or on a glyph', () => {
    expect(ui(startFocus(initialState(), 0), BESIDE_A).button('Target')).toBeUndefined();
    expect(ui(initialState(), { q: 0, r: -2 }).button('Target')).toBeUndefined();
    expect(ui(puzzle(), A).button('Target')).toBeUndefined();
  });

  it('offers Clear target on the current target, dispatching clearTarget', () => {
    const sent: Action[] = [];
    const { button } = ui(run(initialState(), target(BESIDE_A)), BESIDE_A, sent);
    expect(button('Target')).toBeUndefined();
    (button('Clear target')!.props.onClick as () => void)();
    expect(sent).toEqual([{ type: 'clearTarget', at: 1234 }]);
  });

  it('offers neither control on the target outside tending', () => {
    const focusing = startFocus(run(initialState(), target(BESIDE_A)), 0);
    expect(ui(focusing, BESIDE_A).button('Clear target')).toBeUndefined();
  });

  it('offers neither control while an honesty report is owed', () => {
    const hidden = apply(startFocus(run(puzzle(), target(BESIDE_A)), 0), { type: 'hide', at: 0 });
    const owed = apply(advance(hidden, 60, 'focus'), { type: 'endFocus', at: 60_000 });
    expect(owed.honesty).not.toBeNull();
    expect(ui(owed, BESIDE_A).button('Clear target')).toBeUndefined();
    expect(ui(owed, { q: -1, r: 0 }).button('Target')).toBeUndefined();
  });
});

describe('the target on the hive', () => {
  const html = (s: GameState) =>
    render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
  const cellHtml = (s: GameState, k: string) => html(s).match(new RegExp(`<g[^>]*data-cell="${k}"[^>]*>[\\s\\S]*?</g>`))![0];

  it('draws the target inset, with a thin resistance bar', () => {
    const cell = cellHtml(run(initialState(), target(BESIDE_A)), '1,-1');
    expect(cell).toMatch(/class="cell qliphah target/);
    expect(cell).toMatch(/class="inset"/);
    expect(cell).toMatch(/class="bar"/);
  });

  it('draws no inset or bar on a qliphah that is not the target', () => {
    const cell = cellHtml(run(initialState(), target(BESIDE_A)), '0,1');
    expect(cell).not.toMatch(/class="inset"|class="bar"/);
  });
});

describe('conquest progress', () => {
  const html = (s: GameState) =>
    render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
  /** 2 000 s of visible focus at 0.252 qi/s: 504 of 1 000 absorbed. */
  const halfway = () => advance(startFocus(run(puzzle(), target(BESIDE_A)), 0, 90), 2000, 'focus');

  it('shows the Conquest bar on the focus screen, filled by the absorbed share', () => {
    expect(html(halfway())).toContain('Conquest ▕█████░░░░░▏ 50%');
  });

  it('shows no Conquest bar without a target, nor outside focus', () => {
    expect(html(startFocus(puzzle(), 0, 90))).not.toContain('Conquest ▕');
    expect(html(run(puzzle(), target(BESIDE_A)))).not.toContain('Conquest ▕');
  });

  it('shows the absorbed share in the Inspector and fills the map’s bar with it', () => {
    const s = halfway();
    expect(readout(BESIDE_A, s)[2]).toBe('Resistance 1 000 · 50%');
    // A stroked line across half the bar's 9.07 units.
    const [, x1, x2] = html(s).match(/<line class="bar-fill" x1="([\d.-]+)"[^>]*x2="([\d.-]+)"/)!;
    expect(Number(x2) - Number(x1)).toBeCloseTo(4.54, 1);
  });
});
