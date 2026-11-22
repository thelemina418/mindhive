import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { generateHive, hexOf, hiveRates, initialState, keyOf, neighbours, ring, type CellKey, type GameState, type Hex, type Planet } from '../engine/engine';

/** A hive of a game with ♂ and ♃ unsealed, a path of open cells reaching its ♄ sanctum, edited onto public state. */
function reachedSaturn(): { cell: Hex; state: GameState } {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  const hive = generateHive(s.seed, 2, unsealed);
  const cell = hexOf(hive.sanctums.Saturn!);
  const three = neighbours(cell).find((n) => ring(n) === 3)!;
  const two = neighbours(three).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const opened: Record<CellKey, { kind: 'open' }> = Object.fromEntries([three, two, one].map((c) => [keyOf(c), { kind: 'open' } as const]));
  return { cell, state: { ...s, swarms: 2, unsealed, hive: { ...hive, cells: { ...hive.cells, ...opened } } } };
}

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
