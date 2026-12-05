/** Each purchase's honey/s gain on the current layout (#201), in the Zodiac table and the Inspector. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { keyOf, reveal, type Decan, type GameState, type Hex } from '../engine/engine';
import { aside } from '../engine/target.test-helper';
import { acted, all, crossed, focusing, inAlbedo, laid, scenario, swarmed, unsealed, withElements, withHoney, withPlanetTime } from '../engine/scenario.test-helper';

/** One render of the App: the Zodiac's sign buttons and element levels by name, and the Inspector's lines. */
const ui = (state: GameState, inspected: Inspected | null = null) => {
  const tree = App({ state: signal(state), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(inspected), glance: signal(null), begin: signal(null) });
  const table = findAll(tree, (n) => n.props['aria-label'] === 'Zodiac');
  const sign = (name: string) => findAll(table, (n) => n.type === 'button' && n.props['data-sign'] === name)[0]!;
  const element = (name: string) => findAll(tree, (n) => n.type === 'button' && n.props['data-element'] === name)[0]!;
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0]!;
  return { sign, element, lines: findAll(panel, (n) => n.type === 'p').map(textContent) };
};

const A: Hex = { q: 1, r: 0 };

/** Sol alone beside the Heart, in Albedo where the signs open: 1.2 honey/s of raw qi, which a level of raw qi raises by 10% (+0.12), and no sign at all, as a sign acts only on its element's qi (#207). */
const LONE_SOL = all(inAlbedo, laid({ [keyOf(A)]: 'Sol' }));

describe('a sign’s gain in the Zodiac table', () => {
  it('follows its cost in tending: ♌ Leo · 0 · 50 · ±0/s on a lone Sol', () => {
    expect(ui(scenario(LONE_SOL)).sign('Leo').props.children).toBe('♌\uFE0E Leo · 0 · 50 · ±0/s');
  });

  it('says a sign adds nothing on this layout: ♋ Cancer · 0 · 80 · ±0/s', () => {
    expect(ui(scenario(LONE_SOL)).sign('Cancer').props.children).toBe('♋\uFE0E Cancer · 0 · 80 · ±0/s');
  });

  it('follows the layout as the player rearranges it: raw qi’s level adds +0.1/s on a lone Sol, and nothing once the Sol is taken off', () => {
    expect(textContent(ui(scenario(LONE_SOL)).element('Raw'))).toBe('Raw +0.1/s');
    const removed = all(LONE_SOL, acted({ type: 'remove', cell: A, at: 0 }))(scenario());
    expect(textContent(ui(removed).element('Raw'))).toBe('Raw ±0/s');
  });

  it('stands in the focus panel too, after the levels the honey buys', () => {
    expect(ui(scenario(LONE_SOL, withHoney(60), focusing())).sign('Leo').props.children).toBe('♌\uFE0E Leo · 0 · 50 · ×1 · ±0/s');
  });

  it('reads its glyph, cost and gain once the decan columns show, its name and level in its label, so a row still fits the column', () => {
    const decans = reveal(scenario(unsealed('Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'), crossed(), swarmed(1), LONE_SOL));
    expect(decans.revealedDecans.length).toBeGreaterThan(0);
    const leo = ui(decans).sign('Leo');
    expect(leo.props.children).toBe('♌\uFE0E 50 · ±0/s');
    expect(leo.props['aria-label']).toBe('Leo · 0 · 50 · ±0/s');
  });
});

describe('a purchase’s gain in the Inspector', () => {
  it('reads an element level’s gain in words, under its readout', () => {
    expect(ui(scenario(LONE_SOL), 'Raw').lines.slice(0, 2)).toEqual(['Raw qi · 0 · 50', '+0.1 honey/s in focus on this layout']);
  });

  it('reads an open sign’s gain under its readout: none on raw qi, which no sign acts on (#207)', () => {
    expect(ui(scenario(LONE_SOL), 'Leo').lines.slice(0, 2)).toEqual(['♌\uFE0E Leo · 0 · 50', 'Adds no honey/s on this layout']);
  });

  it('says so when a sign adds nothing on this layout', () => {
    expect(ui(scenario(LONE_SOL), 'Cancer').lines[1]).toBe('Adds no honey/s on this layout');
  });

  it('reads what a sign adds where qi of its element reaches the Heart: ♋ on Sol behind Luna', () => {
    // ♋ adds 10% of Sol’s 1 qi/s at Luna, drained 20%: 0.08 Water qi/s, worth ×2 at 🜄 4: +0.16.
    expect(ui(aside(scenario(inAlbedo, laid({ '2,0': 'Sol', '1,0': 'Luna' }), withElements({ Water: 4 }))), 'Cancer').lines[1]).toBe('+0.1 honey/s in focus on this layout');
  });

  it('shows none for a sealed sign', () => {
    expect(ui(scenario(LONE_SOL), 'Scorpio').lines).toEqual(['♏\uFE0E Scorpio · ruled by ♂ · sealed']);
  });

  /** Sol on r = 0 beyond three ☿, in a radius-5 hive: its route runs through ♍ III's line. */
  const SOL_THROUGH_HERMES = all(
    unsealed('Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'),
    crossed(),
    swarmed(1),
    withPlanetTime({ Mercury: 1e7 }),
    laid({ '1,0': 'Hermes', '2,0': 'Hermes', '3,0': 'Hermes', '4,0': 'Sol' }),
  );

  it.each<[Decan, RegExp]>([
    ['Virgo III', /^\+[\d.]+ honey\/s in focus on this layout$/],
    ['Leo I', /^Adds no honey\/s on this layout$/],
  ])('reads a decan’s gain under its readout: %s', (decan, line) => {
    const s = reveal(scenario(SOL_THROUGH_HERMES));
    expect(ui(s, decan).lines[1]).toMatch(line);
  });
});
