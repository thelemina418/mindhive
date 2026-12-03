/** The pace players' Hour (spec 15, ADR 0012): plain takes its habit's planet; searching takes the planet nearest its next level. */
import { describe, expect, it } from 'vitest';
import { nearestHour, runPace } from './run';
import { PLAYER_HOUR, PLAYERS } from './registry';
import { initialState, isSession, type GameState } from '../engine/engine';

const HOUR = 3600;

describe('the plain player’s Hour', () => {
  it('is each session’s habit’s planet, and none for its ☉ habit’s session, so ☉ levels alone as before', () => {
    const { state } = runPace({ hours: 4, milestones: [], player: PLAYERS.plain, hour: PLAYER_HOUR.plain });
    const sessions = state.history.filter(isSession);
    expect(sessions.length).toBeGreaterThan(2);
    for (const e of sessions) {
      const planet = state.habits.find((h) => h.id === e.habit)!.planet;
      expect(e.hour).toBe(planet === 'Sun' ? null : planet);
    }
  });

  it('is the default rule', () => {
    const a = runPace({ hours: 3, milestones: [], player: PLAYERS.plain });
    expect(a.state).toEqual(runPace({ hours: 3, milestones: [], player: PLAYERS.plain, hour: 'habit' }).state);
  });
});

describe('the searching player’s Hour', () => {
  /** ☿ and ♂ unsealed, with the planet time given. */
  const at = (planetTime: GameState['planetTime']): GameState => ({ ...initialState(), unsealed: ['Mercury', 'Mars'], planetTime });

  it('aims at the planet nearest its next level, which brings its next allowance or variety', () => {
    // Level thresholds 0.5, 1.5, 3 h: ☽ 1.2 h is 0.3 h from level 2; ☿ 2.5 h is 0.5 h from 3; ♂ 0 h is 0.5 h from 1.
    expect(nearestHour(at({ Moon: 1.2 * HOUR, Mercury: 2.5 * HOUR }))).toBe('Moon');
    expect(nearestHour(at({ Moon: 0.6 * HOUR, Mercury: 2.9 * HOUR }))).toBe('Mercury');
  });

  it('breaks a tie by the order unsealed, and never aims at ☉', () => {
    expect(nearestHour(at({ Sun: 0.49 * HOUR }))).toBe('Moon');
  });

  it('levels the planets it aims at in a run', () => {
    const { state } = runPace({ hours: 3, milestones: [], player: PLAYERS.searching, hour: PLAYER_HOUR.searching, rotation: 'one' });
    const hours = new Set(state.history.filter(isSession).map((e) => e.hour));
    expect([...hours].every((h) => h !== null && h !== 'Sun')).toBe(true);
  });
});
