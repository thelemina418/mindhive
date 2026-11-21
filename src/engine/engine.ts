import { add, mul, ZERO, type Num } from '../num/num';

/**
 * The three things the player can be doing (philosophy.md). Flow and breather
 * produce; tending is frozen.
 */
export type Mode = 'flow' | 'breather' | 'tending';

/**
 * The whole game, as plain data. Every economy value is a `Num`; timestamps are
 * wall-clock milliseconds handed in by the shell (the engine reads no clock).
 */
export interface GameState {
  readonly honey: Num;
  readonly session: Session;
}

/** What the player is doing now, and since when (wall-clock ms). */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
}

/**
 * Every discrete change to the game. Each carries `at`, the wall-clock ms at
 * which the shell observed it, so later accounting (trust, save) can work from
 * timestamps without the engine ever reading a clock.
 */
export type Action =
  | { readonly type: 'beginFlow'; readonly at: number }
  | { readonly type: 'endFlow'; readonly at: number };

export function initialState(): GameState {
  return { honey: ZERO, session: { mode: 'tending', since: null } };
}

export function apply(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'beginFlow':
      return { ...state, session: { mode: 'flow', since: action.at } };
    case 'endFlow':
      return { ...state, session: { mode: 'tending', since: action.at } };
  }
}

/** Placeholder honey per second for each mode, until real production lands. */
const RATE: Record<Mode, number> = { flow: 1, breather: 2, tending: 0 };

/** Passes `seconds` of wall-clock time in `mode`. Tending produces nothing. */
export function advance(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending') return state;
  return { ...state, honey: add(state.honey, mul(RATE[mode], seconds)) };
}
