import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, parseHours, parseSeed } from './args';
import { FIRST_SEED } from '../engine/engine';

describe('parseHours', () => {
  it('defaults to the end of Nigredo when no span is given', () => {
    expect(parseHours([])).toBe(15);
    expect(DEFAULT_HOURS).toBe(15);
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
