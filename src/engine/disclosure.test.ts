import { describe, expect, it } from 'vitest';
import { advance, apply, disclosure, grimoireEntries, initialState, reveal, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';

const SEVEN = ['hive', 'Sol', 'Luna', 'qliphah', 'honey', 'goal', 'beginFocus'];

describe('disclosure', () => {
  it('reports exactly the seven first-screen elements for a fresh game', () => {
    expect(disclosure(initialState())).toEqual(SEVEN);
  });

  it('keeps the seven while the first session runs', () => {
    const focusing = advance(startFocus(initialState(), 0), 60, 'focus');
    expect(disclosure(focusing)).toEqual(SEVEN);
  });

  it('adds the Almanac and Grimoire once the first session has ended', () => {
    const focusing = advance(startFocus(initialState(), 0), 60, 'focus');
    const ended = apply(focusing, { type: 'endFocus', at: 60_000 });
    expect(disclosure(ended)).toEqual([...SEVEN, 'almanac', 'grimoire']);
  });

  it('adds the target while a target is set, and drops it once cleared', () => {
    const targeted = apply(initialState(), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(disclosure(targeted)).toEqual([...SEVEN, 'target']);
    expect(disclosure(apply(targeted, { type: 'clearTarget', at: 0 }))).toEqual(SEVEN);
  });

  describe('the zodiac row', () => {
    const withHoney = (n: number): GameState => reveal({ ...initialState(), honey: D(n) });
    const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

    it('is absent while no open sign is affordable', () => {
      expect(disclosure(withHoney(49))).toEqual(SEVEN);
      expect(appeared(withHoney(49))).not.toContain('Zodiac');
    });

    it('is disclosed, with the Zodiac concept, once honey reaches ♌ Leo’s 50', () => {
      expect(appeared(withHoney(50))).toContain('Zodiac');
      expect(disclosure(withHoney(50))).toEqual([...SEVEN, 'zodiac']);
    });

    it('is disclosed when real production first reaches 50 honey', () => {
      const sol = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
      const focused = advance(startFocus(sol, 0), 60, 'focus');
      expect(disclosure(focused)).toContain('zodiac');
    });

    it('stays disclosed after the honey is spent below every cost', () => {
      const spent = apply(withHoney(50), { type: 'buySign', sign: 'Leo', max: false, at: 0 });
      expect(spent.honey.toNumber()).toBe(0);
      expect(disclosure(spent)).toEqual([...SEVEN, 'zodiac']);
    });
  });

  describe('the auto-buy toggle', () => {
    const zodiacShown = (s: GameState): GameState => reveal({ ...s, honey: D(50) });

    it('follows the zodiac row from Citrinitas', () => {
      const shown = disclosure(zodiacShown({ ...initialState(), swarms: 1, unsealed: ['Saturn'] }));
      expect(shown.slice(shown.indexOf('zodiac'), shown.indexOf('zodiac') + 2)).toEqual(['zodiac', 'autoBuy']);
    });

    it('is absent before Citrinitas, the zodiac row shown or not', () => {
      expect(disclosure(zodiacShown({ ...initialState(), swarms: 1 }))).not.toContain('autoBuy');
      expect(disclosure({ ...initialState(), swarms: 1, unsealed: ['Saturn'] })).not.toContain('autoBuy');
    });
  });
});
