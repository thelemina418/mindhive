import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { depthOf, fullShellHold, groundOf, heartOf, initialState, layOut, levelPrice, NO_STRENGTH, buildingsReadout, price, SHELLS, shellAt, shellById, shellOf, TUNING } from './engine';
import { rectangle } from './formation';

/** Lilith's layouts by seed, recorded from chunk 05's `layOut(seed)` before the shells came into one table: each cell's side, hold and yield. */
const before = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/lilith-layouts.json'), 'utf8')) as Record<string, Record<string, unknown>>;

/** Lilith as she stood before #304, on her rectangle of `ladder.columns` by `.rows`: an attempt saved on it plays on from it (`groundOf`). */
const LILITH_RECTANGLE = groundOf(SHELLS[0]!, Object.fromEntries(rectangle(TUNING.ladder.columns[0]!, TUNING.ladder.rows[0]!).cells.map((key) => [key, {}])));

/** A layout as the fixture records it: each cell's side, hold and yield by key, in the order laid out. */
const recorded = (seed: number, shell = LILITH_RECTANGLE) =>
  Object.fromEntries(Object.entries(layOut(seed, shell).cells).map(([k, c]) => [k, [c.side, c.hold.toNumber(), c.yield]]));

describe('the shells (spec 06, Shells)', () => {
  it('runs in ladder order from Lilith to Thaumiel, each with the sphere it is averse to', () => {
    expect(SHELLS.map((s) => `${s.name} · ${s.averse}`)).toEqual([
      'Lilith · Malkuth',
      'Gamaliel · Yesod',
      'Samael · Hod',
      "A'arab Zaraq · Netzach",
      'Thagirion · Tiphareth',
      'Golachab · Geburah',
      "Gha'agsheblah · Chesed",
      "Choronzon · Da'ath",
      'Satariel · Binah',
      'Ghagiel · Chokmah',
      'Thaumiel · Kether',
    ]);
  });

  it('finds each named shell by its place on the ladder, Lilith at 0, numbered shells past Thaumiel, and none below Lilith', () => {
    const places = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(places.map((p) => shellAt(p).name)).toEqual(['Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel']);
    expect(places.map((p) => shellAt(p).place)).toEqual(places);
    expect(shellAt(11).name).toBe('Shell 11');
    expect(() => shellAt(-1)).toThrow();
    expect(() => shellAt(1.5)).toThrow();
  });

  it('lays Lilith’s rectangle out from a seed exactly as before the ladder, cell for cell, so an attempt saved on it plays on', () => {
    expect(LILITH_RECTANGLE).not.toBe(SHELLS[0]);
    for (const [seed, cells] of Object.entries(before)) {
      expect(Object.keys(recorded(Number(seed)))).toEqual(Object.keys(cells));
      expect(recorded(Number(seed))).toEqual(cells);
    }
  });

  it('starts a new game, and a game with no shell named, on Lilith', () => {
    expect(shellOf(initialState(3)).name).toBe('Lilith');
    expect(initialState(3).map).toEqual(layOut(3, shellById('lilith')));
  });

  it('lays each out on her formation, her heart no shallower than the one before’s to Gha’agsheblah, Choronzon’s deepest of all', () => {
    const sizes = SHELLS.map((s) => Object.keys(layOut(1, s).cells).length);
    expect(sizes).toEqual(SHELLS.map((s) => s.formation.cells.length));
    expect(sizes[0]).toBe(58);
    // A shell grows harder by formation, not area (spec 02, Formations): her heart lies deeper along the ground.
    const depths = SHELLS.map((s) => depthOf(s, heartOf(s)));
    expect(depths).toEqual([17, 19, 20, 20, 22, 24, 29, 37, 19, 23, 28]);
    for (let i = 1; i < 7; i++) expect(depths[i]).toBeGreaterThanOrEqual(depths[i - 1]!);
    // The supernal shells lie shallower past the Abyss, each deeper than the one before.
    for (let i = 9; i < 11; i++) expect(depths[i]).toBeGreaterThan(depths[i - 1]!);
    expect(Math.max(...depths)).toBe(depths[7]);
  });

  it('makes each later shell hold harder at the same depth, and Choronzon hardest of all', () => {
    // Beside the Heart: depth 1 on every formation.
    const at = '1,0';
    for (const s of SHELLS) expect(depthOf(s, at), s.id).toBe(1);
    const holds = SHELLS.map((s) => fullShellHold(s, at).toNumber());
    // Choronzon (place 7) holds × abyss.holds over her place, more than the supernal shells past her; each of them holds harder than the one before her.
    const climb = [...holds.slice(0, 7), ...holds.slice(8)];
    for (let i = 1; i < climb.length; i++) expect(climb[i]).toBeGreaterThan(climb[i - 1]!);
    expect(Math.max(...holds)).toBe(holds[7]);
  });

  it('puts the Heart at the origin and the shell’s heart on her ground, deep along it', () => {
    for (const s of SHELLS) {
      const { cells } = layOut(9, s);
      expect(heartOf(s)).toBe(s.formation.shellHeart);
      expect(depthOf(s, heartOf(s)), s.id).toBeGreaterThanOrEqual(17);
      expect(cells[heartOf(s)]!.side).toBe('shell');
      expect(cells[heartOf(s)]!.yield).toBe(1);
      expect(cells['0,0']!.side).toBe('hive');
    }
    expect(heartOf(SHELLS.at(-1)!)).toBe('14,4');
  });

  it('prices strength and buildings at Lilith’s × `ladder.prices` a place, rounded to whole honey', () => {
    // Lilith keeps spec 05's prices: a comb 150 honey, a fort 400, the first level of stingers 10 000.
    expect(buildingsReadout(initialState(5)).kinds.map((k) => k.price)).toEqual(['150 honey', '400 honey']);
    for (const s of SHELLS) {
      const factor = TUNING.ladder.prices ** s.place;
      expect([price(s, 'comb'), price(s, 'fort')]).toEqual([Math.round(150 * factor), Math.round(400 * factor)]);
      expect(levelPrice(s, NO_STRENGTH, 'stingers')).toBe(Math.round(10_000 * factor));
    }
    // #269's tables: ×1.75 a place, so Gha'agsheblah's first stingers level costs 10 000 × 1.75^6.
    expect(levelPrice(shellById('ghagsheblah'), NO_STRENGTH, 'stingers')).toBe(287_229);
  });
});
