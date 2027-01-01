/**
 * The tutorial (spec 10, The cards; #507): plain cards, one at a time, each
 * shown from when it first matters until it is done. Which is shown is
 * read from what has been done, and stored nowhere, so a save past what a card
 * tells of never shows it. Hekate has no part in it (ADR 0042). Pure.
 */
import { mayTakeAbility } from './abilities';
import { ABILITIES } from './ability-state';
import { fallen, frontWord } from './front';
import type { SessionEntry } from './history';
import { defeatsOf } from './ladder';
import { workingNow } from './levers';
import { levelThreshold } from './levels';
import { worksOf } from './groundworks';
import { permits } from './permits';
import { queenWaits } from './queen';
import { BUILDING_KINDS, type BuildingKind, type GameState } from './state';
import type { NamedShellId } from './shells';

export type CardId = 'raise' | 'focus' | 'tend' | 'again' | 'planets' | 'queen' | 'wax' | 'works' | 'veiled' | 'pollen' | 'ability' | 'breather' | 'stalled' | 'swarm';

/** After this many sessions a player who has taken no breather is not asked again. */
const ASKED = 5;

/** The cards that ask for a building, each on the hollow where what the building answers is first met. It stands there from the start, at level 1 (`arrive`), so what is asked for is its next level. */
const ASKS_FOR: readonly (readonly [card: CardId, shell: NamedShellId, building: BuildingKind])[] = [
  ['wax', 'lilith', 'chandlery'],
  ['veiled', 'gamaliel', 'shrine'],
  ['pollen', 'samael', 'dance floor'],
];

/** The card shown now, or null: in tending alone, so a session is never read over, and not while the honesty report waits, whose session isn't counted until it is answered. */
export function cardShown(state: GameState): CardId | null {
  if (state.session.mode !== 'tending' || state.honesty !== null) return null;
  const { shell, defeats } = state.ladder;
  if (fallen(state)) return defeats.length === 1 ? 'swarm' : null;
  const sessions = state.history.filter((h) => h.kind === 'session');
  if (sessions.length === 0) return defeats.length > 0 ? null : canRaise(state) ? 'raise' : 'focus';
  if (sessions.length === 1) return canRaise(state) ? 'tend' : 'again';
  if (defeats.length === 0 && stalled(state)) return 'stalled';
  if (unspent(state)) return 'queen';
  if (levelled(state, sessions)) return 'planets';
  if (mayPlaceFirst(state)) return 'works';
  const first = defeatsOf(defeats, shell) === 0;
  if (first && shell === 'samael' && state.abilities.length === 0 && ABILITIES.some((a) => mayTakeAbility(state, a))) return 'ability';
  const asks = ASKS_FOR.find(([, on, building]) => first && shell === on && state.buildings[building].level <= 1);
  if (asks !== undefined) return asks[0];
  if (state.banked === null || sessions.length >= ASKED || state.history.some((h) => h.kind === 'breather')) return null;
  // The honey is spent first: a breather's card in its place would hide that there is any to spend.
  return canRaise(state) ? 'tend' : 'breather';
}

/** Whether the honey covers the next level of any building. */
const canRaise = (state: GameState): boolean => BUILDING_KINDS.some((building) => permits(state, { type: 'raise', building }) === true);

/** Whether the first hollow's royal jelly came along to the second unspent, and covers a power: without one, no ground is taken there for two sessions (#681). */
const unspent = (state: GameState): boolean =>
  defeatsOf(state.ladder.defeats, state.ladder.shell) === 0 && queenWaits(state) > 0;

/** Whether the Lodge allows a Work, and none has been placed: at the Gate and on the second hollow, for past those they are known. */
const mayPlaceFirst = (state: GameState): boolean =>
  state.ladder.defeats.length <= 1 && defeatsOf(state.ladder.defeats, state.ladder.shell) === 0 && worksOf(state).may > 0 && Object.keys(state.groundworks).length === 0;

/** Whether a planet reached its first level in the last session, or in the one before it where that was the first of all, whose card is `tend`. ☉ is given every session's time, so it is never later than another. */
function levelled({ planetTime }: GameState, sessions: readonly SessionEntry[]): boolean {
  const now = planetTime.Sun ?? 0;
  const least = levelThreshold(1, 'Sun') * 3600;
  return now >= least && (sessions.length === 2 || now - sessions.at(-1)!.credited < least);
}

/** Whether the front stands still with every place for a soldier taken, and the honey is there for more places: once they are raised there is nothing left to do but play. */
const stalled = (state: GameState): boolean =>
  frontWord(state) === 'Stalled' && state.hive.trained.soldiers >= workingNow(state).armoury.room && permits(state, { type: 'raise', building: 'armoury' }) === true;
