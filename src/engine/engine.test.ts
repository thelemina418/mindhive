import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, hiveRates, initialState, type Action, type GameState } from './engine';
import { D, eq, fmt } from './num';
import { startFocus } from './focus.test-helper';
import { aside } from './target.test-helper';

/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s, its target taking nothing. */
const hived = (): GameState => aside(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));

/** The first puzzle solved: Sol on B behind Luna on A, 1.008 honey/s and 0.54 Tide/s after drain, its target taking nothing. */
const lunaPuzzle = (): GameState =>
  aside([
    { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 },
    { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 },
  ].reduce<GameState>((s, a) => apply(s, a as Action), initialState()));

/** Expects `n` to be `x` to within floating-point error. */
const near = (n: { toNumber(): number }, x: number) => expect(n.toNumber()).toBeCloseTo(x, 6);

/** A state that already holds some honey, reached only through the public API. */
function withHoney(): GameState {
  let s = startFocus(hived(), 0);
  s = advance(s, 100, 'focus');
  return apply(s, { type: 'endFocus', at: 100_000 });
}

describe('advance', () => {
  it('makes 1×, 2× and 0× the hive’s computed rate in focus, a breather and tending', () => {
    const s = hived();
    near(hiveRates(s).honey, 1.6);
    near(advance(s, 60, 'focus').honey, 96);
    near(advance(s, 60, 'breather').honey, 192);
    expect(fmt(advance(s, 60, 'tending').honey)).toBe('0');
  });

  it('builds Tide during focus at Tide/s × the seconds passed', () => {
    const s = advance(lunaPuzzle(), 100, 'focus');
    near(s.tide, 54);
    near(s.honey, 100.8);
  });

  it('fixes no Tide in a breather: Luna’s share goes on to the Heart, 2 × 1.44 honey/s', () => {
    const s = advance(lunaPuzzle(), 100, 'breather');
    expect(eq(s.tide, 0)).toBe(true);
    near(s.honey, 288);
  });

  it('leaves Tide unchanged while tending', () => {
    const s = advance(lunaPuzzle(), 100, 'focus');
    expect(advance(s, 3600, 'tending')).toEqual(s);
  });

  it('makes nothing from a stranded source', () => {
    const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
    expect(fmt(advance(s, 60, 'focus').honey)).toBe('0');
  });

  it('leaves every resource unchanged for an hour of tending', () => {
    const s = withHoney();
    const after = advance(s, 3600, 'tending');
    expect(after).toEqual(s);
  });

  it('raises honey during focus by honey/s × the seconds passed', () => {
    const s = startFocus(hived(), 0);
    near(advance(s, 90, 'focus').honey, 144);
  });

  it('gives the same result for one call as for several that add up to it', () => {
    const s = startFocus(hived(), 0);
    const once = advance(s, 3000, 'focus');
    let split = s;
    for (const gap of [0.016, 1.5, 998.484, 1000, 999, 1]) split = advance(split, gap, 'focus');
    expect(eq(split.honey, once.honey)).toBe(true);
  });

  it('changes nothing for zero, negative or non-finite seconds, in any mode', () => {
    const s = withHoney();
    for (const mode of ['focus', 'breather'] as const) {
      for (const seconds of [0, -600, Number.NaN]) expect(advance(s, seconds, mode)).toEqual(s);
    }
    const hidden = apply(startFocus(initialState(), 0), { type: 'hide', at: 0 });
    expect(advance(hidden, -600, 'focus')).toEqual(hidden);
  });

  it('is not driven by the number of calls', () => {
    const s = startFocus(hived(), 0);
    let many = s;
    for (let i = 0; i < 1000; i++) many = advance(many, 0, 'focus');
    expect(eq(many.honey, s.honey)).toBe(true);
  });
});

describe('advanceTo', () => {
  /** In focus since 0, with the clock started at 0. */
  const focusing = () => advanceTo(startFocus(hived(), 0), 0);

  it('starts the clock without passing time when the state has none yet', () => {
    const s = startFocus(initialState(), 0);
    const started = advanceTo(s, 50_000);
    expect(started.clock).toBe(50_000);
    expect(eq(started.honey, 0)).toBe(true);
  });

  it('passes the wall-clock gap since the last clock time in the session mode', () => {
    const s = advanceTo(focusing(), 90_000);
    expect(s.credited).toBe(90);
    near(s.honey, 144);
    expect(s.clock).toBe(90_000);
  });

  it('classifies the gap by the presence at its start: a gap begun hidden past the plan is provisional', () => {
    const planned = advanceTo(advanceTo(startFocus(hived(), 0, 10), 0), 600_000);
    const s = advanceTo(apply(planned, { type: 'hide', at: 600_000 }), 1_200_000);
    expect(s.credited).toBe(600);
    expect(s.session.provisional.awaySeconds).toBe(600);
    expect(apply(s, { type: 'endFocus', at: 1_200_000 }).honesty?.awaySeconds).toBe(600);
  });

  it('passes no time while tending, but moves the clock on', () => {
    const s = advanceTo(advanceTo(initialState(), 0), 3_600_000);
    expect(s).toEqual({ ...advanceTo(initialState(), 0), clock: 3_600_000 });
  });

  it('never runs the clock backwards or takes back time', () => {
    const s = advanceTo(focusing(), 90_000);
    expect(advanceTo(s, 10_000)).toEqual(s);
  });
});

describe('apply', () => {
  it('Begin focus enters focus at the given wall-clock time', () => {
    const s = startFocus(initialState(), 1_700_000_000_000);
    expect(s.session).toMatchObject({ mode: 'focus', since: 1_700_000_000_000 });
  });

  it('End focus returns to tending and keeps the honey made', () => {
    const s = withHoney();
    expect(s.session).toMatchObject({ mode: 'tending', since: 100_000 });
    near(s.honey, 160);
  });

  it('never mutates the state it is given', () => {
    const before = withHoney();
    const snapshot = JSON.stringify(before);
    startFocus(before, 200_000);
    advance(before, 50, 'focus');
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('trust accounting', () => {
  /** A 10-minute session from `at`: hidden time past its first 600 s is away time. */
  const focusFrom = (at: number) => startFocus(hived(), at, 10);

  it('credits a fully visible focus session in full and leaves no honesty report', () => {
    let s = focusFrom(0);
    s = advance(s, 1500, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_500_000 });
    expect(s.credited).toBe(1500);
    expect(s.honesty).toBeNull();
    near(s.honey, 2400);
  });

  /** 10 min visible, 14 min hidden, 1 min visible, then End focus. */
  const awaySession = () => {
    let s = focusFrom(0);
    s = advance(s, 600, 'focus');
    s = apply(s, { type: 'hide', at: 600_000 });
    s = advance(s, 840, 'focus');
    s = apply(s, { type: 'show', at: 1_440_000 });
    s = advance(s, 60, 'focus');
    return apply(s, { type: 'endFocus', at: 1_500_000 });
  };

  it('records the trusted and provisional seconds of the focus session in progress', () => {
    let s = focusFrom(0);
    s = advance(s, 600, 'focus');
    s = apply(s, { type: 'hide', at: 600_000 });
    s = advance(s, 840, 'focus');
    expect(s.session.trusted).toBe(600);
    expect(s.session.provisional.awaySeconds).toBe(840);
    expect(apply(s, { type: 'endFocus', at: 1_440_000 }).session).toMatchObject({ trusted: 0, provisional: { awaySeconds: 0 } });
  });

  it('ignores a second Begin focus, keeping the session and its provisional time', () => {
    let s = apply(focusFrom(0), { type: 'hide', at: 0 });
    s = advance(s, 300, 'focus');
    expect(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 300_000 })).toEqual(s);
  });

  it('holds hidden focus time back as provisional and owes a report at session end', () => {
    const s = awaySession();
    expect(s.credited).toBe(660);
    near(s.honey, 1056);
    expect(s.honesty?.awaySeconds).toBe(840);
  });

  it('Working credits the provisional time and applies the held production', () => {
    const s = apply(awaySession(), { type: 'answerHonesty', working: true, at: 1_510_000 });
    expect(s.credited).toBe(1500);
    near(s.honey, 2400);
    expect(s.honesty).toBeNull();
  });

  it('Not working credits only trusted time and leaves earlier honey and credit untouched', () => {
    const s = apply(awaySession(), { type: 'answerHonesty', working: false, at: 1_510_000 });
    expect(s.credited).toBe(660);
    near(s.honey, 1056);
    expect(s.honesty).toBeNull();
  });

  /** The Luna puzzle in a 10-minute session: 600 s of visible focus, then 600 s hidden past the plan, then End focus. */
  const hiddenTide = () => {
    let s = startFocus(lunaPuzzle(), 0, 10);
    s = advance(s, 600, 'focus');
    s = apply(s, { type: 'hide', at: 600_000 });
    s = advance(s, 600, 'focus');
    return apply(s, { type: 'endFocus', at: 1_200_000 });
  };

  it('holds hidden focus’s Tide alongside its honey for the honesty report', () => {
    const s = hiddenTide();
    near(s.tide, 324);
    near(s.honey, 604.8);
    near(s.honesty!.tide, 324);
    near(s.honesty!.held, 604.8);
  });

  it('Working releases both held honey and held Tide', () => {
    const s = apply(hiddenTide(), { type: 'answerHonesty', working: true, at: 1_200_000 });
    near(s.tide, 648);
    near(s.honey, 1209.6);
  });

  it('Not working drops both held honey and held Tide', () => {
    const s = apply(hiddenTide(), { type: 'answerHonesty', working: false, at: 1_200_000 });
    near(s.tide, 324);
    near(s.honey, 604.8);
  });

  it('credits no breather time, even with the tab hidden, and owes no report: a breather is trusted production, not focus', () => {
    let s = apply(startFocus(initialState(), 0), { type: 'hide', at: 0 });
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

  it('ignores Begin focus while a report is outstanding, so the report is never settled silently', () => {
    const owed = awaySession();
    expect(apply(owed, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 2_000_000 })).toEqual(owed);
  });

  it('ignores endFocus once the session has ended, leaving the outstanding report as it is', () => {
    const s = awaySession();
    expect(apply(s, { type: 'endFocus', at: 1_800_000 })).toBe(s);
  });

  it('never decreases credited time or any planet’s time over any sequence of actions', () => {
    // Deterministic pseudo-random walk over every action and mode.
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let run = 0; run < 200; run++) {
      let s = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
      let at = 0;
      for (let step = 0; step < 60; step++) {
        const before = s.credited;
        const planetsBefore = s.planetTime;
        at += Math.floor(rnd() * 600_000);
        const r = rnd();
        if (r < 0.3) {
          s = advance(s, rnd() * 1800 - 900, (['focus', 'breather', 'tending'] as const)[Math.floor(rnd() * 3)]!);
        } else if (r < 0.4) {
          s = advanceTo(s, at - Math.floor(rnd() * 1_200_000));
        } else {
          const actions: Action[] = [
            { type: 'beginFocus', habit: 'h1', minutes: 25, at },
            { type: 'endFocus', at },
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
    const s = advance(startFocus(hived(), 0), 5, 'focus');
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
