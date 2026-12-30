import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { advanceTo, bees, cellWork, posts, shellOf, type GameState } from '../engine/engine';
import { decode } from './codec';
import { withPlanets } from './planet-migration';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 37 save written by the game before #476, seven minutes into a
 * session on A'arab Zaraq: 1 275 bees, 25 cells held, 13 of them at level 3
 * and the rest on the way there, a comb raised, a number of nurses wanted, a
 * training queue, two walls kept, and the Warmth and Comb entries read.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v37-mid-session.save.json'), 'utf8');

/** The fixture's state as version 37 held it, its numbers decoded. */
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

describe('version 38 of the save: cells without end, and the builders’ priority (spec 09, Cells; #476)', () => {
  it('is a real version 37 save, its cells partly built', () => {
    expect(JSON.parse(TEXT).version).toBe(37);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(38);
    expect(before.grimoire.seen).toContain('Warmth');
    expect(before.orders.priority).toBeUndefined();
    const levels = Object.values(before.levels) as { level: number; work: number }[];
    expect(levels.filter((l) => l.level === 3).length).toBeGreaterThan(5);
    expect(levels.filter((l) => l.level < 3 && l.work > 0).length).toBeGreaterThan(3);
  });

  it('keeps every cell’s level, and the share of the next that was built', () => {
    const { levels } = load()!;
    const old = [150, 600, 2400];
    expect(Object.keys(levels).sort()).toEqual(Object.keys(before.levels).sort());
    for (const [key, was] of Object.entries(before.levels as Record<string, { level: number; work: number }>)) {
      expect(levels[key]!.level, key).toBe(was.level);
      expect(levels[key]!.work / cellWork(was.level), key).toBeCloseTo(was.level < 3 ? was.work / old[was.level]! : 0, 9);
    }
  });

  it('sets the priority to the deposits, and opens with the entry on warmth read', () => {
    const loaded = load()!;
    // The queue is emptied at version 44. The walls to keep go at version 39, with the chandlers wanted that lay them (`wax-save.test.ts`).
    const { keep: _, ...orders } = before.orders;
    expect(loaded.orders).toEqual({ ...orders, limit: null, priority: 'deposits', queue: [], wants: { ...orders.wants, chandlers: 'all', melissae: 'all', scouts: 'all' } });
    // Version 65 forgets the entries read, and every flag but these two.
    expect(loaded.grimoire).toEqual({ seen: [], flagged: ['Deposit', 'Beeline'] });
  });

  it('keeps all the rest: the ground, the bees, the buildings, the combs and the session, but for the wax, her husks and their counts, which version 39 makes anew', () => {
    const loaded = load() as unknown as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['queen', 'jelly', 'scout', 'levels', 'orders', 'grimoire', 'walls', 'husks', 'buildings', 'hive', 'session'].includes(field)) expect(loaded[field], field).toEqual(kept[field]);
    for (const [kind, { level }] of Object.entries(before.buildings as GameState['buildings'])) expect(loaded.buildings[kind], kind).toEqual({ level });
    const { from, ...session } = kept.session;
    expect(loaded.session).toMatchObject(session);
    expect(loaded.session.from).toMatchObject({ honey: from.honey, bees: from.bees, played: from.played, ground: from.ground });
    for (const field of ['brood', 'carry', 'played', 'cellsTaken', 'cellsLost', 'changes', 'fellAt']) expect(loaded.hive[field], field).toEqual(before.hive[field]);
    expect(loaded.hive.trained).toMatchObject(before.hive.trained);
  });

  it('plays on where it stood, every bee at a post', () => {
    const s = load()!;
    // Ten seconds: no warmth holds its soldiers back now, and her heart falls within minutes.
    const on = advanceTo(s, s.clock! + 10_000);
    expect(shellOf(on).id).toBe(shellOf(s).id);
    expect(on.hive.played).toBe(s.hive.played + 10);
    expect(Object.values(posts(on)).reduce((n, p) => n + p.workers + p.chandlers + p.builders + p.soldiers + p.nurses, 0)).toBe(bees(on).total);
  });

  it('is refused with levels or a priority that make no sense', () => {
    expect(load(changed((s) => (s.levels['1,0'].level = -1)))).toBeNull();
    expect(load(changed((s) => (s.levels['1,0'].work = 'much')))).toBeNull();
    expect(load(changed((s) => (s.orders.priority = 'nearest')))).toBeNull();
    // A level past the old top is only a level now.
    expect(load(changed((s) => (s.levels['1,0'] = { level: 40, work: 0 })))!.levels['1,0']).toEqual({ level: 40, work: 0 });
  });
});
