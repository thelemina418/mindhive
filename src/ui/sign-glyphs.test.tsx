/** Every sign on screen is asked for as a line glyph (spec 09, The map): the map, the Zodiac and decan rows, the Inspector. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type Inspected, type PanelTab } from './App';
import { D } from '../engine/num';
import { hexOf, initialState, reveal, type Decan, type GameState } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';
import { CONCEPTS, type Concept } from '../engine/engine';
import { Grimoire } from './Grimoire';

const html = (s: GameState, inspected: Inspected | null = null, tab: PanelTab = 'glyphs') =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} tab={signal(tab)} />);

/** Every zodiac sign in `h` not followed by U+FE0E. */
const bare = (h: string) => h.match(/[♈-♓](?!︎)/g) ?? [];

/** A game in Citrinitas with honey, some signs levelled and the Aries and Leo decans revealed. */
const citrinitas = (): GameState =>
  reveal({
    ...initialState(),
    swarms: 1,
    unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
    honey: D(1e12),
    zodiac: { Aries: 2, Leo: 1 },
    revealedDecans: ['Aries I', 'Aries II', 'Aries III', 'Leo I', 'Leo II', 'Leo III'] as Decan[],
  });

describe('signs on screen', () => {
  it('reach the Zodiac tab with U+FE0E after each', () => {
    const h = html(citrinitas(), null, 'zodiac');
    expect(h).toContain('data-sign="Aries"');
    expect(h).toContain('data-decan="Aries II"');
    expect(h).toContain('♈︎');
    expect(bare(h)).toEqual([]);
  });

  it('reach the Inspector with U+FE0E after each, for a sign, a decan and a zodiacal shell', () => {
    const s = citrinitas();
    for (const inspected of ['Aries', 'Leo', 'Pisces', 'Aries II'] as Inspected[]) expect(bare(html(s, inspected)), String(inspected)).toEqual([]);
    const shells = citrinitasState();
    const leo = hexOf(shells.hive.signShells.Leo!);
    const h = html(shells, leo);
    expect(h).toContain('averse of ♌︎');
    expect(bare(h)).toEqual([]);
  });

  it('reach every Grimoire entry with U+FE0E after each', () => {
    const s: GameState = { ...initialState(), grimoire: { appeared: [...CONCEPTS], seen: [] } };
    for (const concept of CONCEPTS) {
      const h = render(<Grimoire state={s} entry={signal<Concept | null>(concept)} dispatch={() => {}} now={() => 0} />);
      expect(bare(h), concept).toEqual([]);
    }
  });
});
