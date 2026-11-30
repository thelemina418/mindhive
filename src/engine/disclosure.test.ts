import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, grimoireEntries, initialState, reveal, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';

const EIGHT = ['hive', 'Sol', 'Luna', 'qliphah', 'honey', 'goal', 'beginFocus', 'zodiac'];

describe('disclosure', () => {
  it('reports exactly the eight first-screen elements for a fresh game', () => {
    expect(disclosure(initialState())).toEqual(EIGHT);
  });

  it('keeps the eight while the first session runs', () => {
    const focusing = advance(startFocus(initialState(), 0), 60, 'focus');
    expect(disclosure(focusing)).toEqual(EIGHT);
  });

  it('adds the Almanac and Grimoire once the first session has ended', () => {
    const focusing = advance(startFocus(initialState(), 0), 60, 'focus');
    const ended = apply(focusing, { type: 'endFocus', at: 60_000 });
    expect(disclosure(ended)).toEqual([...EIGHT, 'almanac', 'grimoire']);
  });

  it('adds the target while a target is set, and drops it once cleared', () => {
    const targeted = apply(initialState(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(disclosure(targeted)).toEqual([...EIGHT, 'target']);
    expect(disclosure(apply(targeted, { type: 'clearTarget', at: 0 }))).toEqual(EIGHT);
  });

  describe('the Zodiac', () => {
    const withHoney = (n: number): GameState => reveal({ ...initialState(), honey: D(n) });
    const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

    it('is disclosed from the first screen, before any sign is affordable', () => {
      expect(disclosure(withHoney(0))).toContain('zodiac');
      expect(appeared(withHoney(49))).not.toContain('Zodiac');
    });

    it('brings the Zodiac concept once honey reaches ♌ Leo’s 50, and nothing more to the screen', () => {
      expect(appeared(withHoney(50))).toContain('Zodiac');
      expect(disclosure(withHoney(50))).toEqual(EIGHT);
    });
  });

  describe('the auto-buy toggle', () => {
    const zodiacShown = (s: GameState): GameState => reveal({ ...s, honey: D(50) });

    it('follows the Zodiac from Citrinitas', () => {
      const shown = disclosure(zodiacShown({ ...initialState(), swarms: 1, unsealed: ['Saturn'] }));
      expect(shown.slice(shown.indexOf('zodiac'), shown.indexOf('zodiac') + 2)).toEqual(['zodiac', 'autoBuy']);
    });

    it('is absent before Citrinitas', () => {
      expect(disclosure(zodiacShown({ ...initialState(), swarms: 1 }))).not.toContain('autoBuy');
    });
  });
});
