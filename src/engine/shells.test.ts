import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { depthOf, fullShellHold, groundOf, heartOf, initialState, layOut, levelPrice, NO_STRENGTH, buildingsReadout, price, SHELLS, shellAt, shellById, shellOf, TUNING } from './engine';
import { rectangle } from './formation';
import { RECTANGLES_BEFORE_304 } from './shells';

/** Lilith's layouts by seed, recorded from chunk 05's `layOut(seed)` before the shells came into one table: each cell's side, hold and yield. */
const before = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/lilith-layouts.json'), 'utf8')) as Record<string, Record<string, unknown>>;

/** Lilith as she stood before #304, on her rectangle of `RECTANGLES_BEFORE_304`'s columns by rows: an attempt saved on it plays on from it (`groundOf`). */
const LILITH_RECTANGLE = groundOf(shellById('lilith'), Object.fromEntries(rectangle(RECTANGLES_BEFORE_304.columns[0], RECTANGLES_BEFORE_304.rows[0]).cells.map((key) => [key, {}])));

/** A layout as the fixture records it: each cell's side, hold and yield by key, in the order laid out. */
const recorded = (seed: number, shell = LILITH_RECTANGLE) =>
  Object.fromEntries(Object.entries(layOut(seed, shell).cells).map(([k, c]) => [k, [c.side, c.hold.toNumber(), c.yield]]));

describe('the shells (spec 06, Shells)', () => {
  it('runs in ladder order from Propylaia, averse to none, then Lilith to Thaumiel, each with the sphere it is averse to', () => {
    expect(SHELLS.map((s) => `${s.name} · ${s.averse}`)).toEqual([
      'Propylaia · null',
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

  it('finds each named shell by its place on the ladder, Propylaia at −1, Lilith at 0, numbered shells past Thaumiel, and none below Propylaia', () => {
    const places = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(places.map((p) => shellAt(p).name)).toEqual(['Propylaia', 'Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel']);
    expect(places.map((p) => shellAt(p).place)).toEqual(places);
    expect(shellAt(11).name).toBe('Shell 11');
    expect(() => shellAt(-2)).toThrow();
    expect(() => shellAt(1.5)).toThrow();
  });

  it('lays Lilith’s rectangle out from a seed exactly as before the ladder, cell for cell, so an attempt saved on it plays on', () => {
    expect(LILITH_RECTANGLE).not.toBe(shellById('lilith'));
    // The fixture's holds are chunk 05's, 4000 × 1.25^depth (×6 at her heart); #308 re-tuned the holds,
    // so each of her cells now holds her full hold, its side and deposit as recorded.
    const heart = heartOf(LILITH_RECTANGLE);
    for (const [seed, cells] of Object.entries(before)) {
      expect(Object.keys(recorded(Number(seed)))).toEqual(Object.keys(cells));
      const retuned: Record<string, unknown> = {};
      for (const [key, cell] of Object.entries(cells)) {
        const [side, hold, deposit] = cell as [string, number, number];
        if (side === 'shell') expect(hold / (4000 * 1.25 ** depthOf(LILITH_RECTANGLE, key) * (key === heart ? 6 : 1)), key).toBeCloseTo(1, 12);
        retuned[key] = [side, side === 'shell' ? fullShellHold(LILITH_RECTANGLE, key).toNumber() : hold, deposit];
      }
      expect(recorded(Number(seed))).toEqual(retuned);
    }
  });

  it('starts a new game, and a game with no shell named, on Propylaia (#305)', () => {
    expect(shellOf(initialState(3)).name).toBe('Propylaia');
    expect(initialState(3).map).toEqual(layOut(3, shellById('propylaia')));
  });

  it('never reads Propylaia on a rectangle: no attempt was laid out on one of hers', () => {
    const propylaia = shellById('propylaia');
    expect(groundOf(propylaia, LILITH_RECTANGLE.formation.cells.reduce((o, k) => ({ ...o, [k]: {} }), {}))).toBe(propylaia);
  });

  it('lays a fixed deposit in place of its roll, and rolls every other cell as the seed always did', () => {
    // Lilith's ground with Propylaia's way of fixing a deposit: 3,-2 ×8 on every seed, the rest unchanged.
    const lilith = shellById('lilith');
    const fixed = { ...lilith, formation: { ...lilith.formation, deposits: { '3,-2': 8 as const } } };
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const [cells, rolled] = [layOut(seed, fixed).cells, layOut(seed, lilith).cells];
      expect(cells['3,-2']!.yield).toBe(8);
      for (const key of Object.keys(cells)) if (key !== '3,-2') expect(cells[key]!.yield, key).toBe(rolled[key]!.yield);
    }
  });

  it('lays each out on her formation, her heart no shallower than the one before’s to Gha’agsheblah, Choronzon’s deepest of all', () => {
    const sizes = SHELLS.map((s) => Object.keys(layOut(1, s).cells).length);
    expect(sizes).toEqual(SHELLS.map((s) => s.formation.cells.length));
    expect(sizes.slice(0, 2)).toEqual([27, 58]);
    // A shell grows harder by formation, not area (spec 02, Formations): her heart lies deeper along the ground.
    const depths = SHELLS.map((s) => depthOf(s, heartOf(s)));
    expect(depths).toEqual([7, 17, 19, 20, 20, 22, 24, 29, 54, 38, 48, 53]);
    for (let i = 1; i < 8; i++) expect(depths[i]).toBeGreaterThanOrEqual(depths[i - 1]!);
    // The supernal shells lie shallower past the Abyss, each deeper than the one before.
    for (let i = 10; i < 12; i++) expect(depths[i]).toBeGreaterThan(depths[i - 1]!);
    expect(Math.max(...depths)).toBe(depths[8]);
  });

  it('makes each later shell hold harder at the same depth, and Choronzon hardest of all', () => {
    // Beside the Heart: depth 1 on every formation.
    const at = '1,0';
    for (const s of SHELLS) expect(depthOf(s, at), s.id).toBe(1);
    const holds = SHELLS.map((s) => fullShellHold(s, at).toNumber());
    // Propylaia (place −1) holds softest. Choronzon (place 7) holds × abyss.holds over her place, more than the supernal shells past her; each of them holds harder than the one before her.
    const climb = [...holds.slice(0, 8), ...holds.slice(9)];
    for (let i = 1; i < climb.length; i++) expect(climb[i]).toBeGreaterThan(climb[i - 1]!);
    expect(Math.max(...holds)).toBe(holds[8]);
  });

  it('puts the Heart at the origin and the shell’s heart on her ground, deep along it', () => {
    for (const s of SHELLS) {
      const { cells } = layOut(9, s);
      expect(heartOf(s)).toBe(s.formation.shellHeart);
      // Propylaia's heart lies shallow, 7 deep: the threshold falls within a session or two.
      expect(depthOf(s, heartOf(s)), s.id).toBeGreaterThanOrEqual(s.id === 'propylaia' ? 7 : 17);
      expect(cells[heartOf(s)]!.side).toBe('shell');
      expect(cells[heartOf(s)]!.yield).toBe(1);
      expect(cells['0,0']!.side).toBe('hive');
    }
    expect(heartOf(SHELLS.at(-1)!)).toBe('-12,11');
  });

  it('prices strength and buildings at Lilith’s × `ladder.prices` a place, rounded to whole honey', () => {
    // Lilith keeps spec 05's prices: a comb 150 honey, a fort 400, the first level of brood 15 000. The first stingers level is 1 500 on every shell (#321), its next 50 000 × the shell's prices.
    expect(buildingsReadout(initialState(5, 'lilith')).kinds.map((k) => k.price)).toEqual(['150 honey', '400 honey']);
    // Propylaia, one rung below Lilith: a comb 86 honey, a fort 229 (#305; provisional, #308 re-derives).
    expect(buildingsReadout(initialState(5)).kinds.map((k) => k.price)).toEqual(['86 honey', '229 honey']);
    for (const s of SHELLS) {
      const factor = TUNING.ladder.prices ** s.place;
      expect([price(s, 'comb'), price(s, 'fort')]).toEqual([Math.round(150 * factor), Math.round(400 * factor)]);
      expect(levelPrice(s, NO_STRENGTH, 'brood')).toBe(Math.round(15_000 * factor));
      expect(levelPrice(s, NO_STRENGTH, 'stingers')).toBe(1500);
      expect(levelPrice(s, { ...NO_STRENGTH, levels: { ...NO_STRENGTH.levels, stingers: 1 } }, 'stingers')).toBe(Math.round(50_000 * factor));
    }
    // #269's tables: ×1.75 a place, so Gha'agsheblah's first brood level costs 15 000 × 1.75^6.
    expect(levelPrice(shellById('ghagsheblah'), NO_STRENGTH, 'brood')).toBe(430_844);
  });
});
