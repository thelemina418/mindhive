/** Radius 5 hives on the map (spec 08, #51). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { generateHive, hexOf, keyOf, type GameState, type Hex } from '../engine/engine';
import { ABYSS_JELLY, ALL_UNSEALED, besideSupernals, citrinitasState } from '../engine/abyss.test-helper';
import { conquer } from '../engine/conquest';

const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

/** The `data-state` of `cell` as the map draws it. */
const drawnAs = (h: string, cell: Hex) => h.match(new RegExp(`<g[^>]*data-state="([a-z]+)"[^>]*data-cell="${keyOf(cell)}"`))![1];

/** A game in Rubedo, in a hive founded with the Abyss crossed. */
function rubedoState(): GameState {
  const s = citrinitasState();
  return { ...s, swarms: 7, abyssCrossed: true, hive: generateHive(s.seed, 7, ALL_UNSEALED, ABYSS_JELLY, true) };
}

describe('ring 5 on the map', () => {
  it('is drawn as cells in a Rubedo hive: 29 qliphoth and the open Supernals cell, with no Abyss', () => {
    const s = rubedoState();
    const h = html(s);
    expect(h).not.toContain('data-state="abyss"');
    expect(h).not.toContain('data-state="unmapped"');
    expect(drawnAs(h, hexOf(s.hive.sanctums.Supernals!))).toBe('open');
  });

  it('is drawn as the Abyss in the hive the Abyss fell in, which keeps its Citrinitas radius', () => {
    const { cell, state } = besideSupernals();
    const crossed = conquer({ ...state, hive: { ...state.hive, target: cell } });
    expect(crossed.abyssCrossed).toBe(true);
    expect(html(crossed).match(/data-state="abyss"/g)).toHaveLength(30 - 1);
  });
});
