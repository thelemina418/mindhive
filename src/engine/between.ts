/**
 * The hive's totals between its steps. The simulation moves in whole seconds
 * (`play.ts`), and the clock carries the part of the next one played, so a
 * total read off the state alone moves once a second. While the hive plays,
 * one step is played ahead and each total read is the share of the way to it
 * already carried: it runs on evenly and lands on exactly what the step
 * makes. For the eye alone: every rule, price and permission reads the state.
 * Pure.
 */
import { cellWork, levelIn } from './cell-levels';
import { ZERO, type Num } from './num';
import { stepShare } from './hive-state';
import { play } from './play';
import type { GameState } from './state';
import { frontWalls } from './walls';
import { workAsks } from './work-rules';

/** The totals now, between the last step and the next. */
export interface Between {
  readonly honey: Num;
  /** A cell's hold: down to nothing in the step it is taken. */
  hold(key: string): Num;
  /** The work done toward a cell's next level, up to all of it in the step it rises; or on its Work, while one is under way. */
  work(key: string): number;
  /** The walls on a cell of the front, whole ones and the part of the next laid; null on any other. One struck down in the step stands until it is. */
  walls(key: string): number | null;
}

/** The walls standing on `key`, the part of the next with them; null off the front. */
const wallsAt = (state: GameState, key: string): number | null => {
  const w = frontWalls(state).find((f) => f.key === key);
  return w === undefined ? null : w.full + (w.part ?? 0);
};

/** `state` as its next step leaves it; null while the hive plays nothing (tending). */
export const stepAhead = (state: GameState): GameState | null => (state.session.mode === 'tending' ? null : play(state, 1 - stepShare(state)));

/** The totals `state` stands at on its way to `next` (`stepAhead`); null with none. */
export function between(state: GameState, next: GameState | null): Between | null {
  if (next === null) return null;
  const share = stepShare(state);
  const toward = (from: Num, to: Num): Num => from.add(to.sub(from).mul(share));
  return {
    honey: toward(state.honey, next.honey),
    hold(key) {
      const [from, to] = [state.map.cells[key]!, next.map.cells[key]];
      if (to === undefined) return from.hold;
      return toward(from.hold, to.side === from.side ? to.hold : ZERO);
    },
    work(key) {
      const level = levelIn(state.levels, key);
      const under = state.groundworks[key];
      if (under !== undefined && !under.stands) {
        const then = next.groundworks[key];
        const done = then === undefined ? under.work : then.stands ? workAsks(level) : then.work;
        return under.work + (done - under.work) * share;
      }
      const from = state.levels[key]?.work ?? 0;
      const after = levelIn(next.levels, key);
      const to = after > level ? cellWork(level) : after < level ? from : (next.levels[key]?.work ?? 0);
      return from + (to - from) * share;
    },
    walls(key) {
      const from = wallsAt(state, key);
      const to = wallsAt(next, key);
      return from === null || to === null || to < from ? from : from + (to - from) * share;
    },
  };
}
