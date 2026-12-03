import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, DEFAULT_WORKERS, PACE_SEEDS, parseGrid, parseHours, parsePlayer, parseSeed } from './args';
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

describe('parseGrid (#144)', () => {
  it('is null for a single run: no --seeds and no --players', () => {
    expect(parseGrid(['--seed', '4', '--player', 'searching', '--hours', '15'])).toBeNull();
  });

  it('reads comma lists of seeds and players, and the worker count', () => {
    expect(parseGrid(['--seeds', '1,4,42', '--players=plain,searching', '--workers', '2'])).toEqual({
      seeds: [1, 4, 42],
      players: ['plain', 'searching'],
      tithe: 'Light',
      workers: 2,
    });
  });

  it('defaults the seeds to the pinned five, the players to plain and the workers to a few', () => {
    expect(parseGrid(['--players', 'searching'])).toEqual({ seeds: PACE_SEEDS, players: ['searching'], tithe: 'Light', workers: DEFAULT_WORKERS });
    expect(parseGrid(['--seeds', '7'])).toEqual({ seeds: [7], players: ['plain'], tithe: 'Light', workers: DEFAULT_WORKERS });
    expect(PACE_SEEDS).toEqual([1, 4, 5, 7, 42]);
    expect(DEFAULT_WORKERS).toBe(3);
  });

  it('rejects a seed, player or worker count it cannot read', () => {
    expect(() => parseGrid(['--seeds', '1,x'])).toThrow(/--seeds.*whole numbers/);
    expect(() => parseGrid(['--seeds', ''])).toThrow(/--seeds/);
    expect(() => parseGrid(['--players', 'plain,naive'])).toThrow(/--players.*plain or searching/);
    expect(() => parseGrid(['--seeds', '1', '--workers', '0'])).toThrow(/--workers.*positive whole number/);
  });

  it('holds the plain player to Light in a grid too', () => {
    expect(() => parseGrid(['--players', 'plain,searching', '--tithe', 'heavy'])).toThrow(/plain player tithes Light/);
    expect(parseGrid(['--players', 'searching', '--tithe', 'heavy'])?.tithe).toBe('Heavy');
  });
});
