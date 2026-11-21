import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, hiveRates, initialState, type Action, type GameState } from './engine';
import { D, eq, fmt } from './num';
import { startFlow } from './flow.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 honey/s. */
const hived = (): GameState => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

/** The first puzzle solved: Sol on B behind Luna on A, 1.4 honey/s and 0.6 Tide/s. */
const lunaPuzzle = (): GameState =>
  [
    { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 },
    { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 },
  ].reduce<GameState>((s, a) => apply(s, a as Action), initialState());

/** A state that already holds some honey, reached only through the public API. */
function withHoney(): GameState {
  let s = startFlow(hived(), 0);
  s = advance(s, 100, 'flow');
  return apply(s, { type: 'endFlow', at: 100_000 });
}

describe('advance', () => {
  it('makes 1×, 2× and 0× the hive’s computed rate in flow, a breather and tending', () => {
    const s = hived();
    expect(fmt(hiveRates(s).honey)).toBe('2');
    expect(fmt(advance(s, 60, 'flow').honey)).toBe('120');
    expect(fmt(advance(s, 60, 'breather').honey)).toBe('240');
    expect(fmt(advance(s, 60, 'tending').honey)).toBe('0');
  });

  it('builds Tide during flow at Tide/s × the seconds passed', () => {
    const s = advance(lunaPuzzle(), 100, 'flow');
    expect(eq(s.tide, 60)).toBe(true);
    expect(eq(s.honey, 140)).toBe(true);
  });

  it('fixes no Tide in a breather: Luna’s share goes on to the Heart, 4 honey/s', () => {
    const s = advance(lunaPuzzle(), 100, 'breather');
    expect(eq(s.tide, 0)).toBe(true);
    expect(eq(s.honey, 400)).toBe(true);
  });

  it('leaves Tide unchanged while tending', () => {
    const s = advance(lunaPuzzle(), 100, 'flow');
    expect(advance(s, 3600, 'tending')).toEqual(s);
  });

  it('makes nothing from a stranded source', () => {
    const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
    expect(fmt(advance(s, 60, 'flow').honey)).toBe('0');
  });

  it('leaves every resource unchanged for an hour of tending', () => {
    const s = withHoney();
    const after = advance(s, 3600, 'tending');
    expect(after).toEqual(s);
  });

  it('raises honey during flow by honey/s × the seconds passed', () => {
    const s = startFlow(hived(), 0);
    expect(fmt(advance(s, 90, 'flow').honey)).toBe('180');
  });

  it('gives the same result for one call as for several that add up to it', () => {
    const s = startFlow(hived(), 0);
    const once = advance(s, 3000, 'flow');
    let split = s;
    for (const gap of [0.016, 1.5, 998.484, 1000, 999, 1]) split = advance(split, gap, 'flow');
    expect(eq(split.honey, once.honey)).toBe(true);
  });

  it('changes nothing for zero, negative or non-finite seconds, in any mode', () => {
    const s = withHoney();
    for (const mode of ['flow', 'breather'] as const) {
      for (const seconds of [0, -600, Number.NaN]) expect(advance(s, seconds, mode)).toEqual(s);
    }
    const hidden = apply(startFlow(initialState(), 0), { type: 'hide', at: 0 });
    expect(advance(hidden, -600, 'flow')).toEqual(hidden);
  });

  it('is not driven by the number of calls', () => {
    const s = startFlow(hived(), 0);
    let many = s;
    for (let i = 0; i < 1000; i++) many = advance(many, 0, 'flow');
    expect(eq(many.honey, s.honey)).toBe(true);
  });
});

describe('advanceTo', () => {
  /** In flow since 0, with the clock started at 0. */
  const flowing = () => advanceTo(startFlow(hived(), 0), 0);

  it('starts the clock without passing time when the state has none yet', () => {
    const s = startFlow(initialState(), 0);
    const started = advanceTo(s, 50_000);
    expect(started.clock).toBe(50_000);
    expect(eq(started.honey, 0)).toBe(true);
  });

  it('passes the wall-clock gap since the last clock time in the session mode', () => {
    const s = advanceTo(flowing(), 90_000);
    expect(s.credited).toBe(90);
    expect(fmt(s.honey)).toBe('180');
    expect(s.clock).toBe(90_000);
  });

  it('classifies the gap by the presence at its start: a gap begun hidden is provisional', () => {
    const hidden = apply(flowing(), { type: 'hide', at: 0 });
    const s = advanceTo(hidden, 600_000);
    expect(s.credited).toBe(0);
    expect(s.session.provisional.awaySeconds).toBe(600);
    expect(apply(s, { type: 'endFlow', at: 600_000 }).honesty?.awaySeconds).toBe(600);
  });

  it('passes no time while tending, but moves the clock on', () => {
    const s = advanceTo(advanceTo(initialState(), 0), 3_600_000);
    expect(s).toEqual({ ...advanceTo(initialState(), 0), clock: 3_600_000 });
  });

  it('never runs the clock backwards or takes back time', () => {
    const s = advanceTo(flowing(), 90_000);
    expect(advanceTo(s, 10_000)).toEqual(s);
  });
});

describe('apply', () => {
  it('Begin flow enters flow at the given wall-clock time', () => {
    const s = startFlow(initialState(), 1_700_000_000_000);
    expect(s.session).toMatchObject({ mode: 'flow', since: 1_700_000_000_000 });
  });

  it('End flow returns to tending and keeps the honey made', () => {
    const s = withHoney();
    expect(s.session).toMatchObject({ mode: 'tending', since: 100_000 });
    expect(fmt(s.honey)).toBe('200');
  });

  it('never mutates the state it is given', () => {
    const before = withHoney();
    const snapshot = JSON.stringify(before);
    startFlow(before, 200_000);
    advance(before, 50, 'flow');
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('trust accounting', () => {
  const flowFrom = (at: number) => startFlow(hived(), at);

  it('credits a fully visible flow session in full and leaves no honesty report', () => {
    let s = flowFrom(0);
    s = advance(s, 1500, 'flow');
    s = apply(s, { type: 'endFlow', at: 1_500_000 });
    expect(s.credited).toBe(1500);
    expect(s.honesty).toBeNull();
    expect(eq(s.honey, 3000)).toBe(true);
  });

  /** 10 min visible, 14 min hidden, 1 min visible, then End flow. */
  const awaySession = () => {
    let s = flowFrom(0);
    s = advance(s, 600, 'flow');
    s = apply(s, { type: 'hide', at: 600_000 });
    s = advance(s, 840, 'flow');
    s = apply(s, { type: 'show', at: 1_440_000 });
    s = advance(s, 60, 'flow');
    return apply(s, { type: 'endFlow', at: 1_500_000 });
  };

  it('records the trusted and provisional seconds of the flow session in progress', () => {
    let s = flowFrom(0);
    s = advance(s, 600, 'flow');
    s = apply(s, { type: 'hide', at: 600_000 });
    s = advance(s, 840, 'flow');
    expect(s.session.trusted).toBe(600);
    expect(s.session.provisional.awaySeconds).toBe(840);
    expect(apply(s, { type: 'endFlow', at: 1_440_000 }).session).toMatchObject({ trusted: 0, provisional: { awaySeconds: 0 } });
  });

  it('ignores a second Begin flow, keeping the session and its provisional time', () => {
    let s = apply(flowFrom(0), { type: 'hide', at: 0 });
    s = advance(s, 300, 'flow');
    expect(apply(s, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 300_000 })).toEqual(s);
  });

  it('holds hidden flow time back as provisional and owes a report at session end', () => {
    const s = awaySession();
    expect(s.credited).toBe(660);
    expect(eq(s.honey, 1320)).toBe(true);
    expect(s.honesty?.awaySeconds).toBe(840);
  });

  it('Working credits the provisional time and applies the held production', () => {
    const s = apply(awaySession(), { type: 'answerHonesty', working: true, at: 1_510_000 });
    expect(s.credited).toBe(1500);
    expect(eq(s.honey, 3000)).toBe(true);
    expect(s.honesty).toBeNull();
  });

  it('Not working credits only trusted time and leaves earlier honey and credit untouched', () => {
    const s = apply(awaySession(), { type: 'answerHonesty', working: false, at: 1_510_000 });
    expect(s.credited).toBe(660);
    expect(eq(s.honey, 1320)).toBe(true);
    expect(s.honesty).toBeNull();
  });

  /** The Luna puzzle, 100 s of visible flow then 100 s hidden, then End flow. */
  const hiddenTide = () => {
    let s = startFlow(lunaPuzzle(), 0);
    s = advance(s, 100, 'flow');
    s = apply(s, { type: 'hide', at: 100_000 });
    s = advance(s, 100, 'flow');
    return apply(s, { type: 'endFlow', at: 200_000 });
  };

  it('holds hidden flow’s Tide alongside its honey for the honesty report', () => {
    const s = hiddenTide();
    expect(eq(s.tide, 60)).toBe(true);
    expect(eq(s.honey, 140)).toBe(true);
    expect(eq(s.honesty!.tide, 60)).toBe(true);
    expect(eq(s.honesty!.held, 140)).toBe(true);
  });

  it('Working releases both held honey and held Tide', () => {
    const s = apply(hiddenTide(), { type: 'answerHonesty', working: true, at: 200_000 });
    expect(eq(s.tide, 120)).toBe(true);
    expect(eq(s.honey, 280)).toBe(true);
  });

  it('Not working drops both held honey and held Tide', () => {
    const s = apply(hiddenTide(), { type: 'answerHonesty', working: false, at: 200_000 });
    expect(eq(s.tide, 60)).toBe(true);
    expect(eq(s.honey, 140)).toBe(true);
  });

  it('credits no breather time, even with the tab hidden, and owes no report: a breather is trusted production, not flow', () => {
    let s = apply(startFlow(initialState(), 0), { type: 'hide', at: 0 });
    s = advance(s, 120, 'breather');
    s = advance(s, 180, 'breather');
    expect(s.credited).toBe(0);
    expect(s.planetTime).toEqual({});
    expect(s.honesty).toBeNull();
    expect(s.session.provisional.awaySeconds).toBe(0);
  });

  it('owes the report only once: a second answer changes nothing', () => {
    const once = apply(awaySession(), { type: 'answerHonesty', working: true, at: 1_510_000 });
    const twice = apply(once, { type: 'answerHonesty', working: true, at: 1_520_000 });
    expect(twice).toEqual(once);
  });

  it('ignores Begin flow while a report is outstanding, so the report is never settled silently', () => {
    const owed = awaySession();
    expect(apply(owed, { type: 'beginFlow', habit: 'h1', minutes: 25, at: 2_000_000 })).toEqual(owed);
  });

  it('adds to an outstanding report when more provisional time ends, losing no held production', () => {
    let s = apply(awaySession(), { type: 'hide', at: 1_500_000 });
    s = advance(s, 300, 'flow');
    s = apply(s, { type: 'endFlow', at: 1_800_000 });
    expect(s.honesty?.awaySeconds).toBe(1140);
    s = apply(s, { type: 'answerHonesty', working: true, at: 1_810_000 });
    expect(s.credited).toBe(1800);
    expect(eq(s.honey, 3600)).toBe(true);
  });

  it('never decreases credited time or any planet’s time over any sequence of actions', () => {
    // Deterministic pseudo-random walk over every action and mode.
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let run = 0; run < 200; run++) {
      let s = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
      let at = 0;
      for (let step = 0; step < 60; step++) {
        const before = s.credited;
        const planetsBefore = s.planetTime;
        at += Math.floor(rnd() * 600_000);
        const r = rnd();
        if (r < 0.3) {
          s = advance(s, rnd() * 1800 - 900, (['flow', 'breather', 'tending'] as const)[Math.floor(rnd() * 3)]!);
        } else if (r < 0.4) {
          s = advanceTo(s, at - Math.floor(rnd() * 1_200_000));
        } else {
          const actions: Action[] = [
            { type: 'beginFlow', habit: 'h1', minutes: 25, at },
            { type: 'endFlow', at },
            { type: 'hide', at },
            { type: 'show', at },
            { type: 'answerHonesty', working: rnd() < 0.5, at },
            { type: 'takeBreather', at },
            { type: 'endBreather', at },
            { type: 'reattune', habit: 'h1', planet: rnd() < 0.5 ? 'Sun' : 'Moon', at },
          ];
          s = apply(s, actions[Math.floor(rnd() * actions.length)]!);
        }
        expect(s.credited).toBeGreaterThanOrEqual(before);
        for (const [planet, time] of Object.entries(planetsBefore)) {
          expect(s.planetTime[planet as keyof typeof planetsBefore]).toBeGreaterThanOrEqual(time);
        }
      }
    }
  });
});

describe('GameState', () => {
  it('is plain data whose economy values are Decimals', () => {
    const Decimal = D(0).constructor;
    const s = advance(startFlow(hived(), 0), 5, 'flow');
    const check = (v: unknown, path: string): void => {
      if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) return;
      if (v instanceof Decimal) return;
      if (Array.isArray(v)) return v.forEach((child, i) => check(child, `${path}[${i}]`));
      expect(typeof v, path).toBe('object');
      expect(Object.getPrototypeOf(v), path).toBe(Object.prototype);
      for (const [k, child] of Object.entries(v as object)) check(child, `${path}.${k}`);
    };
    check(s, 'state');
    expect(s.honey).toBeInstanceOf(Decimal);
  });
});
