import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { hexOf, hiveRates, keyOf, type GameState, type Hex } from '../engine/engine';
import { besideSaturn, saturnHive } from '../engine/saturn.test-helper';
import { fmt } from '../engine/num';

/** The ♄ sanctum's cell, and a hive whose open cells reach it. */
const reachedSaturn = (): { cell: Hex; state: GameState } => besideSaturn();

const html = (s: GameState, inspected: Hex | null = null) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} />);

describe('the ♄ sanctum in the UI', () => {
  it('reads like every sanctum in the Inspector: its planet, what conquering it does, and its resistance', () => {
    const { cell, state } = reachedSaturn();
    const at = state.hive.cells[keyOf(cell)]!;
    const resistance = at.kind === 'sealed' ? fmt(at.resistance) : '';
    expect(inspect(cell, state, hiveRates(state))).toEqual(['♄ Sanctum · Saturn · Satariel', 'Conquering it unseals Saturn', `Resistance ${resistance} · 0%`]);
  });

  it('draws the cell as a sealed sanctum with ♄’s glyph, and the rest of ring 4 unmapped', () => {
    const { cell, state } = reachedSaturn();
    const h = html(state);
    const drawn = h.match(new RegExp(`<g[^>]*data-state="([a-z]+)"[^>]*data-cell="${keyOf(cell)}"[^>]*>(.*?)</g>`))!;
    expect(drawn[1]).toBe('sealed');
    expect(drawn[2]).toContain('♄');
    expect(h.match(/data-state="unmapped"/g)).toHaveLength(24 - 1 + 30);
  });

  it('offers Target when it is clicked, once it borders the hive', () => {
    const { cell, state } = reachedSaturn();
    expect(html(state, cell)).toMatch(/>Target</);
  });

  it('offers no Target while it does not border the hive', () => {
    const state = saturnHive();
    expect(html(state, hexOf(state.hive.sanctums.Saturn!))).not.toMatch(/>Target</);
  });
});
