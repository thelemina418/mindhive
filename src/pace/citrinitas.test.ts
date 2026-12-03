import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { runPace } from './run';
import { apply, divertedInto, hiveRates, keyOf, TUNING, type Decan, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { spiritForms } from '../engine/meeting';
import { laid } from '../engine/spirit.test-helper';
import { citrinitasState } from '../engine/abyss.test-helper';
import { scenario, swarmed, unsealed, withHoney } from '../engine/scenario.test-helper';
import { besideTheAbyss, openToTheAbyss, supernals } from './citrinitas.test-helper';

const moveOf = (player: 'plain' | 'searching', id: string) => PLAYERS[player].find((m) => m.id === id)!;

/** Whether some ring-4 cell beside the Supernals is a meeting with qi through it. */
const meetsBesideTheAbyss = (s: GameState): boolean =>
  besideTheAbyss(s).some((c) => {
    const flow = hiveRates(s).byCell[keyOf(c)];
    return !!flow?.meeting && flow.through.gt(0);
  });

describe.each(['plain', 'searching'] as const)('the %s player’s meeting beside the Abyss', (player) => {
  const meeting = moveOf(player, 'build-meeting');

  it('builds a meeting on a ring-4 cell beside the Supernals sanctum, whose Spirit diverts into it', () => {
    const before = openToTheAbyss();
    expect(spiritForms(hiveRates(before))).toBe(false);
    const after = meeting.tend(before, 0);
    expect(meetsBesideTheAbyss(after)).toBe(true);
    const targeted = apply(after, { type: 'target', cell: supernals(after), at: 0 });
    expect(divertedInto(targeted, supernals(after)).gt(0)).toBe(true);
  });

  it('acts only through apply: in focus, when apply refuses every layout change, it changes nothing', () => {
    const tending = openToTheAbyss();
    const inFocus = apply(tending, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const focusing = apply(inFocus, { type: 'beginFocus', habit: inFocus.habits[0]!.id, minutes: 50, at: 0 });
    expect(focusing.session.mode).toBe('focus');
    expect(meeting.tend(focusing, 0)).toEqual(focusing);
  });

  it('leaves a hive alone once a meeting beside the Supernals is made', () => {
    const made = meeting.tend(openToTheAbyss(), 0);
    expect(meeting.tend(made, 0)).toBe(made);
  });

  it('builds nothing before the Abyss is drawn, in an Albedo hive', () => {
    const albedo = { ...openToTheAbyss(), unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter'] as const };
    const s = { ...albedo, unsealed: [...albedo.unsealed] };
    expect(meeting.tend(s, 0)).toBe(s);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s ♄ habit', (player) => {
  const attune = moveOf(player, 'attune-saturn');
  const saturnHabits = (s: GameState) => s.habits.filter((h) => h.planet === 'Saturn').length;

  it('attunes a new habit to ♄ once it is unsealed, through apply, and only one', () => {
    const s = openToTheAbyss();
    const attuned = attune.tend(s, 0);
    expect(saturnHabits(attuned)).toBe(1);
    expect(attune.tend(attuned, 0)).toBe(attuned);
  });

  it('attunes nothing while ♄ is sealed', () => {
    const s = { ...openToTheAbyss(), unsealed: ['Mercury' as const, 'Venus' as const] };
    expect(attune.tend(s, 0)).toBe(s);
  });
});

describe('the pace runner’s habits', () => {
  it('works every habit in turn, so a habit attuned in tending (as ♄’s is) earns its planet time', () => {
    // ☿ opened by hand, so the move has a free planet to attune Study to.
    const addHabit = { id: 'add-habit', tend: (s: GameState, at: number) => (!s.habits.some((h) => h.planet === 'Mercury') ? apply({ ...s, unsealed: ['Mercury'] }, { type: 'createHabit', name: 'Study', planet: 'Mercury', at }) : s) };
    const report = runPace({ hours: 2.5, milestones: [], player: [addHabit] });
    // Sessions of 50 minutes: Writing (☉, no Hour), Reading (☽), Study (☿); ☉ levels from all three.
    expect(report.state.planetTime).toEqual({ Sun: 9000, Moon: 3000, Mercury: 3000 });
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s Kronos', (player) => {
  const kronos = moveOf(player, 'place-kronos');
  /** The cells holding a Kronos. */
  const kronosCells = (s: GameState) => Object.entries(s.hive.contents).filter(([, c]) => c.kind === 'glyph' && c.variety === 'Kronos').map(([k]) => k);
  /** The cells on the route of the source making most honey, the source and Heart left out. */
  const busiestRoute = (s: GameState) => {
    const rates = hiveRates(s);
    const best = rates.routes.filter((r) => r.cells).reduce((a, b) => (rates.bySource[keyOf(b.source)]!.gt(rates.bySource[keyOf(a.source)]!) ? b : a));
    return best.cells!.slice(1, -1).map(keyOf);
  };
  const stranded = (s: GameState) => hiveRates(s).routes.filter((r) => !r.cells).length;
  /** A hive with ♄ at level 2 and its allowance laid out: two Kronos placed nearest the Heart. */
  const withKronos = () => {
    const s = openToTheAbyss();
    return PLAYERS.plain.find((m) => m.id === 'place-on-joined-cells')!.tend({ ...s, planetTime: { ...s.planetTime, Saturn: 1.5 * 3600 } }, 0);
  };

  it('puts a Kronos on the busiest route, through apply, breaking no route', () => {
    const before = withKronos();
    expect(kronosCells(before)).toHaveLength(3);
    const after = kronos.tend(before, 0);
    expect(kronosCells(after).some((k) => busiestRoute(after).includes(k))).toBe(true);
    expect(stranded(after)).toBeLessThanOrEqual(stranded(before));
  });

  it('moves a Kronos whose cell has crystallised onto the busy route without a crystal', () => {
    // Two spokes; the Kronos on the east one has crystallised its cell.
    const spokes = laid({ '3,0': 'Sol', '2,0': 'Luna', '1,0': 'Kronos', '-3,0': 'Sol', '-2,0': 'Luna', '-1,0': 'Luna' }, citrinitasState());
    const crystallised = { ...spokes, hive: { ...spokes.hive, crystals: ['1,0'] } };
    const moved = kronos.tend(crystallised, 0);
    expect(kronosCells(moved)).toHaveLength(1);
    expect(['-2,0', '-1,0']).toContain(kronosCells(moved)[0]);
    expect(hiveRates(moved).byCell[kronosCells(moved)[0]!]!.through.gt(0)).toBe(true);
    expect(stranded(moved)).toBe(0);
  });

  it('leaves every Kronos where it is once every route runs through a crystal', () => {
    const placed = kronos.tend(withKronos(), 0);
    // Every occupied cell crystallised, so every route (the Conduit's ☿ grants included) runs through one.
    const crystallised = { ...placed, hive: { ...placed.hive, crystals: Object.keys(placed.hive.contents) } };
    expect(kronos.tend(crystallised, 0)).toBe(crystallised);
  });

  it('acts only through apply: in focus it changes nothing', () => {
    const tending = withKronos();
    const habit = apply(tending, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const focusing = apply(habit, { type: 'beginFocus', habit: habit.habits[0]!.id, minutes: 50, at: 0 });
    expect(kronos.tend(focusing, 0)).toEqual(focusing);
  });
});

describe.each(['plain', 'searching'] as const)('the %s player’s decans', (player) => {
  const buy = moveOf(player, 'buy-decans-cheapest');
  const ids = PLAYERS[player].map((m) => m.id);

  it('buys decans after the signs', () => {
    expect(ids.indexOf('buy-decans-cheapest')).toBe(ids.indexOf('buy-cheapest-affordable') + 1);
  });

  it('buys one level at a time of the revealed decan whose next level costs least, through apply, until none is affordable', () => {
    // Leo's decans cost 5 000, 10 000 and 20 000; Cancer's 8 000, 16 000, 32 000.
    const s = { ...citrinitasState(), revealedDecans: ['Cancer I', 'Cancer II', 'Cancer III', 'Leo I', 'Leo II', 'Leo III'] as Decan[], honey: D(30_000) };
    const bought = buy.tend(s, 0);
    // Leo I 5 000, Cancer I 8 000, then Leo I again at 9 000 (×1.8): the 8 000 left is short of Leo II's 10 000.
    expect(bought.decans).toEqual({ 'Leo I': 2, 'Cancer I': 1 });
    expect(bought.honey.toNumber()).toBeCloseTo(30_000 - 5_000 - 8_000 - 9_000);
  });

  it('buys none that are not revealed, as in Albedo, where none are', () => {
    // Settled (`reveal`) as every state reached through `apply` is, so only buying could change it.
    const s = scenario(unsealed('Mercury', 'Venus', 'Mars', 'Jupiter'), swarmed(3, TUNING.abyssJelly), withHoney(1e9));
    expect(s.revealedDecans).toEqual([]);
    expect(buy.tend(s, 0)).toBe(s);
  });
});
