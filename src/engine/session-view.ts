/**
 * The session view's readings (ADR 0024; dance-floor.md, The hive screen,
 * During focus; #370): what the hive has gained, built and lost since the
 * focus session began or the breather was taken, counted as the return
 * report will count it (`reportStart`, the hive's tally), and how far the
 * session has run of its length. The UI only renders them. Pure.
 */
import { D, fmt, sub } from './num';
import { total } from './buildings';
import { elapsedSeconds } from './focus';
import { kinds, levelsByKind, reportStart, since } from './report';
import type { GameState, OrderReadout } from './state';

/** One of the session view's three groups. */
export type TallyGroup = 'gained' | 'built' | 'lost';

/** The groups in the view's order. */
export const TALLY_GROUPS: readonly TallyGroup[] = ['gained', 'built', 'lost'];

/** Which rows the view draws: those of what the page has disclosed, so a hive with no building reads none. */
export interface TallyShows {
  readonly buildings: boolean;
  readonly wax: boolean;
}

const row = (name: string, value: string, effect: string | null = null): OrderReadout => ({ name, value, effect });

/**
 * What the hive has gained, built and lost since the session began (a focus
 * session or a breather; `state.session.from`), each a readout, `name ·
 * number · effect`. Every row is there from the first second, at 0, so none
 * arrives in play: `Cells · 2 · ground 4 → 6`, `Honey · 2 055 · made`,
 * `Bees · 5 · hatched`; `Cell levels · 9`, and with `buildings` `Buildings ·
 * 1 · comb` and `Building levels · 1 · nursery +1`, with `wax` `Wax · 30 ·
 * laid`; `Cells · 1`, and with `wax` its husks' share, `1 to her husks`,
 * `Buildings · 1 · lodge` and `Walls · 2 · emptied by her husks`. In tending,
 * and in a session from a save that kept no start, every number is 0.
 */
export function sessionTally(state: GameState, shows: TallyShows): Readonly<Record<TallyGroup, readonly OrderReadout[]>> {
  const now = reportStart(state);
  const from = state.session.from ?? now;
  const t = now.tally;
  const was = from.tally;
  const taken = now.cellsTaken - from.cellsTaken;
  const lost = now.cellsLost - from.cellsLost;
  const lostTo = Object.entries(t.lostTo).reduce((n, [key, count]) => n + Math.max(0, count - (was.lostTo[key] ?? 0)), 0);
  const deployed = since(now.deployed, from.deployed);
  const builtUp = since(t.builtUp, was.builtUp);
  const razed = since(now.buildingsLost, from.buildingsLost);
  const ground = `ground ${from.ground} → ${now.ground}`;
  return {
    gained: [row('Cells', `${taken}`, ground), row('Honey', fmt(sub(t.made, was.made)), 'made'), row('Bees', `${t.hatched - was.hatched}`, 'hatched')],
    built: [
      row('Cell levels', `${t.levels - was.levels}`),
      ...(shows.buildings ? [row('Buildings', `${total(deployed)}`, kinds(deployed) || null), row('Building levels', `${total(builtUp)}`, levelsByKind(builtUp))] : []),
      ...(shows.wax ? [row('Wax', fmt(D(Math.floor(t.waxLaid - was.waxLaid + 1e-6))), 'laid')] : []),
    ],
    lost: [
      row('Cells', `${lost}`, shows.wax ? `${lostTo} to her husks` : null),
      ...(shows.buildings ? [row('Buildings', `${total(razed)}`, kinds(razed) || null)] : []),
      ...(shows.wax ? [row('Walls', `${t.wallsEmptied - was.wallsEmptied}`, 'emptied by her husks')] : []),
    ],
  };
}

/**
 * How far the session has run of its length, from 0 to 1: a planned focus
 * session's running time over its plan, full from the plan on (overrun); a
 * breather's time over its length. Null where there is no length to run: an
 * untimed session, and tending.
 */
export function sessionRun(state: GameState): number | null {
  const s = state.session;
  if (s.mode === 'focus') return s.minutes === null ? null : Math.min(1, elapsedSeconds(state) / (s.minutes * 60));
  if (s.mode === 'breather' && state.breather) return state.breather.length > 0 ? Math.min(1, state.breather.elapsed / state.breather.length) : 1;
  return null;
}
