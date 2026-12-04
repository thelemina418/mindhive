/**
 * The ledger shows honey per second beside honey (#187, GLOSSARY.md Ledger):
 * the rate of the mode producing now, or in tending what the layout would
 * make in a focus session, read as the player rearranges.
 */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { type GameState } from '../engine/engine';
import { focusing, inBreather, laid, passed, scenario } from '../engine/scenario.test-helper';

/** The ledger's Honey entry, as text, in one render of the App over `state`. */
const honeyEntry = (state: GameState): string => {
  const tree = App({ state: signal(state), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
  const ledger = findAll(tree, (n) => n.props['aria-label'] === 'Ledger')[0];
  return textContent(findAll(ledger, (n) => n.type === 'button' && textContent(n).startsWith('Honey'))[0]);
};

/** One Sol: 1.2 honey/s at the Heart in focus. */
const SOL = laid({ '1,0': 'Sol' });

describe('the ledger’s honey per second (#187)', () => {
  it('reads what the layout would make in a focus session while tending: `Honey · 0 · 1.2/s in focus`', () => {
    expect(honeyEntry(scenario(SOL))).toMatch(/^Honey · 0 · 1\.2\/s in focus$/);
  });

  it('follows the layout as the player lays it: an empty hive makes none, a Sol laid makes 1.2', () => {
    expect(honeyEntry(scenario())).toContain('· 0.0/s in focus');
    expect(honeyEntry(scenario(SOL))).toContain('· 1.2/s in focus');
  });

  it('reads the rate honey grows at in focus, as one second of the session makes it', () => {
    const s = scenario(SOL, focusing(25));
    expect(passed(1)(s).honey.sub(s.honey).toNumber()).toBeCloseTo(1.2, 6);
    expect(honeyEntry(s)).toContain('· 1.2/s in focus');
  });

  it('reads the breather’s rate in a breather, the hive running ×2, as one second of it makes', () => {
    const s = scenario(SOL, inBreather());
    expect(passed(1)(s).honey.sub(s.honey).toNumber()).toBeCloseTo(2.4, 6);
    expect(honeyEntry(s)).toContain('· 2.4/s in breather');
  });
});
