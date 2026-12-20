import { describe, expect, it } from 'vitest';
import { advanceTo, alarm, propolis, attempt, fallen, HEART, honeyRate, initialState, permits, propolisOf, propolisUsed, scaffoldPrice, shellById, vowBrood, type BuildingKind, type GameState, type VowId } from './engine';
import { acted } from './cadence.test-helper';
import { act, affordable, backToTending, orderEvery } from '../pace/cycle';
import { siteFor } from '../pace/sites';
import { budget } from '../test-budget';

/**
 * Lilith as played (spec 02, The tended hive, Lilith as played; spec 06,
 * Lilith, as played; #344): the scripted players of the prototype's last
 * round, played against the engine second by second in 25-minute sessions.
 *
 * The reference player starts with Fecund (18 bees), sets the soldiers'
 * share to 40% kept to what the front can use, keeps every wall and trains champions (the
 * defaults), and each tending buys every measure of propolis the honey covers,
 * places the next kind of its list where the plain player would
 * (`siteFor`), orders every level its buildings lack, and spends the rest on
 * the cheapest strength level, again and again. Its list: a nursery, an
 * armoury, a lodge and a chandlery, then more of the nursery, armoury and
 * lodge in turn. (#442: its comb, once a building, is a deposit's own now.)
 */

const SESSION_MS = 25 * 60_000;
const MAX_SESSIONS = 24;

const REFERENCE: readonly BuildingKind[] = ['nursery', 'armoury', 'lodge', 'chandlery'];
const AFTER: readonly BuildingKind[] = ['nursery', 'armoury', 'lodge'];
const NO_CHANDLERY: readonly BuildingKind[] = ['nursery', 'armoury', 'lodge'];

/** A new attempt on Lilith with Fecund 1: 18 bees (× Ascesis's brood), bound to `vows`. Its Opening seen and a Writing habit (h1) made, in tending at clock 0. */
function fecund(vows: readonly VowId[] = []): GameState {
  const s = { ...initialState(0, 'lilith'), scout: 'none' as const, queen: { fecund: 1, viaticum: 0, quickening: 0, temenos: 0 }, ...attempt(0, 'lilith', 18 * vowBrood(vows)), vows };
  return acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
}

/** The kind the list places next, by how many buildings and sites the hive has. */
const nextKind = (state: GameState, first: readonly BuildingKind[], then: readonly BuildingKind[]): BuildingKind => {
  const placed = Object.keys(state.buildings).length + Object.keys(state.sites).length;
  return placed < first.length ? first[placed]! : then[(placed - first.length) % then.length]!;
};

/** The reference player's tending at `at`, placing from `first` and then `then`. */
function tendAll(state: GameState, at: number, first: readonly BuildingKind[], then: readonly BuildingKind[]): GameState {
  while (permits(state, { type: 'buyPropolis' }) === true) state = act(state, { type: 'buyPropolis', at });
  for (;;) {
    const kind = nextKind(state, first, then);
    const free = propolis(state).total - propolisUsed({ ...state.buildings, ...state.sites });
    if (propolisOf(kind) > free) break;
    const cell = siteFor(state, kind);
    if (cell === null) break;
    state = act(state, { type: 'place', kind, cell, at });
  }
  state = orderEvery(state, at);
  for (;;) {
    const level = affordable(state).find((p) => p.what !== 'propolis');
    if (level === undefined) break;
    state = act(state, level.action);
  }
  return state;
}

/** What a scripted run reports: the played time to her fall (or null), the cells lost, the cells lost by key, honey made and spent on scaffolds, and whether her heart ever struck the Heart. */
interface Played {
  readonly fellAt: number | null;
  readonly lost: number;
  readonly lostBy: Readonly<Record<string, number>>;
  readonly made: number;
  readonly scaffolds: number;
  readonly heartLost: boolean;
  readonly sessions: number;
}

/** One second played from `prev` to `next`: the honey the bought scaffolds cost (cells just taken are given theirs), and the cells lost. */
function tally(prev: GameState, next: GameState, lostBy: Record<string, number>): number {
  let spent = 0;
  const a = alarm(prev);
  for (const [key, w] of Object.entries(next.walls)) {
    const before = prev.walls[key];
    if (before === undefined) continue;
    for (let n = before.scaffolds + 1; n <= w.scaffolds; n++) spent += scaffoldPrice(shellById('lilith').husks!, n, a);
  }
  for (const [key, cell] of Object.entries(next.map.cells)) if (cell.side === 'shell' && prev.map.cells[key]!.side === 'hive') lostBy[key] = (lostBy[key] ?? 0) + 1;
  return spent;
}

/** Plays sessions of 25 minutes, tending between them with `tending` (or not at all), until she falls or `MAX_SESSIONS` are played. */
function run(tending: ((s: GameState, at: number) => GameState) | null, sessions = MAX_SESSIONS, vows: readonly VowId[] = []): Played {
  let state = fecund(vows);
  if (tending && state.orders.soldiers !== 40) state = act(state, { type: 'setCastes', soldiers: 40, at: 0 });
  let at = 0;
  let made = 0;
  let scaffolds = 0;
  const lostBy: Record<string, number> = {};
  let heartLost = false;
  let played = 0;
  for (; played < sessions && !fallen(state); played++) {
    if (tending) state = tending(state, at);
    state = act(state, { type: 'beginFocus', habit: 'h1', minutes: 25, at });
    const end = at + SESSION_MS;
    while (state.clock! < end && !fallen(state)) {
      const next = advanceTo(state, state.clock! + 1000);
      made += honeyRate(state).toNumber();
      scaffolds += tally(state, next, lostBy);
      if (next.map.cells[HEART]!.side !== 'hive') heartLost = true;
      state = next;
    }
    at = state.clock!;
    state = backToTending(act(state, { type: 'endFocus', at }), at);
  }
  return { fellAt: state.hive.fellAt ?? null, lost: state.hive.cellsLost, lostBy, made, scaffolds, heartLost, sessions: played };
}

const clock = (s: number | null) => (s === null ? 'never' : `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
const say = (name: string, p: Played) =>
  // Written to stderr so a local run shows the figures the ticket asks for.
  process.stderr.write(`${name}: falls ${clock(p.fellAt)} · ${p.sessions} sessions · ${p.lost} cells lost ${JSON.stringify(p.lostBy)} · scaffolds ${(p.scaffolds / p.made * 100).toFixed(1)}% of ${Math.round(p.made)} honey made\n`);

describe('Lilith as played (spec 06, Lilith, as played)', () => {
  it('falls to the reference player in about 3:10 of 25-minute sessions, losing few cells, its scaffolds about a tenth of the honey', () => {
    // Played (seed 0): 2:56:40 in 8 sessions, 1 cell lost (11,2, beside her heart), scaffolds 12.2% of the honey made.
    // The prototype's reference player: 183:43, 1 lost (11,2), 15.2%. The target: about 3:10, 2:45 to 3:30.
    const p = run((s, at) => tendAll(s, at, REFERENCE, AFTER));
    say('reference', p);
    expect(p.fellAt).toBeGreaterThanOrEqual(2.75 * 3600);
    expect(p.fellAt).toBeLessThanOrEqual(3.5 * 3600);
    expect(p.lost).toBeLessThanOrEqual(3);
    expect(p.scaffolds / p.made).toBeGreaterThan(0.05);
    expect(p.scaffolds / p.made).toBeLessThan(0.2);
    expect(p.heartLost).toBe(false);
  });

  it('holds far longer against the same player with no chandlery', () => {
    // Played: 5:05:20 in 13 sessions, 34 cells lost, 29 of them 11,2. The prototype: 304 minutes, 34 lost.
    const p = run((s, at) => tendAll(s, at, NO_CHANDLERY, NO_CHANDLERY), 40);
    say('no chandlery', p);
    expect(p.fellAt === null || p.fellAt >= 4.5 * 3600).toBe(true);
    expect(p.lost).toBeGreaterThanOrEqual(20);
    expect(p.heartLost).toBe(false);
  });

  it('takes the same cell back again and again from a player that never tends, never striking the Heart', () => {
    // Played: she stands after 16 sessions (6:40); 15 cells lost, 13 of them 7,0, the deepest the untended hive reaches.
    const p = run(null, 16);
    say('never tends', p);
    expect(p.fellAt).toBeNull();
    const most = Math.max(...Object.values(p.lostBy));
    expect(most).toBeGreaterThanOrEqual(5);
    expect(most / p.lost).toBeGreaterThan(0.5);
    expect(p.heartLost).toBe(false);
  });

  it('costs the reference player far more under Unwalled than under Adamant or Ascesis (#349, reported for the author)', () => {
    // Played (seed 0), against the reference's 2:56:40 and 1 cell lost:
    // Adamant 3:49:07 in 10 sessions, 3 lost; Ascesis 3:14:02 in 8, 1 lost;
    // Unwalled 9:25:33 in 23, 192 lost (80 of them 11,2), scaffolds 1.3% of the honey made.
    const [adamant, unwalled, ascesis] = (['adamant', 'unwalled', 'ascesis'] as const).map((vow) => {
      const p = run((s, at) => tendAll(s, at, REFERENCE, AFTER), 40, [vow]);
      say(vow, p);
      return p;
    });
    for (const p of [adamant!, ascesis!]) {
      expect(p.fellAt).toBeLessThanOrEqual(4.5 * 3600);
      expect(p.lost).toBeLessThanOrEqual(5);
    }
    expect(unwalled!.fellAt).toBeGreaterThan(2 * adamant!.fellAt!);
    expect(unwalled!.lost).toBeGreaterThanOrEqual(50);
    for (const p of [adamant!, unwalled!, ascesis!]) expect(p.heartLost).toBe(false);
    // Three runs, Unwalled's 9 hours among them: some 33 s on an idle machine, past the default 30 s.
  }, budget(120_000));
});
