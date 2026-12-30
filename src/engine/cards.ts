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
import { permits } from './permits';
import type { BuildingKind, GameState } from './state';
import type { NamedShellId } from './shells';

export type CardId = 'focus' | 'tend' | 'planets' | 'wax' | 'veiled' | 'pollen' | 'ability' | 'breather' | 'stalled' | 'swarm';

/** After this many sessions a player who has taken no breather is not asked again. */
const ASKED = 5;

/** The cards that ask for a building, each on the hollow where what the building answers is first met. */
const ASKS_FOR: readonly (readonly [card: CardId, shell: NamedShellId, building: BuildingKind])[] = [
  ['wax', 'lilith', 'chandlery'],
  ['veiled', 'gamaliel', 'shrine'],
  ['pollen', 'samael', 'dance floor'],
];

/** The card shown now, or null: in tending alone, so a session is never read over. */
export function cardShown(state: GameState): CardId | null {
  if (state.session.mode !== 'tending') return null;
  const { shell, defeats } = state.ladder;
  if (fallen(state)) return defeats.length === 1 ? 'swarm' : null;
  const sessions = state.history.filter((h) => h.kind === 'session');
  if (sessions.length === 0) return defeats.length === 0 ? 'focus' : null;
  if (sessions.length === 1) return 'tend';
  if (defeats.length === 0 && stalled(state)) return 'stalled';
  if (levelled(state, sessions)) return 'planets';
  const first = defeatsOf(defeats, shell) === 0;
  const asks = ASKS_FOR.find(([, on, building]) => first && shell === on && state.buildings[building].level === 0);
  if (asks !== undefined) return asks[0];
  if (first && shell === 'samael' && state.abilities.length === 0 && ABILITIES.some((a) => mayTakeAbility(state, a))) return 'ability';
  return state.banked !== null && sessions.length < ASKED && !state.history.some((h) => h.kind === 'breather') ? 'breather' : null;
}

/** Whether a planet reached its first level in the last session, or in the one before it where that was the first of all, whose card is `tend`. ☉ is given every session's time, so it is never later than another. */
function levelled({ planetTime }: GameState, sessions: readonly SessionEntry[]): boolean {
  const now = planetTime.Sun ?? 0;
  const least = levelThreshold(1, 'Sun') * 3600;
  return now >= least && (sessions.length === 2 || now - sessions.at(-1)!.credited < least);
}

/** Whether the front stands still with every place for a soldier taken, and the honey is there for more places: once they are raised there is nothing left to do but play. */
const stalled = (state: GameState): boolean =>
  frontWord(state) === 'Stalled' && state.hive.trained.soldiers >= workingNow(state).armoury.room && permits(state, { type: 'raise', building: 'armoury' }) === true;
