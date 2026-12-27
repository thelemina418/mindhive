import { describe, expect, it } from 'vitest';
import { importBuilt } from './built-import';
import { almanac, initialState } from '../engine/engine';
import { BUILT_V30 } from './store.test-helper';

const built = JSON.parse(BUILT_V30);
const game = importBuilt(built);
/** UTC days, so the test reads no timezone. */
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

describe('importing a save of the game as built (ADR 0017, spec 01)', () => {
  it('keeps every habit, archived ones included, and the next habit id', () => {
    expect(game.habits).toEqual(built.state.habits);
    expect(game.habitCount).toBe(built.state.habitCount);
  });

  it('keeps credited time and every planet’s time exactly', () => {
    expect(game.credited).toBe(built.state.credited);
    expect(game.planetTime).toEqual(built.state.planetTime);
  });

  it('gives each planet its habits’ intention', () => {
    expect(game.intentions).toEqual({ Moon: 60 });
  });

  it('keeps every session’s credited minutes and every breather, dropping the Hour and the honey', () => {
    const sessions = built.state.history.filter((e: { kind: string }) => e.kind === 'session');
    expect(game.history).toHaveLength(built.state.history.length);
    expect(game.history.filter((e) => e.kind === 'session').map((e) => e.credited)).toEqual(sessions.map((e: { credited: number }) => e.credited));
    for (const e of game.history) expect(Object.keys(e).sort()).toEqual(e.kind === 'session' ? ['at', 'credited', 'habit', 'kind', 'planet', 'start'] : ['at', 'kind', 'seconds']);
  });

  it('records on each session its habit’s planet as imported, ☉ for none, so moving the habit leaves it there', () => {
    const planets: Record<string, string> = { h1: 'Moon', h2: 'Sun', h3: 'Saturn' };
    for (const e of game.history) if (e.kind === 'session') expect(e.planet).toBe(e.habit === null ? 'Sun' : planets[e.habit]);
  });

  it('gives the Almanac the totals the game as built gave', () => {
    // Read from the built game's own Almanac when the fixture was made (`store.test-helper.ts`).
    const a = almanac(game, day);
    expect(a.planets.filter((p) => p.total > 0).map((p) => [p.planet, p.labels.map((l) => [l.name, l.total])])).toEqual([
      ['Saturn', [['Study', 9000]]],
      ['Sun', [['Writing', 9000], [null, 9000]]],
      ['Moon', [['Reading', 9000]]],
    ]);
    expect(a.stats).toMatchObject({ total: 36000, sessions: 12, longest: 4500 });
  });

  it('keeps the plan’s length, dropping its Hour, with no planet chosen where it had no habit, and the settings', () => {
    expect(game.plan).toEqual({ planet: null, habit: null, length: 75 });
    expect(game).toMatchObject({ overrun: true, mute: false });
  });

  it('records the deeds for achievements: swarms, the Abyss, Stones, planets unsealed, vows, shells fallen', () => {
    const cells = built.state.hive.cells;
    const fallen = (shells: Record<string, string>) => Object.entries(shells).filter(([, key]) => cells[key].kind === 'open').map(([name]) => name);
    expect(game.deeds).toEqual({
      swarms: 12,
      abyssCrossed: false,
      stonesMade: 0,
      unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
      vowsFulfilled: [],
      shellsFallen: [...fallen(built.state.hive.shells), ...fallen(built.state.hive.signShells)],
    });
  });

  it('drops everything else and starts in tending, its own Opening unseen', () => {
    const fresh = initialState();
    expect(game).toMatchObject({ honey: fresh.honey, session: fresh.session, honesty: null, report: null, banked: null, breather: null, clock: null, openingSeen: false });
    expect(Object.keys(game).sort()).toEqual(Object.keys(fresh).sort());
  });
});
