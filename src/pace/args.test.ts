import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, parseHours } from './args';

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
