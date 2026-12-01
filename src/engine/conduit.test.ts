import { describe, expect, it } from 'vitest';
import { apply, disclosure, grimoireEntries, hiveRates, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import { eq } from './num';
import { startFocus } from './focus.test-helper';
import { conquerSanctum, SANCTUM } from './sanctum.test-helper';

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

describe('Conduit allowance', () => {
  it('is granted, 1, by conquering the ☿ sanctum', () => {
    expect(initialState().hive.allowance.sigils.Conduit ?? 0).toBe(0);
    expect(conquerSanctum('Mercury').hive.allowance.sigils.Conduit).toBe(1);
  });

  it('is not granted by the ♀ sanctum', () => {
    expect(conquerSanctum('Venus').hive.allowance.sigils.Conduit ?? 0).toBe(0);
  });

  /** ☿ conquered, then ♀ unsealed too and a swarm taken, leaving the bivouac with `queen` bought. */
  const swarmedAfterMercury = (queen: GameState['queen'] = {}): GameState => {
    const mercury = conquerSanctum('Mercury');
    const bivouac = run({ ...mercury, unsealed: [...mercury.unsealed, 'Venus'] }, { type: 'swarm', at: 0 });
    return run({ ...bivouac, queen }, { type: 'found', at: 0 });
  };

  it('is kept for good once ☿ is unsealed: the next hive has it too', () => {
    const founded = swarmedAfterMercury();
    expect(founded.swarms).toBe(1);
    expect(founded.hive.allowance.sigils.Conduit).toBe(1);
  });

  it('is the permanent one plus the Queen level', () => {
    expect(swarmedAfterMercury({ conduit: 2 }).hive.allowance.sigils.Conduit).toBe(3);
  });
});

describe('placeSigil', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  const conduit = (cell: Hex): Action => ({ type: 'placeSigil', sigil: 'Conduit', cell, at: 0 });

  it('places a Conduit on a free cell within the allowance', () => {
    const s = run(conquerSanctum('Mercury'), conduit(A));
    expect(s.hive.contents[keyOf(A)]).toEqual({ kind: 'sigil', sigil: 'Conduit' });
  });

  it('is refused beyond the allowance', () => {
    const once = run(conquerSanctum('Mercury'), conduit(A));
    expect(run(once, conduit(B))).toBe(once);
    const none = initialState();
    expect(run(none, conduit(A))).toBe(none);
  });

  it('is refused on a cell that is not free', () => {
    const s = conquerSanctum('Mercury');
    const sol = run(s, { type: 'place', variety: 'Sol', cell: A, at: 0 });
    expect(run(sol, conduit(A))).toBe(sol);
    // The Heart, a qliphah and a cell beyond the radius.
    for (const cell of [{ q: 0, r: 0 }, SANCTUM.Venus.cell, { q: 3, r: 0 }]) expect(run(s, conduit(cell))).toBe(s);
  });

  it('is refused outside tending', () => {
    const focusing = startFocus(conquerSanctum('Mercury'), 0, 90);
    expect(run(focusing, conduit(A))).toBe(focusing);
  });

  it('gives the allowance back when the Conduit is removed', () => {
    const s = run(conquerSanctum('Mercury'), conduit(A), { type: 'remove', cell: A, at: 0 });
    expect(run(s, conduit(B)).hive.contents[keyOf(B)]).toEqual({ kind: 'sigil', sigil: 'Conduit' });
  });
});

describe('a placed Conduit', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  /** Sol on B, which A would join to the Heart. */
  const stranded = () => run(conquerSanctum('Mercury'), { type: 'place', variety: 'Sol', cell: B, at: 0 });
  const bridged = () => run(stranded(), { type: 'placeSigil', sigil: 'Conduit', cell: A, at: 0 });

  it('joins a route that was stranded without it', () => {
    expect(eq(hiveRates(stranded()).honey, 0)).toBe(true);
    // Sol: 2 qi/s drained 10% = 1.8; the Conduit passes all of it.
    expect(eq(hiveRates(bridged()).honey, 1.8)).toBe(true);
  });

  it('diverts nothing and is not drained beside the target', () => {
    const s = run(bridged(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    const rates = hiveRates(s);
    expect(eq(rates.diversion['1,-1']!, 0)).toBe(true);
    expect(eq(rates.honey, 1.8)).toBe(true);
    expect(rates.byCell[keyOf(A)]!.drain).toBe(0);
  });
});

describe('disclosure and the Grimoire', () => {
  const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

  it('disclose the Conduit readout only with Conduit allowance', () => {
    expect(disclosure(initialState())).not.toContain('Conduit');
    expect(disclosure(conquerSanctum('Venus'))).not.toContain('Conduit');
    const mercury = conquerSanctum('Mercury');
    // After the placeable glyphs, before the qliphah.
    const list = disclosure(mercury);
    expect(list.indexOf('Conduit')).toBe(list.indexOf('Hermes') + 1);
    // Placed, the allowance is still there.
    expect(disclosure(run(mercury, { type: 'placeSigil', sigil: 'Conduit', cell: { q: 1, r: 0 }, at: 0 }))).toContain('Conduit');
  });

  it('reveal the Conduit entry with the first Conduit allowance, after ♀ Venus', () => {
    expect(appeared(conquerSanctum('Venus'))).not.toContain('Conduit');
    const list = appeared(conquerSanctum('Venus', conquerSanctum('Mercury')));
    expect(list.indexOf('Conduit')).toBe(list.indexOf('Venus') + 1);
  });
});
