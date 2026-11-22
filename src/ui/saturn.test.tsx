import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { hiveRates, keyOf, type GameState, type Hex } from '../engine/engine';
import { besideSaturn } from '../engine/saturn.test-helper';

/** The ♄ sanctum's cell, and a hive whose open cells reach it. */
const reachedSaturn = (): { cell: Hex; state: GameState } => besideSaturn();

const html = (s: GameState, inspected: Hex | null = null) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} />);

describe('the ♄ sanctum in the UI', () => {
  it('reads ♄ sanctum · sealed in the Inspector', () => {
    const { cell, state } = reachedSaturn();
    expect(inspect(cell, state, hiveRates(state))).toEqual(['♄ sanctum · sealed']);
  });

  it('draws the cell as a sealed sanctum with ♄’s glyph, and the rest of ring 4 unmapped', () => {
    const { cell, state } = reachedSaturn();
    const h = html(state);
    const drawn = h.match(new RegExp(`<g[^>]*data-state="([a-z]+)"[^>]*data-cell="${keyOf(cell)}"[^>]*>(.*?)</g>`))!;
    expect(drawn[1]).toBe('sealed');
    expect(drawn[2]).toContain('♄');
    expect(h.match(/data-state="unmapped"/g)).toHaveLength(24 - 1 + 30);
  });

  it('offers no Target button when it is clicked, though it borders the hive', () => {
    const { cell, state } = reachedSaturn();
    const h = html(state, cell);
    expect(h).toContain('♄ sanctum · sealed');
    expect(h).not.toMatch(/>Target</);
  });
});
