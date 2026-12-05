/** Vows on screen (spec 17, #194): the vow row in the bivouac, the vow Inspector, and the vows a qliphah's Inspector names. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type Inspected } from './App';
import { inspect } from './Inspector';
import { SwarmDialog } from './SwarmDialog';
import { inspectVow } from './vowReadout';
import { findAll, textContent } from './vnode.test-helper';
import { hexOf, hiveRates, isMapped, keyOf, TUNING, type Action, type GameState, type Hex } from '../engine/engine';
import { acted, all, cleared, holding, inBivouac, laid, scenario, unsealed, vowed } from '../engine/scenario.test-helper';
import type { Num } from '../engine/num';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;

const ui = (state: GameState, inspected = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, begin: signal(null) };
  const tree = App(props);
  const row = () => findAll(tree, (n: Node) => n.props['aria-label'] === 'Vows');
  const vow = (id: string) => findAll(row(), (n: Node) => n.props['data-vow'] === id)[0]!;
  return { sent, row, vow, inspected };
};

/** A first hive past ☿ and ♀ that has conquered every cell it maps, swarmed into the bivouac: vows disclosed. */
const disclosed = (...steps: Parameters<typeof all>) => scenario(unsealed('Mercury', 'Venus'), cleared, inBivouac(), ...steps);

describe('the vow row in the bivouac', () => {
  it('is not drawn until vows are disclosed', () => {
    expect(ui(scenario(unsealed('Mercury', 'Venus'), inBivouac())).row()).toHaveLength(0);
  });

  it('lists the four vows with their multipliers, each pressed when taken', () => {
    const v = ui(disclosed(vowed('Weight')));
    expect(v.row()).toHaveLength(1);
    expect(textContent(v.vow('Weight'))).toBe(`Weight · ×${TUNING.vows.Weight.jelly}`);
    expect(v.vow('Weight').props['aria-pressed']).toBe(true);
    expect(v.vow('Wards').props['aria-pressed']).toBe(false);
  });

  it('takes a vow on a click, sets one aside on another, and selects it in the Inspector', () => {
    const v = ui(disclosed(vowed('Weight')));
    (v.vow('Wards').props.onClick as () => void)();
    (v.vow('Weight').props.onClick as () => void)();
    expect(v.sent).toEqual([
      { type: 'setVow', vow: 'Wards', taken: true, at: 1234 },
      { type: 'setVow', vow: 'Weight', taken: false, at: 1234 },
    ]);
    expect(v.inspected.value).toBe('Weight');
  });

  it('marks a fulfilled vow', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight'), acted({ type: 'found', at: 0 }), cleared, inBivouac());
    expect(textContent(ui(s).vow('Weight'))).toBe(`Weight · ×${TUNING.vows.Weight.jelly} · fulfilled`);
  });

  it('is not in the column outside the bivouac', () => {
    expect(ui(scenario(unsealed('Mercury', 'Venus'), cleared)).row()).toHaveLength(0);
  });
});

describe('the swarm confirmation', () => {
  const keeps = (s: GameState) => textContent(findAll(SwarmDialog({ state: s, open: signal(true), dispatch: () => {}, now: () => 0 }), (n: Node) => n.props['aria-label'] === 'Keeps')[0]);

  it('lists the vows among what a swarm keeps once they are disclosed, and not before', () => {
    expect(keeps(scenario(unsealed('Mercury', 'Venus')))).not.toContain('Vows');
    expect(keeps(scenario(unsealed('Mercury', 'Venus'), cleared))).toContain('Vows taken and fulfilled');
  });
});

describe('the Inspector', () => {
  it('reads a vow: its multiplier, its hardship, its reward, and whether it is fulfilled', () => {
    const lines = inspectVow('Weight', disclosed());
    expect(lines[0]).toBe(`Weight · royal jelly ×${TUNING.vows.Weight.jelly}`);
    expect(lines.slice(1).join(' ')).toMatch(/every resistance multiplied/);
    expect(lines.at(-1)).toMatch(/^Fulfilled reward: /);
  });

  /** An ordinary qliphah of `s` on the map: its resistance line. */
  const resistanceLine = (s: GameState): string => {
    const cell: Hex = Object.keys(s.hive.cells).map(hexOf).find((c) => {
      const at = s.hive.cells[`${c.q},${c.r}`]!;
      return at.kind === 'sealed' && at.sanctum === null && isMapped(s.hive, c);
    })!;
    return inspect(cell, s, hiveRates(s)).find((l) => l.startsWith('Resistance'))!;
  };

  it('names the vows acting on a qliphah, on its resistance line', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight', 'Regrowth'), acted({ type: 'found', at: 0 }));
    expect(resistanceLine(s)).toMatch(/ · bound by Regrowth, Weight$/);
  });

  it('names none on a qliphah of a hive bound by no vow', () => {
    expect(resistanceLine(scenario(unsealed('Mercury', 'Venus')))).not.toMatch(/bound by/);
  });
});

describe('the Inspector under Regrowth (#195)', () => {
  const bound = (...vows: Parameters<typeof vowed>) => scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed(...vows), acted({ type: 'found', at: 0 }), laid({ '1,0': 'Sol' }));
  const lines = (s: GameState, cell: Hex) => inspect(cell, s, hiveRates(s));

  it('the target reads its net rate: qi/s diverted and qi/s regrowing', () => {
    const s = bound('Regrowth');
    const t = s.hive.target!;
    // Its resistance 1 050 regrows 0.029 qi/s, read to two places as diversion is.
    expect((s.hive.cells[keyOf(t)] as { resistance: Num }).resistance.toNumber()).toBe(1050);
    expect(lines(s, t).find((l) => l.startsWith('Diverting'))).toBe('Diverting 0.40 qi/s · −0.02/s regrowing · −0.40 honey/s');
  });

  it('a qliphah holding qi reads what it regrows; one holding none, or in a hive not bound, nothing', () => {
    const s0 = bound('Regrowth');
    const other = Object.keys(s0.hive.cells).map(hexOf).find((c) => s0.hive.cells[keyOf(c)]!.kind === 'sealed' && keyOf(c) !== keyOf(s0.hive.target!) && isMapped(s0.hive, c))!;
    expect(lines(s0, other).join('\n')).not.toMatch(/regrowing/i);
    expect(lines(holding(other, 0.5)(s0), other).at(-1)).toMatch(/^Regrowing .+ qi\/s$/);
    const plain = bound();
    expect(lines(holding(other, 0.5)(plain), other).join('\n')).not.toMatch(/regrowing/i);
    expect(lines(plain, plain.hive.target!).join('\n')).not.toMatch(/regrowing/);
  });
});
