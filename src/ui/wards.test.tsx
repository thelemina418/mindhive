/** The Wards vow on screen (spec 17, #197): the ward marked on the map, and named on its qliphah's Inspector line. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { hexOf, hiveRates, keyOf, ring, wardsOf, type GameState, type Hex } from '../engine/engine';
import { acted, inBivouac, scenario, unsealed, vowed } from '../engine/scenario.test-helper';

const html = (s: GameState) => render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
/** The markup of the map cell at `c`. */
const cellMarkup = (h: string, c: Hex) => h.match(new RegExp(`<g[^>]*data-cell="${keyOf(c)}"[^>]*>(.*?)</g>`))![1]!;

/** A hive founded bound by Wards. */
const warded = () => scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Wards'), acted({ type: 'found', at: 0 }));
/** An ordinary qliphah of `s` that is not warded. */
const unwarded = (s: GameState): Hex =>
  hexOf(
    Object.keys(s.hive.cells).find((k) => {
      const c = s.hive.cells[k]!;
      return c.kind === 'sealed' && c.sanctum === null && !wardsOf(s.hive).includes(k) && ring(hexOf(k)) <= s.hive.maxRadius;
    })!,
  );

describe('the wards on screen', () => {
  it('marks each warded qliphah on the map, and no other', () => {
    const s = warded();
    const h = html(s);
    for (const k of wardsOf(s.hive)) expect(cellMarkup(h, hexOf(k))).toContain('class="ward"');
    expect(cellMarkup(h, unwarded(s))).not.toContain('class="ward"');
  });

  it("names Wards on a warded qliphah's resistance line only", () => {
    const s = warded();
    const line = (c: Hex) => inspect(c, s, hiveRates(s)).find((l) => l.startsWith('Resistance'))!;
    expect(line(hexOf(wardsOf(s.hive)[0]!))).toMatch(/ · bound by Wards$/);
    expect(line(unwarded(s))).not.toMatch(/bound by/);
  });
});
