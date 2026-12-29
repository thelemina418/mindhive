import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { decode } from './codec';
import { withPlanets } from './planet-migration';
import { advanceTo, beganAgainLines, bees, initialState, layOut, planetLevel, PLANETS, returnReport, shellOf, showsBeganAgain, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 36 save written by the game before #475, mid-session on A'arab
 * Zaraq: four kinds of building standing, one at level 3, four measures of
 * propolis, strength in two kinds, 5 061 387 honey, 199 bees, a comb raised,
 * a soldiers' share of 30%, two walls kept, a beeline drawn to her heart
 * over the aim `heart`, Regnum's six cells, Adamant bound and Vigil taken
 * for the next attempt, four shells fallen and the Propolis entry read.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v36-mid-session.save.json'), 'utf8');

/** The fixture's state as version 36 held it, its numbers decoded. */
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const planeted = withPlanets(before) as Record<string, any>;
const kept = withOneVow({ ...planeted, ladder: everyHero(planeted.ladder) }) as Record<string, any>;
const load = (text: string = TEXT): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

/** The fixture with its state changed by `change`. */
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

describe('version 37 of the save: the hive started afresh on the seven levers (spec 09, Saves; #475)', () => {
  it('is a real version 36 save holding what the levers replace', () => {
    expect(JSON.parse(TEXT).version).toBe(36);
    expect(Object.values(before.buildings)).toEqual(['nursery', 'armoury', 'lodge', 'chandlery']);
    expect(before.strength.propolis).toBe(3);
    expect(before.vows).toEqual({ adamant: 1 });
  });

  it('keeps planet time, habits, intentions, history, settings, and the ladder with what each shell fell under', () => {
    const loaded = load() as unknown as Record<string, unknown>;
    for (const field of ['credited', 'planetTime', 'habits', 'habitCount', 'history', 'intentions', 'plan', 'ladder', 'nextVow', 'deeds', 'carried', 'carriedDeeds', 'openingSeen', 'mute', 'sheet', 'overrun', 'banked', 'clock']) {
      expect(loaded[field], field).toEqual(kept[field]);
    }
    expect(PLANETS.map((p) => planetLevel(load().planetTime[p] ?? 0, p)).every((level) => level > 0)).toBe(true);
  });

  it('begins the hive again on the shell it was attacking, from the same seed, bound to no vow', () => {
    const loaded = load();
    expect(shellOf(loaded).id).toBe('aarab-zaraq');
    expect(loaded.vow).toBe(0);
    const layout = layOut(before.map.seed, shellOf(loaded));
    const mine = Object.keys(loaded.map.cells).filter((k) => loaded.map.cells[k]!.side === 'hive');
    const first = Object.keys(layout.cells).filter((k) => layout.cells[k]!.side === 'hive');
    // Its first ground and Regnum's cells, as many as three defeats past Propylaia's grant.
    expect(loaded.regnum.length).toBeGreaterThan(0);
    expect(mine.sort()).toEqual([...first, ...loaded.regnum].sort());
    expect(loaded.levels).toEqual({});
    expect(loaded.combs).toEqual({});
    expect(loaded.buildings).toEqual(initialState().buildings);
    // Every bee a worker; Fecund and Viaticum, which began it on more, are gone (version 41).
    expect(bees(loaded)).toEqual({ total: 36, workers: 36, nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0, scouts: 0 });
    expect(loaded.honey).toEqual(D(900));
    expect(loaded.hive).toMatchObject({ played: 0, cellsTaken: 0 });
  });

  it('keeps the aim the beeline was drawn over, the walls kept gone (version 39), all of every caste wanted and nothing queued', () => {
    expect(load().orders).toEqual({ ...initialState().orders, aim: 'heart' });
  });

  it('leaves no field of what the levers replace, and the Grimoire’s entries still there', () => {
    const loaded = load() as unknown as Record<string, unknown>;
    for (const field of ['strength', 'sites', 'buildingLevels', 'propolisHeld']) expect(field in loaded, field).toBe(false);
    expect((loaded.grimoire as GameState['grimoire']).seen).toEqual(['Wax', 'Lilith', 'Virtue']);
  });

  it('owes the plate that says the hive began again and what was not lost', () => {
    const loaded = load();
    expect(showsBeganAgain(loaded)).toBe(true);
    expect(beganAgainLines(loaded)[0]).toBe('Merops · the attempt begins again under the hive’s new rules');
  });

  it('goes on with the session under way, its report without the start it kept', () => {
    const loaded = load();
    expect(loaded.session).toEqual({ ...kept.session, from: null });
    const later = advanceTo(loaded, loaded.clock! + 10 * 60_000);
    const ended = acted(later, { type: 'endFocus', at: later.clock! });
    expect(returnReport(ended)[0]).toMatchObject({ kind: 'header', name: '17 min of focus', value: '☽ Moon', detail: 'Writing' });
  });

  it('loads one in tending with a report owed, and one never drawn a beeline', () => {
    const loaded = load(
      changed((s) => {
        const { from } = s.session;
        s.report = { kind: 'session', at: s.clock, habit: 'h1', planet: 'Moon', credited: 60, breather: null, from };
        s.session = { ...s.session, mode: 'tending', habit: null, minutes: null, trusted: 0, from: null };
        s.orders = { ...s.orders, aim: 'deposits', beeline: null, keep: 'all' };
      }),
    );
    expect(loaded.report).not.toHaveProperty('from');
    expect(loaded.orders).toEqual({ ...initialState().orders, aim: 'deposits' });
  });

  it('refuses a version 36 save with no ladder, seed or orders to begin again from', () => {
    for (const change of [(s: any) => delete s.ladder, (s: any) => delete s.map.seed, (s: any) => delete s.orders, (s: any) => (s.queen = {})]) {
      expect(createSaveStore(fakeStorage()).importText(changed(change))).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });

  it('round-trips once loaded', () => {
    const store = createSaveStore(fakeStorage());
    const state = load();
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });
});
