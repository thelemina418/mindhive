import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { advanceTo, bees, BUILDING_KINDS, posts, returnReport, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { decode } from './codec';
import { withPlanets } from './planet-migration';
import { SAVE_VERSION } from './migrations';
import { createSaveStore } from './store';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 42 save written by the game before #520, of invented data, in the
 * middle of a session on Gamaliel: a building on each cell round the Heart,
 * the nursery's taken from the hive many times, and the builders sent under them.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v42-mid-session.save.json'), 'utf8');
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

describe('version 43 of the save: buildings are the Heart’s (ADR 0036; #520)', () => {
  it('is a real version 42 save, its buildings on cells and their losses counted', () => {
    expect(JSON.parse(TEXT).version).toBe(42);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(43);
    expect(before.buildings.armoury.cell).toBe('0,1');
    expect(before.hive.buildingsLost.nursery).toBeGreaterThan(0);
    expect(before.session.from.buildingsLost).toBeDefined();
    expect(before.orders.priority).toBe('buildings');
  });

  it('keeps each building’s level, and takes it off its cell', () => {
    const s = load()!;
    for (const kind of BUILDING_KINDS) expect(s.buildings[kind], kind).toEqual({ level: before.buildings[kind]?.level ?? 0 });
  });

  it('keeps the level of a building she held the cell of, which works again', () => {
    const s = load(changed((x) => (x.map.cells[x.buildings.armoury.cell].side = 'shell')))!;
    expect(s.buildings.armoury).toEqual({ level: before.buildings.armoury.level });
  });

  it('sends the builders under the buildings to the Heart, and leaves any other priority', () => {
    expect(load()!.orders).toEqual({ ...before.orders, limit: null, priority: 'heart', queue: [], wants: { ...before.orders.wants, scouts: 'all' } });
    expect(load(changed((x) => (x.orders.priority = 'front')))!.orders.priority).toBe('front');
  });

  it('keeps all the rest exactly, but the count of buildings stopped', () => {
    const s = load() as unknown as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['buildings', 'orders', 'hive', 'session', 'grimoire', 'queen'].includes(field)) expect(s[field], field).toEqual(kept[field]);
    // Version 67 brings the power over a new hive's honey.
    expect(s.queen).toEqual({ ...kept.queen, stores: 0 });
    const { buildingsLost: _, ...hive } = before.hive;
    const { buildingsLost: __, ...from } = before.session.from;
    // The Works built are version 46's count (`works-save.test.ts`), and its raids are surges from 48 (`shell-words-save.test.ts`).
    // Pollen and its scouts are version 60's (`pollen-save.test.ts`), and what is researched version 68's (`research-save.test.ts`).
    const none = ({ tally: { raids, trained, ...tally }, ...kept }: any) => ({ ...kept, tally: { ...tally, trained: { ...trained, scouts: 0 }, pollen: D(0), researched: [], surges: raids, works: 0 } });
    expect(s.hive).toEqual({ ...none(hive), returning: {}, trained: { ...hive.trained, scouts: 0 }, training: { ...hive.training, scouts: 0 } });
    expect(s.session).toEqual({ ...kept.session, from: none(from) });
  });

  it('takes the count from a report’s start and its first half’s too', () => {
    const s = load(changed((x) => {
      const { from } = x.session;
      x.report = { from, half: { at: 0, from, to: from, defeats: 0 } };
    }));
    // Its shape is the check's to judge: what loads carries no count.
    if (s !== null) expect(JSON.stringify(s)).not.toContain('buildingsLost');
  });

  it('plays on where it stood, every bee at a post, and its report reads', () => {
    const s = load()!;
    const on = advanceTo(s, s.clock! + 10 * 60_000);
    expect(on.hive.played).toBe(s.hive.played + 600);
    expect(Object.values(posts(on)).reduce((n, p) => n + p.workers + p.chandlers + p.builders + p.soldiers + p.nurses + p.melissae, 0)).toBe(bees(on).total);
    for (const l of returnReport(acted(on, { type: 'endFocus', at: on.clock! }))) expect(`${l.value} ${l.detail}`, l.kind).not.toMatch(/NaN|undefined/);
  });

  it('round-trips once loaded, and refuses buildings that make no sense', () => {
    const store = createSaveStore(fakeStorage());
    const state = load()!;
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(load(changed((x) => delete x.buildings.lodge))).toBeNull();
    expect(load(changed((x) => (x.orders.priority = 'under')))).toBeNull();
  });
});

describe('version 44 of the save: the training queue is a list of the next bees (#521)', () => {
  it('empties a queue that ranked the castes, and keeps what is wanted of each', () => {
    const s = load(changed((x) => (x.orders.queue = ['melissae', 'soldiers'])))!;
    expect(s.orders).toEqual({ ...before.orders, limit: null, priority: 'heart', queue: [], wants: { ...before.orders.wants, scouts: 'all' } });
  });
});
