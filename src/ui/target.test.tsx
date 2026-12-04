import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { inspect } from './Inspector';
import { Ledger } from './Ledger';
import { ConquestEntry } from './ConquestEntry';
import { D } from '../engine/num';
import { findAll, textContent } from './vnode.test-helper';
import { advance, apply, cellsWithin, hiveRates, initialState, isTargetable, keyOf, type Action, type GameState, type Hex } from '../engine/engine';
import { hiddenFocus, startFocus } from '../engine/focus.test-helper';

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

  /** The Water-locked target in Albedo, with Ares beside Sol off its route, so Lamed (♂–☉) is lit; `ares` Ares, each beside Sol. */
  const lamedLit = (ares = 1): GameState => {
    const s = waterLocked();
    const extra: [string, Hex][] = ([['0,1', { q: 0, r: 1 }], ['1,1', { q: 1, r: 1 }]] as [string, Hex][]).slice(0, ares);
    const cells = { ...s.hive.cells, ...Object.fromEntries(extra.map(([k]) => [k, { kind: 'open' } as const])) };
    const contents = { ...s.hive.contents, ...Object.fromEntries(extra.map(([k]) => [k, { kind: 'glyph', planet: 'Mars', variety: 'Ares' } as const])) };
    return { ...s, swarms: 1, unsealed: [...s.unsealed, 'Mars'], hive: { ...s.hive, cells, contents } };
  };

  it('names Lamed and its live share while Lamed is lit (spec 14)', () => {
    const s = lamedLit();
    expect(hiveRates(s).paths.map((p) => p.path)).toEqual(['Lamed']);
    expect(readout(BESIDE_A, s)).toContain('Accepts 🜄 only · Lamed · other qi counts at 25%');
    // Two ♂ touching ☉: strength 1 + ½ ln 2, so 25% × 1.3466, floored to 33%.
    expect(readout(BESIDE_A, lamedLit(2))).toContain('Accepts 🜄 only · Lamed · other qi counts at 33%');
    expect(readout(BESIDE_A, s).length).toBeLessThanOrEqual(5);
  });

  it('names Lamed and its share on the ledger’s conquest entry (spec 14)', () => {
    const entry = (state: GameState) => textContent(ConquestEntry({ state }));
    expect(entry(lamedLit())).toContain('Lamed · other qi counts at 25%');
    expect(entry(waterLocked())).not.toContain('Lamed');
  });

  it('says on a Fire lock that raw qi is not Fire there (spec 14)', () => {
    const s = waterLocked();
    const at = s.hive.cells['1,-1'];
    if (at?.kind !== 'sealed') throw new Error('(1,-1) is not sealed');
    const fire: GameState = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, '1,-1': { ...at, lock: 'Fire' } } } };
    expect(readout(BESIDE_A, fire)).toContain('Accepts 🜂 only · raw qi is not Fire for a lock');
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

  it('draws Target disabled in focus and in a breather, dispatching nothing', () => {
    const sent: Action[] = [];
    const breathing = { ...initialState(), session: { ...initialState().session, mode: 'breather' as const } };
    for (const s of [startFocus(initialState(), 0), breathing]) {
      const target = ui(s, BESIDE_A, sent).button('Target')!;
      expect(target.props.disabled).toBe(true);
      (target.props.onClick as (() => void) | undefined)?.();
    }
    expect(sent).toEqual([]);
  });

  it('draws Target disabled in the bivouac, as in focus, dispatching nothing (#159)', () => {
    const sent: Action[] = [];
    const bivouac = apply({ ...initialState(), unsealed: ['Mercury', 'Venus'] }, { type: 'swarm', at: 0 });
    expect(bivouac.bivouac).toBe(true);
    const cell = cellsWithin(2).find((c) => isTargetable(bivouac.hive, c) && keyOf(c) !== (bivouac.hive.target && keyOf(bivouac.hive.target)))!;
    const target = ui(bivouac, cell, sent).button('Target')!;
    expect(target.props.disabled).toBe(true);
    (target.props.onClick as (() => void) | undefined)?.();
    expect(sent).toEqual([]);
  });

  it('offers no Target on a qliphah not bordering the hive, or on a glyph', () => {
    expect(ui(initialState(), { q: 0, r: -2 }).button('Target')).toBeUndefined();
    expect(ui(puzzle(), A).button('Target')).toBeUndefined();
  });

  it('offers no control on the current target: targeting another qliphah is the only change', () => {
    const { button } = ui(run(initialState(), target(BESIDE_A)), BESIDE_A);
    expect(button('Target')).toBeUndefined();
    expect(button('Clear target')).toBeUndefined();
  });

  it('offers no Target while an honesty report is owed', () => {
    const owed = apply(hiddenFocus(run(puzzle(), target(BESIDE_A)), 0), { type: 'endFocus', at: 60_000 });
    expect(owed.honesty).not.toBeNull();
    expect(ui(owed, { q: -1, r: 0 }).button('Target')).toBeUndefined();
  });
});

describe('the target on the hive', () => {
  const html = (s: GameState) =>
    render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
  const cellHtml = (s: GameState, k: string) => html(s).match(new RegExp(`<g[^>]*data-cell="${k}"[^>]*>[\\s\\S]*?</g>`))![0];

  it('draws the target inset', () => {
    const cell = cellHtml(run(initialState(), target(BESIDE_A)), '1,-1');
    expect(cell).toMatch(/class="cell qliphah target/);
    expect(cell).toMatch(/class="inset"/);
  });

  it('draws no inset or trace on a qliphah that is not the target', () => {
    const cell = cellHtml(run(initialState(), target(BESIDE_A)), '0,1');
    expect(cell).not.toMatch(/class="inset"|class="trace"/);
  });
});

describe('conquest progress', () => {
  const html = (s: GameState) =>
    render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
  /** 2 000 s of visible focus at 0.252 qi/s: 504 of 1 000 absorbed. */
  const halfway = () => advance(startFocus(run(puzzle(), target(BESIDE_A)), 0, 90), 2000, 'focus');

  /** The ledger's Conquest entry as text, or undefined without one. */
  const ledgerConquest = (s: GameState, on: View = 'hive') => {
    const tree = App({ state: signal(s), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view: signal(on) });
    expect(findAll(tree, (n) => n.props['aria-label'] === { hive: 'Hive', almanac: 'Almanac', grimoire: 'Grimoire' }[on] || (on === 'hive' && n.props.class === 'hive'))).not.toHaveLength(0);
    const ledger = findAll(tree, (n) => n.props['aria-label'] === 'Ledger')[0]!;
    const entry = findAll(ledger, (n) => String(n.props.class ?? '').split(' ').includes('conquest'))[0];
    return entry && { text: textContent(entry), html: render(entry) };
  };

  it('shows the Conquest bar in the ledger with the resistance left, in focus', () => {
    expect(ledgerConquest(halfway())?.text).toBe('Conquest ▕█████░░░░░▏ 496 left');
  });

  it('shows it in the Almanac and the Grimoire views too', () => {
    // A session ended and another begun, so both views are disclosed.
    const played = advance(startFocus(apply(halfway(), { type: 'endFocus', at: 2_000_000 }), 2_000_000, 90), 100, 'focus');
    for (const view of ['almanac', 'grimoire'] as const) expect(ledgerConquest(played, view)?.text).toMatch(/^Conquest ▕█████░░░░░▏ \d+ left$/);
  });

  it('shows it in tending whenever a target is set, and nowhere without one', () => {
    expect(ledgerConquest(run(puzzle(), target(BESIDE_A)))?.text).toBe('Conquest ▕░░░░░░░░░░▏ 1\u2009000 left');
    // A lone Sol on B borders no qliphah the hive may target, so focus begins with none.
    expect(ledgerConquest(startFocus(run(initialState(), place('Sol', B)), 0, 90))).toBeUndefined();
  });

  it('sits in the ledger beside honey, before royal jelly and Spirit', () => {
    const shows = { spirit: true, jelly: true, goal: true, target: true, swarm: false };
    const tree = Ledger({ state: halfway(), spirit: D(1), honeyRate: { perSecond: D(1), mode: 'focus' }, shows, onSwarm: () => {} });
    const names = findAll(tree, (n) => n.props.class === 'name').map(textContent);
    expect(names.slice(0, 4)).toEqual(['Honey', 'Conquest', 'Royal jelly', 'Spirit']);
  });

  it('draws no Conquest bar in the side column', () => {
    const tree = App({ state: signal(halfway()), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
    const side = findAll(tree, (n) => n.props.class === 'side')[0]!;
    expect(textContent(side)).not.toContain('Conquest ▕');
  });

  it('puts the lock’s element symbol, in its hue, beside the number on an element-locked target', () => {
    // The first hive's Air-locked ring-2 qliphah, beside A.
    const locked = run(puzzle(), target({ q: 2, r: -1 }));
    const entry = ledgerConquest(locked)!;
    expect(entry.text).toMatch(/ left 🜁$/);
    expect(entry.html).toContain('class="element air"');
  });

  it('shows the absorbed share in the Inspector and traces it round the target’s outline', () => {
    const s = halfway();
    expect(readout(BESIDE_A, s)[2]).toBe('Resistance 1 000 · 50%');
    expect(html(s)).toMatch(/<polyline class="trace" data-share="0.504"/);
  });
});
