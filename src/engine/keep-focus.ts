/**
 * A new game that keeps the player's focus: what real time earned, and how
 * the player set the app up, carried into another game. Pure.
 */
import { session, type GameState } from './state';

/**
 * `game` with `from`'s focus: its credited time and each planet's (so every
 * planet's level stands), its habits, history, intentions, own lines and
 * plan, the breather banked, the settings and the profile, the Opening seen or not as it
 * was. Everything of the hive is `game`'s: the shells banished, jelly,
 * powers, Heroes, achievements and the Grimoire's pages read. It is tending.
 */
export const keepingFocus = (from: GameState, game: GameState): GameState => ({
  ...game,
  session: session('tending', null),
  report: null,
  honesty: null,
  breather: null,
  clock: from.clock,
  visible: from.visible,
  credited: from.credited,
  planetTime: from.planetTime,
  habits: from.habits,
  habitCount: from.habitCount,
  history: from.history,
  banked: from.banked,
  intentions: from.intentions,
  ownLines: from.ownLines,
  plan: from.plan,
  overrun: from.overrun,
  mute: from.mute,
  keys: from.keys,
  sheet: from.sheet,
  numbers: from.numbers,
  profile: from.profile,
  openingSeen: from.openingSeen,
});
