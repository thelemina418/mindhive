import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, parseHours, parsePlayer, parseSeed } from './args';
import { FIRST_SEED } from '../engine/engine';

describe('parseHours', () => {
  it('defaults to 270h, past the Stone made at about 250h, when no span is given', () => {
    expect(parseHours([])).toBe(270);
    expect(DEFAULT_HOURS).toBe(270);
  });

  it('reads --hours N and --hours=N', () => {
    expect(parseHours(['--hours', '60'])).toBe(60);
    expect(parseHours(['--hours=7.5'])).toBe(7.5);
  });

  it('rejects a span that is not a positive number', () => {
    expect(() => parseHours(['--hours', 'lots'])).toThrow(/positive number/);
    expect(() => parseHours(['--hours', '0'])).toThrow(/positive number/);
  });
});

describe('parseSeed', () => {
  it('defaults to the first seed', () => {
    expect(parseSeed([])).toBe(FIRST_SEED);
  });

  it('reads --seed N and --seed=N', () => {
    expect(parseSeed(['--seed', '42'])).toBe(42);
    expect(parseSeed(['--hours', '3', '--seed=7'])).toBe(7);
  });

  it('rejects a seed that is not a whole number', () => {
    expect(() => parseSeed(['--seed', 'x'])).toThrow(/whole number/);
    expect(() => parseSeed(['--seed', '1.5'])).toThrow(/whole number/);
  });
});

describe('parsePlayer', () => {
  it('defaults to the plain player', () => {
    expect(parsePlayer([])).toBe('plain');
  });

  it('reads --player plain|searching and --player=…', () => {
    expect(parsePlayer(['--player', 'searching'])).toBe('searching');
    expect(parsePlayer(['--seed', '4', '--player=plain'])).toBe('plain');
  });

  it('rejects any other player', () => {
    expect(() => parsePlayer(['--player', 'naive'])).toThrow(/plain or searching/);
  });
});
