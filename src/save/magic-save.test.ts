import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { advanceTo, unrestReadout, bees, depthOf, fullShellHold, HEART, heartOf, initialState, leverReadout, posts, returnReport, shellById, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { decode, encode } from './codec';
import { withPlanets } from './planet-migration';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 39 save written by the game before #482, of invented data, in
 * the middle of a session on Gamaliel: 49 cells and 108 bees, five husks on
 * their way, wax on every wall of the front, and cells of hers part worn.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v39-mid-session.save.json'), 'utf8');
const GAMALIEL = shellById('gamaliel');

/** The fixture's state as version 39 held it, its numbers decoded. */
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const planeted = withPlanets(before) as Record<string, any>;
const kept = withOneVow({ ...planeted, ladder: everyHero(planeted.ladder) }) as Record<string, any>;
const load = (text: string = TEXT): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** The fixture with its state changed by `change`. */
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

/** The most any cell of hers held in the fixture for its depth: what version 39 had for a full hold, but on a Malphas. */
const wasFull = (depth: number): number => 17000 * 0.05572 * 1.125 ** depth;

describe('version 40 of the save: magic, and Gamaliel’s own numbers (spec 09, The two arms; #482)', () => {
  it('is a real version 39 save of an attempt on Gamaliel', () => {
    expect(JSON.parse(TEXT).version).toBe(39);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(40);
    expect(before.ladder.shell).toBe('gamaliel');
    expect('shrine' in before.buildings).toBe(false);
    expect(before.husks.flying).toHaveLength(5);
  });

  it('has no Shrine yet, all the melissae it has work for wanted, and may raise one', () => {
    const s = load()!;
    for (const [kind, { level }] of Object.entries({ ...(before.buildings as GameState['buildings']), shrine: { level: 0 } })) expect(s.buildings[kind as 'shrine'], kind).toEqual({ level });
    expect(s.orders).toEqual({ ...before.orders, limit: null, queue: [], wants: { ...before.orders.wants, melissae: 'all', scouts: 'all' } });
    expect(bees(s)).toMatchObject({ melissae: 0, total: 108 });
    expect(leverReadout(s).map((r) => r.kind)).toContain('shrine');
  });

  it('keeps the share of its hold each cell of hers had, on what she holds now', () => {
    const s = load()!;
    let worn = 0;
    for (const [key, cell] of Object.entries(s.map.cells)) {
      const was = before.map.cells[key];
      expect({ side: cell.side, yield: cell.yield }, key).toEqual({ side: was.side, yield: was.yield });
      if (cell.side === 'hive') continue;
      const full = fullShellHold(GAMALIEL, key).toNumber();
      const share = cell.hold.toNumber() / full;
      expect(share, key).toBeGreaterThan(0);
      expect(share, key).toBeLessThanOrEqual(1);
      if (share < 1 - 1e-9) worn++;
    }
    // The heart was full, and is full at half as much again as the cells of its depth.
    const heart = heartOf(GAMALIEL);
    expect(before.map.cells[heart].hold.toNumber()).toBeCloseTo(wasFull(19), 6);
    expect(s.map.cells[heart]!.hold.toNumber()).toBeCloseTo(fullShellHold(GAMALIEL, heart).toNumber(), 6);
    expect(worn).toBeGreaterThan(0);
  });

  it('leaves a cell half worn at half', () => {
    const at = '13,-1';
    const full = before.map.cells[at].hold.toNumber();
    expect(full).toBeCloseTo(wasFull(depthOf(GAMALIEL, at)), 6);
    const half = load(changed((s) => (s.map.cells[at].hold = encode(D(full / 2)))))!;
    expect(half.map.cells[at]!.hold.toNumber() / fullShellHold(GAMALIEL, at).toNumber()).toBeCloseTo(0.5, 9);
  });

  it('leaves a map already laid out on her holds now as it is', () => {
    const fresh = initialState(7, 'gamaliel');
    const store = createSaveStore(fakeStorage());
    const blob = JSON.parse(store.exportText(fresh));
    const old = JSON.stringify({ ...blob, version: 39 });
    expect(load(old)!.map).toEqual(fresh.map);
  });

  it('lets her husks on their way fly on, and her next surge comes no later than surges do', () => {
    const s = load()!;
    expect(s.husks.flying).toEqual(before.husks.flying);
    expect(s.husks.next).toBeLessThanOrEqual(unrestReadout(s)!.every);
    expect(load(changed((x) => (x.husks.next = 400)))!.husks.next).toBeCloseTo(unrestReadout(s)!.every, 9);
  });

  it('keeps all the rest exactly: the honey, the bees, the levels, the combs and all real time', () => {
    const s = load() as unknown as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['queen', 'jelly', 'scout', 'map', 'wax', 'husks', 'orders', 'buildings', 'hive', 'session', 'report', 'grimoire'].includes(field)) expect(s[field], field).toEqual(kept[field]);
    // Version 41 marks the shell version 39 scouted.
    expect(Object.keys(s).sort()).toEqual([...Object.keys(kept).filter((k) => k !== 'scout'), 'mark', 'keys', 'numbers', 'profile', 'pollen', 'abilities', 'research', 'groundworks', 'hero', 'heroes', 'second', 'told'].sort());
    for (const field of ['brood', 'carry', 'played', 'cellsTaken', 'cellsLost', 'changes', 'fellAt']) expect(s.hive[field], field).toEqual(before.hive[field]);
    expect({ ...s.session, from: null }).toEqual({ ...kept.session, from: null });
    expect(s.session.from.tally.trained).toEqual({ ...before.session.from.tally.trained, melissae: 0, scouts: 0 });
  });

  it('plays on where it stood, every bee at a post, and its report reads', () => {
    const s = load()!;
    const on = advanceTo(s, s.clock! + 10 * 60_000);
    expect(on.hive.played).toBe(s.hive.played + 600);
    expect(Object.values(posts(on)).reduce((n, p) => n + p.workers + p.chandlers + p.builders + p.soldiers + p.nurses + p.melissae, 0)).toBe(bees(on).total);
    const lines = returnReport(acted(on, { type: 'endFocus', at: on.clock! }));
    for (const l of lines) expect(`${l.value} ${l.detail}`, l.kind).not.toMatch(/NaN|undefined/);
  });

  it('round-trips once loaded, an open cell among hers, and refuses what makes no sense', () => {
    const store = createSaveStore(fakeStorage());
    const s = load()!;
    const at = '12,-1';
    const state = { ...s, map: { ...s.map, cells: { ...s.map.cells, [at]: { ...s.map.cells[at]!, hold: D(0) } } } };
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(load(changed((x) => (x.map.cells[at].hold = 'none')))).toBeNull();
    expect(load(changed((x) => delete x.map.cells[HEART]))).toBeNull();
    expect(load(changed((x) => delete x.orders))).toBeNull();
  });
});
