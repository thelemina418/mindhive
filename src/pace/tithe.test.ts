/** The pace runner at each tithe (spec 12, #99): plain keeps Light; searching may be run at any. */
import { describe, expect, it } from 'vitest';
import { parseRun, parseTithe } from './args';
import { PLAYERS } from './registry';
import { runPace } from './run';

describe('parseTithe', () => {
  it('defaults to Light, the plain player’s tithe', () => {
    expect(parseTithe([])).toBe('Light');
  });

  it('reads --tithe light|even|heavy and --tithe=…', () => {
    expect(parseTithe(['--tithe', 'even'])).toBe('Even');
    expect(parseTithe(['--tithe=heavy'])).toBe('Heavy');
    expect(parseTithe(['--tithe', 'Light'])).toBe('Light');
  });

  it('rejects any other tithe', () => {
    expect(() => parseTithe(['--tithe', 'medium'])).toThrow(/light, even or heavy/);
  });
});

describe('parseRun', () => {
  it('reads the player and the tithe together, searching at any tithe', () => {
    expect(parseRun([])).toEqual({ player: 'plain', tithe: 'Light' });
    expect(parseRun(['--player', 'searching', '--tithe', 'heavy'])).toEqual({ player: 'searching', tithe: 'Heavy' });
  });

  it('rejects the plain player at any tithe but Light, which the tables are derived at (ADR 0005)', () => {
    expect(() => parseRun(['--tithe', 'even'])).toThrow(/plain player tithes Light/);
    expect(() => parseRun(['--player', 'plain', '--tithe=heavy'])).toThrow(/plain player tithes Light/);
    expect(parseRun(['--player', 'plain', '--tithe', 'light'])).toEqual({ player: 'plain', tithe: 'Light' });
  });
});

describe('runPace', () => {
  it('plays at Light unless told otherwise, and at the tithe it is given', () => {
    expect(runPace({ hours: 1, milestones: [], player: PLAYERS.plain }).state.tithe).toBe('Light');
    expect(runPace({ hours: 1, milestones: [], player: PLAYERS.searching, tithe: 'Heavy' }).state.tithe).toBe('Heavy');
  });
});
