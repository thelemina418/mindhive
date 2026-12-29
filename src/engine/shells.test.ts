import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { depthOf, fullShellHold, groundOf, heartOf, initialState, layOut, SHELLS, shellAt, shellById, shellOf } from './engine';
import { rectangle } from './formation';
import { RECTANGLES_BEFORE_304 } from './shells';

/** Lilith's layouts by seed, recorded from chunk 05's `layOut(seed)` before the shells came into one table: each cell's side, hold and yield. */
const before = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/lilith-layouts.json'), 'utf8')) as Record<string, Record<string, unknown>>;

/** Lilith as it stood before #304, on its rectangle of `RECTANGLES_BEFORE_304`'s columns by rows: an attempt saved on it plays on from it (`groundOf`). */
const LILITH_RECTANGLE = groundOf(shellById('lilith'), Object.fromEntries(rectangle(RECTANGLES_BEFORE_304.columns[0], RECTANGLES_BEFORE_304.rows[0]).cells.map((key) => [key, {}])));

/** A layout as the fixture records it: each cell's side, hold and yield by key, in the order laid out. */
const recorded = (seed: number, shell = LILITH_RECTANGLE) =>
  Object.fromEntries(Object.entries(layOut(seed, shell).cells).map(([k, c]) => [k, [c.side, c.hold.toNumber(), c.yield]]));

describe('the shells (spec 06, Shells)', () => {
  it('runs in ladder order from the threshold, then each named for an enemy of bees (#598)', () => {
    expect(SHELLS.map((s) => `${s.name} · ${s.creature}`)).toEqual([
      'The Gate · null',
      'Galleria · the wax moth',
      'Braula · the bee louse',
      'Acherontia · the death’s-head moth',
      "Merops · the bee-eater",
      'Aethina · the hive beetle',
      'Philanthus · the beewolf',
      "Mellivora · the honey badger",
      "Nosema · the spore",
      'Varroa · the mite',
      'Ursus · the bear',
      'Vespa · the hornet',
    ]);
  });

  it('finds each named shell by its place on the ladder, Propylaia at −1, Lilith at 0, numbered shells past Thaumiel, and none below Propylaia', () => {
    const places = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(places.map((p) => shellAt(p).name)).toEqual(['The Gate', 'Galleria', 'Braula', 'Acherontia', "Merops", 'Aethina', 'Philanthus', "Mellivora", 'Nosema', 'Varroa', 'Ursus', 'Vespa']);
    expect(places.map((p) => shellAt(p).place)).toEqual(places);
    expect(shellAt(11).name).toBe('Hollow 11');
    expect(() => shellAt(-2)).toThrow();
    expect(() => shellAt(1.5)).toThrow();
  });

  it('lays Lilith’s rectangle out from a seed exactly as before the ladder, cell for cell, so an attempt saved on it plays on', () => {
    expect(LILITH_RECTANGLE).not.toBe(shellById('lilith'));
    // The fixture's holds are chunk 05's, 4000 × 1.25^depth (×6 at the shell's heart); #308 re-tuned the holds,
    // so each of the shell's cells now holds its full hold, its side and deposit as recorded.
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
    expect(shellOf(initialState(3)).name).toBe('The Gate');
    expect(initialState(3).map).toEqual(layOut(3, shellById('propylaia')));
  });

  it('never reads Propylaia on a rectangle: no attempt was laid out on one of its own', () => {
    const propylaia = shellById('propylaia');
    expect(groundOf(propylaia, LILITH_RECTANGLE.formation.cells.reduce((o, k) => ({ ...o, [k]: {} }), {}))).toBe(propylaia);
  });

  it('plays a hive on, on the ground Thagirion and Golachab had before #489, to the shell’s heart it had', () => {
    const before = [
      ['thagirion', 84, '8,0'],
      ['golachab', 120, '16,0'],
    ] as const;
    for (const [id, size, heart] of before) {
      const shell = shellById(id);
      // Any ground of that many cells round that heart: the map itself says which cells they were.
      const own = Array.from({ length: size - 1 }, (_, i) => `${i % 16 === 0 && i > 0 ? 17 : i % 16},${Math.floor(i / 16)}`).filter((k) => k !== heart);
      const keys = [...new Set([...own, heart])];
      while (keys.length < size) keys.push(`-1,${keys.length}`);
      const cells = Object.fromEntries(keys.map((k) => [k, {}]));
      const old = groundOf(shell, cells);
      expect(old.formation.shellHeart).toBe(heart);
      expect([...old.formation.cells].sort()).toEqual([...keys].sort());
      expect([old.holds, old.surges]).toEqual([shell.holds, shell.surges]);
      expect(groundOf(shell, Object.fromEntries(shell.formation.cells.map((k) => [k, {}])))).toBe(shell);
    }
  });

  it('lays a fixed deposit in place of its roll, and rolls every other cell as the seed always did', () => {
    // Gamaliel's ground (it rolls the shell's) with Propylaia's way of fixing a deposit: one cell ×8 on every seed, the rest unchanged.
    const gamaliel = shellById('gamaliel');
    const at = gamaliel.formation.cells.find((k) => depthOf(gamaliel, k) === 3)!;
    const fixed = { ...gamaliel, formation: { ...gamaliel.formation, deposits: { [at]: 8 as const } } };
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const [cells, rolled] = [layOut(seed, fixed).cells, layOut(seed, gamaliel).cells];
      expect(cells[at]!.yield).toBe(8);
      for (const key of Object.keys(cells)) if (key !== at) expect(cells[key]!.yield, key).toBe(rolled[key]!.yield);
    }
  });

  it('lays each out on the shell’s formation, its heart no shallower than the one before’s to Gha’agsheblah but on the two open shells (#489), Choronzon’s deepest of all', () => {
    const sizes = SHELLS.map((s) => Object.keys(layOut(1, s).cells).length);
    expect(sizes).toEqual(SHELLS.map((s) => s.formation.cells.length));
    expect(sizes.slice(0, 2)).toEqual([27, 58]);
    // A shell grows harder by formation, not area (spec 02, Formations): its heart lies deeper along the ground.
    const depths = SHELLS.map((s) => depthOf(s, heartOf(s)));
    expect(depths).toEqual([7, 17, 19, 20, 20, 18, 21, 29, 54, 38, 48, 53]);
    // Thagirion's and Golachab's open ground is wide, not deep.
    for (const i of [1, 2, 3, 4, 7]) expect(depths[i]).toBeGreaterThanOrEqual(depths[i - 1]!);
    // The supernal shells lie shallower past the Abyss, each deeper than the one before.
    for (let i = 10; i < 12; i++) expect(depths[i]).toBeGreaterThan(depths[i - 1]!);
    expect(Math.max(...depths)).toBe(depths[8]);
  });

  it('makes Gamaliel hold harder than Lilith at every depth of Lilith’s, and at its heart (#483)', () => {
    const [lilith, gamaliel] = [shellById('lilith'), shellById('gamaliel')];
    const full = (s: typeof lilith, d: number): number => s.holds.base * s.holds.growth ** d;
    for (let d = 1; d <= depthOf(lilith, heartOf(lilith)); d++) expect(full(gamaliel, d), `depth ${d}`).toBeGreaterThan(full(lilith, d));
    expect(fullShellHold(gamaliel, heartOf(gamaliel)).toNumber()).toBeGreaterThan(fullShellHold(lilith, heartOf(lilith)).toNumber());
  });

  it.todo('makes each shell past Gamaliel hold harder than it at the same depth (their own numbers, from #487 on)');

  it('makes each later shell hold harder at the same depth', () => {
    // Beside the Heart: depth 1 on every formation.
    const at = '1,0';
    for (const s of SHELLS) expect(depthOf(s, at), s.id).toBe(1);
    const holds = SHELLS.map((s) => fullShellHold(s, at).toNumber());
    // Those past Samael stand in until they are derived again (#490).
    for (let i = 1; i < holds.length; i++) expect(holds[i], SHELLS[i]!.id).toBeGreaterThan(holds[i - 1]!);
  });

  it('puts the Heart at the origin and the shell’s heart on its ground, deep along it', () => {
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
});
