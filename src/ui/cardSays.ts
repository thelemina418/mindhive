/** What the profile card says (#690), read from the state: the card's picture and the words beside it for a screen reader are both this. No habit is ever named. Pure. */
import { almanac, almanacNow, PLANETS, SHELLS, type GameState, type LocalDay, type NamedShellId, type Planet } from '../engine/engine';
import { count } from './cardWords';

/** How many weeks its chart goes back. */
export const WEEKS = 26;
const WEEK = 7 * 24 * 3_600_000;

export interface CardSays {
  readonly name: string;
  /** `keeper of the hive since August 2026`. */
  readonly since: string;
  readonly figures: readonly { readonly figure: string; readonly word: string }[];
  /** The twelve hollows in order, each with whether it has been freed. */
  readonly hollows: readonly { readonly id: NamedShellId; readonly freed: boolean }[];
  /** Each planet's share of the focus time, 0 to 1, those with some. */
  readonly planets: readonly { readonly planet: Planet; readonly share: number }[];
  /** The focus time of each of the last weeks, oldest first, as a share of the fullest; null where the hours are kept back. */
  readonly weeks: readonly number[] | null;
}

export function cardSays(state: GameState, localDay: LocalDay): CardSays {
  const { name, hours } = state.profile;
  const { stats, history } = almanac(state, localDay);
  const now = almanacNow(state);
  const sessions = history.filter((row) => row.planet !== null);
  const began = sessions[0]?.start ?? now;
  const hollows = SHELLS.map(({ id }) => ({ id: id as NamedShellId, freed: state.ladder.defeats.some((d) => d.shell === id) }));
  const freed = hollows.filter((h) => h.freed).length;
  const time = PLANETS.map((planet) => ({ planet, seconds: sessions.reduce((sum, row) => sum + (row.planet === planet ? row.credited : 0), 0) }));
  const all = time.reduce((sum, t) => sum + t.seconds, 0);
  const weeks = Array.from({ length: WEEKS }, () => 0);
  for (const row of sessions) {
    const back = Math.floor((now - row.start) / WEEK);
    if (back >= 0 && back < WEEKS) weeks[WEEKS - 1 - back]! += row.credited;
  }
  const most = Math.max(...weeks);
  const whole = Math.floor(stats.total / 3600);
  return {
    name: name.trim() || 'Little one',
    since: `keeper of the hive since ${new Date(began).toLocaleDateString('en', { month: 'long', year: 'numeric' })}`,
    figures: [
      ...(hours ? [{ figure: count(whole), word: whole === 1 ? 'hour of focus' : 'hours of focus' }] : []),
      { figure: String(freed), word: 'of 12 hollows freed' },
      ...(hours ? [{ figure: count(stats.sessions), word: stats.sessions === 1 ? 'session' : 'sessions' }] : []),
    ],
    hollows,
    planets: time.filter((t) => t.seconds > 0).map((t) => ({ planet: t.planet, share: t.seconds / all })),
    weeks: hours ? weeks.map((w) => (most > 0 ? w / most : 0)) : null,
  };
}

/** The card in words, for a screen reader. */
export function cardWords({ name, since, figures }: CardSays): string {
  return `${name}, ${since}: ${figures.map((f) => `${f.figure} ${f.word}`).join(', ')}`;
}
