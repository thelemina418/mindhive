import { describe, expect, it } from 'vitest';
import { pathLine, pathOpen, pathReadout, PATHS, type GameState } from './engine';
import { habited } from './cadence.test-helper';
import { defeatsBelow } from './climb.test-helper';

/** `habited()` with every shell below `place` fallen once, spread by hand: climbs play reaches only over days. */
const climbed = (place: number): GameState => {
  const s = habited();
  return { ...s, ladder: { ...s.ladder, defeats: defeatsBelow(place) } };
};

describe('the paths\' virtues (spec 06, The paths\' virtues)', () => {
  it('are twenty-two, fourteen of them built', () => {
    expect(PATHS.length).toBe(22);
    expect(PATHS.filter((p) => p.built).map((p) => p.name)).toEqual(['Tav', 'Shin', 'Resh', 'Qoph', 'Tzaddi', 'Peh', 'Ayin', 'Samekh', 'Nun', 'Lamed', 'Mem', 'Teth', 'Yod', 'Kaph']);
  });

  it('open on both their shells\' first defeats, by the table', () => {
    const open = (place: number) => PATHS.filter((p) => pathOpen(climbed(place), p.id)).length;
    // Lilith, Gamaliel, … fallen: 0, 1, 3, 6, 9, 11, 14 paths, and no more past them until the rest are built.
    expect([1, 2, 3, 4, 5, 6, 7].map(open)).toEqual([0, 1, 3, 6, 9, 11, 14]);
    expect(open(12)).toBe(14);
  });

  it('read in full when open and name what opens them when not', () => {
    expect(pathLine(pathReadout(climbed(6), 'teth'))).toBe('Teth · Chesed to Geburah · opens when Gha\'agsheblah falls');
    expect(pathLine(pathReadout(climbed(7), 'teth'))).toBe('Teth · Chesed to Geburah · Largitas\'s bees are soldiers, and strike from the cell taken at once');
    expect(pathLine(pathReadout(climbed(1), 'tav'))).toBe('Tav · Yesod to Malkuth · opens when Gamaliel falls');
    expect(pathLine(pathReadout(climbed(0), 'tav'))).toBe('Tav · Yesod to Malkuth · opens when Lilith and Gamaliel fall');
    expect(pathReadout(climbed(12), 'cheth').open).toBe(false);
  });
});
