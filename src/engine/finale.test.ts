/** The finale (#53): shown once, the first time a Stone is made, in tending with no report owed. */
import { describe, expect, it } from 'vitest';
import { advance, apply, initialState, showsFinale, stoneTotal, TUNING, type GameState } from './engine';
import { startFocus } from './focus.test-helper';
import { D, sub } from './num';
import { afterSaturn, FOUR, laid } from './spirit.test-helper';
import { swarmsPaying } from './saturn.test-helper';

/** The FOUR layout in Rubedo, every stage's royal jelly paid (#63), a hair short of the first Stone. */
const nearlyMade = (): GameState =>
  laid(FOUR, { ...afterSaturn(), abyssCrossed: true, history: swarmsPaying(Math.max(...TUNING.stone.jelly)), stone: sub(stoneTotal(0), D(1)) });

/** An untimed session that makes the first Stone in its visible first 50 s, then is hidden over 30 minutes and ended, so a report is owed. */
const completedOwing = (): GameState => {
  const visible = advance(startFocus(nearlyMade(), 0, null), 50, 'focus');
  const hidden = advance(apply(visible, { type: 'hide', at: 50_000 }), TUNING.awayStretch + 10, 'focus');
  return apply(hidden, { type: 'endFocus', at: 150_000 });
};

describe('the finale', () => {
  it('is not seen in a new game', () => {
    expect(initialState().finaleSeen).toBe(false);
    expect(showsFinale(initialState())).toBe(false);
  });

  it('shows after a completing session only once its report is answered', () => {
    const owing = completedOwing();
    expect(owing.stonesMade).toBe(1);
    expect(owing.honesty).not.toBeNull();
    expect(showsFinale(owing)).toBe(false);
    expect(showsFinale(apply(owing, { type: 'answerHonesty', working: true, at: 150_000 }))).toBe(true);
    expect(showsFinale(apply(owing, { type: 'answerHonesty', working: false, at: 150_000 }))).toBe(true);
  });

  it('never shows during focus or a breather', () => {
    const made: GameState = { ...nearlyMade(), stonesMade: 1 };
    expect(showsFinale(made)).toBe(true);
    expect(showsFinale(startFocus(made, 0))).toBe(false);
    expect(showsFinale({ ...made, session: { ...made.session, mode: 'breather', since: 0 } })).toBe(false);
  });

  it('is left by seeFinale, and never shows again, for later Stones too', () => {
    const made: GameState = { ...nearlyMade(), stonesMade: 1 };
    const seen = apply(made, { type: 'seeFinale', at: 0 });
    expect(seen.finaleSeen).toBe(true);
    expect(showsFinale(seen)).toBe(false);
    expect(showsFinale({ ...seen, stonesMade: 2 })).toBe(false);
    expect(apply(seen, { type: 'seeFinale', at: 0 })).toBe(seen);
  });

  it('is not marked seen by seeFinale while it is not showing', () => {
    expect(apply(nearlyMade(), { type: 'seeFinale', at: 0 }).finaleSeen).toBe(false);
    const owing = completedOwing();
    expect(apply(owing, { type: 'seeFinale', at: 0 })).toBe(owing);
  });
});
