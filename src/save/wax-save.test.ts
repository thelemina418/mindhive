import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { advanceTo, unrest, unrestReadout, bees, frontWalls, posts, returnReport, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { decode } from './codec';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { withOneVow } from './one-vow-migration';
import { withPlanets } from './planet-migration';

/**
 * A version 38 save written by the game before #479, in the middle of a
 * session on Lilith: 80 bees, her unrest at 10, two cells of the front with
 * wax on their scaffolds (`9,0` 167.5 and `9,-1` 200), two walls kept, a
 * husk on its way to `9,0`, and 57 husks counted.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v38-mid-session.save.json'), 'utf8');

/** The fixture's state as version 38 held it, its numbers decoded. */
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const kept = withOneVow(withPlanets(before)) as Record<string, any>;
const load = (text: string = TEXT): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** The fixture with its state changed by `change`. */
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

describe('version 39 of the save: her surges, and chandlers’ wax (spec 09, Push back; #479)', () => {
  it('is a real version 38 save, wax on its scaffolds and a husk on its way', () => {
    expect(JSON.parse(TEXT).version).toBe(38);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(39);
    expect(before.orders.keep).toBe(2);
    expect(before.walls['9,-1']).toEqual({ wax: 200, scaffolds: 2 });
    expect(before.husks.flying).toHaveLength(1);
    expect(before.hive.tally.scaffolds).toBeGreaterThan(0);
  });

  it('keeps each cell’s walls as walls: as many as it had, each now the wax one husk takes', () => {
    const s = load()!;
    const { takes } = unrestReadout(s)!;
    const walls = Object.fromEntries(frontWalls(s).map((w) => [w.key, w]));
    expect(walls['9,-1']).toMatchObject({ full: 2, part: null });
    expect(s.wax['9,-1']).toBeCloseTo(2 * takes, 9);
    expect(s.wax['9,0']! / takes).toBeCloseTo(before.walls['9,0'].wax / 100, 9);
    // Only the front has wax: none on the ground behind it, and none beside the Heart, which she never strikes.
    for (const key of Object.keys(s.wax)) expect(walls[key], key).toBeDefined();
  });

  it('lets her husks on their way fly on, and her next surge comes no later than surges do', () => {
    const s = load()!;
    expect(unrest(s)).toBe(10);
    expect(s.husks.flying).toEqual(before.husks.flying);
    expect(s.husks.next).toBeLessThanOrEqual(unrestReadout(s)!.every);
    expect(s.husks.next).toBeLessThanOrEqual(before.husks.next);
  });

  it('has no Chandlery yet, all the chandlers it has room for wanted, and no walls to keep', () => {
    const s = load()!;
    expect(s.buildings.chandlery).toEqual({ level: 0 });
    expect(bees(s).chandlers).toBe(0);
    const { keep: _, ...orders } = before.orders;
    expect(s.orders).toEqual({ ...orders, limit: null, queue: [], wants: { ...orders.wants, chandlers: 'all', melissae: 'all', scouts: 'all' } });
  });

  it('counts the honey its scaffolds took as honey that went to wax, in the hive and in the session’s start', () => {
    const s = load()!;
    expect(s.hive.tally.waxHoney).toEqual(D(before.hive.tally.scaffoldHoney));
    expect(s.session.from!.tally.waxHoney).toEqual(D(before.session.from.tally.scaffoldHoney));
    expect(s.hive.tally).toMatchObject({ surges: 0, waxLaid: before.hive.tally.waxLaid, husksCame: before.hive.tally.husksCame, husksDied: before.hive.tally.husksDied });
    const kept = s as unknown as Record<string, any>;
    for (const cut of ['scaffolds', 'scaffoldHoney', 'wallsEmptied']) expect(cut in kept.hive.tally || cut in kept.session.from.tally, cut).toBe(false);
    expect('walls' in kept).toBe(false);
  });

  it('keeps all the rest exactly: the ground, the honey, the bees, the levels, the combs and all real time', () => {
    const s = load() as unknown as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['queen', 'jelly', 'scout', 'map', 'walls', 'husks', 'orders', 'buildings', 'hive', 'session', 'report', 'grimoire'].includes(field)) expect(s[field], field).toEqual(kept[field]);
    expect(Object.keys(s).sort()).toEqual([...Object.keys(kept).filter((k) => k !== 'walls' && k !== 'scout'), 'wax', 'mark', 'keys', 'numbers', 'profile', 'pollen', 'abilities', 'research', 'groundworks', 'hero', 'heroes', 'second', 'told'].sort());
    for (const [kind, { level }] of Object.entries(before.buildings as GameState['buildings'])) expect(s.buildings[kind], kind).toEqual({ level });
    for (const [key, cell] of Object.entries(before.map.cells as GameState['map']['cells'])) expect(s.map.cells[key].side, key).toBe(cell.side);
    for (const field of ['brood', 'carry', 'played', 'cellsTaken', 'cellsLost', 'changes', 'fellAt']) expect(s.hive[field], field).toEqual(before.hive[field]);
    expect({ ...s.session, from: null }).toEqual({ ...kept.session, from: null });
  });

  it('plays on where it stood, every bee at a post, and its report reads', () => {
    const s = load()!;
    const on = advanceTo(s, s.clock! + 10 * 60_000);
    expect(on.hive.played).toBe(s.hive.played + 600);
    expect(Object.values(posts(on)).reduce((n, p) => n + p.workers + p.chandlers + p.builders + p.soldiers + p.nurses, 0)).toBe(bees(on).total);
    const lines = returnReport(acted(on, { type: 'endFocus', at: on.clock! }));
    expect(lines[0]!.kind).toBe('header');
    for (const l of lines) expect(`${l.value} ${l.detail}`, l.kind).not.toMatch(/NaN|undefined/);
  });

  it('round-trips once loaded, and refuses wax that makes no sense', () => {
    const store = createSaveStore(fakeStorage());
    const state = load()!;
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(load(changed((s) => (s.husks.next = 'soon')))).toBeNull();
    expect(load(changed((s) => delete s.orders))).toBeNull();
  });
});
