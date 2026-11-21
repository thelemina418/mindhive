import { add, D, mul, ZERO, type Num } from './num';

/**
 * The three things the player can be doing (philosophy.md). Flow and breather
 * produce; tending is frozen.
 */
export type Mode = 'flow' | 'breather' | 'tending';

/**
 * The whole game, as plain data. Every economy value is a `Num`; timestamps are
 * wall-clock milliseconds handed in by the host (the engine reads no clock).
 */
export interface GameState {
  readonly honey: Num;
  readonly session: Session;
  /**
   * Credited time in seconds: trusted time plus provisional time the player
   * confirmed as Working. Real-life progress keys off this one number
   * (ADR-0002), so it only ever rises.
   */
  readonly credited: number;
  /** Whether the host last reported the tab as visible. */
  readonly visible: boolean;
  /** Hidden flow time in the current session, not yet credited, with its held production. */
  readonly provisional: Away;
  /** The honesty report owed for the last flow session, or null once answered. */
  readonly honesty: Away | null;
}

/** Provisional (hidden flow) time and the production held back with it. */
export interface Away {
  readonly awaySeconds: number;
  readonly held: Num;
}

const NONE_AWAY: Away = { awaySeconds: 0, held: ZERO };

/** Adds `more` provisional time to the report owed, if there is any to add. */
function owe(owed: Away | null, more: Away): Away | null {
  if (more.awaySeconds <= 0) return owed;
  if (!owed) return more;
  return { awaySeconds: owed.awaySeconds + more.awaySeconds, held: add(owed.held, more.held) };
}

/** What the player is doing now, and since when (wall-clock ms). */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
}

/**
 * Every discrete change to the game. Each carries `at`, the wall-clock ms at
 * which the host observed it, so later accounting (trust, save) can work from
 * timestamps without the engine ever reading a clock.
 */
export type Action =
  | { readonly type: 'beginFlow'; readonly at: number }
  | { readonly type: 'endFlow'; readonly at: number }
  | { readonly type: 'hide'; readonly at: number }
  | { readonly type: 'show'; readonly at: number }
  | { readonly type: 'answerHonesty'; readonly working: boolean; readonly at: number };

export function initialState(): GameState {
  return {
    honey: ZERO,
    session: { mode: 'tending', since: null }, credited: 0,
    visible: true,
    provisional: NONE_AWAY,
    honesty: null,
  };
}

export function apply(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'beginFlow':
      // The report must be answered first; flow never settles it silently.
      if (state.honesty) return state;
      return { ...state, session: { mode: 'flow', since: action.at } };
    case 'endFlow':
      return {
        ...state,
        session: { mode: 'tending', since: action.at },
        provisional: NONE_AWAY,
        honesty: owe(state.honesty, state.provisional),
      };
    case 'hide':
      return { ...state, visible: false };
    case 'show':
      return { ...state, visible: true };
    case 'answerHonesty': {
      const owed = state.honesty;
      if (!owed) return state;
      if (!action.working) return { ...state, honesty: null };
      return {
        ...state,
        honey: add(state.honey, owed.held),
        credited: state.credited + owed.awaySeconds,
        honesty: null,
      };
    }
  }
}

/** Placeholder honey per second for each mode, until real production lands. */
const RATE: Record<Mode, Num> = { flow: D(1), breather: D(2), tending: ZERO };

/**
 * Passes `seconds` of wall-clock time in `mode`. Tending produces nothing.
 * Visible flow and any breather are trusted: produced and credited at once.
 * Hidden flow is provisional: its time and production are held for the
 * honesty report. Zero, negative or non-finite `seconds` change nothing, so
 * credited time can never fall.
 */
export function advance(state: GameState, seconds: number, mode: Mode): GameState {
  if (mode === 'tending' || !(seconds > 0) || !Number.isFinite(seconds)) return state;
  const made = mul(RATE[mode], seconds);
  if (mode === 'flow' && !state.visible) {
    const p = state.provisional;
    return { ...state, provisional: { awaySeconds: p.awaySeconds + seconds, held: add(p.held, made) } };
  }
  return { ...state, honey: add(state.honey, made), credited: state.credited + seconds };
}
