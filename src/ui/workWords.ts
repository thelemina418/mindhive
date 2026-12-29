/** The Works in words (spec 09, Works): each one's name, what it does, and how long one takes. Pure. */
import { secondsAhead, TUNING, workOn, workSeconds, type GameState, type WorkKind } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { capitalise, word } from './words';

const { granary, gatehouse, onager, spire, obelisk } = TUNING.works;

/** What each Work does, as the panel, the Inspector and the Grimoire say it. */
export const WORK_LINES: Readonly<Record<WorkKind, string>> = {
  granary: `${word(granary)} more workers have a place here, and those crowding do half`,
  gatehouse: `${gatehouse === 2 ? 'twice' : `${gatehouse} times`} as many soldiers have a place at its edges, and those crowding do half`,
  onager: `soldiers here strike cells up to ${word(1 + onager)} away, over gaps too`,
  trench: 'wax is laid here twice as fast',
  spire: `melissae reach ${spire === 1 ? 'a cell' : `${word(spire)} cells`} deeper from it`,
  obelisk: `magic is ${obelisk.gives === 1.5 ? 'half again as' : `${obelisk.gives} times as`} strong on the hollow’s cells within ${word(obelisk.near)} of it`,
};

export const workName = (kind: WorkKind): string => capitalise(kind);

/** How long the builders take over the Work on `cell`, or one ordered there: `about 9 min`, or why none is built. */
export function workTime(state: GameState, cell: string): string {
  const seconds = workSeconds(state, cell);
  return seconds === null ? 'no builders yet' : `about ${fmt(D(Math.max(1, Math.round(secondsAhead(state, seconds) / 60))))} min`;
}

/** The Work on `cell` as its card says it: what it does once it stands, how long it takes until then; null with none. */
export function workLine(state: GameState, cell: string): string | null {
  const w = workOn(state, cell);
  return w === null ? null : `${workName(w.kind)} · ${w.stands ? WORK_LINES[w.kind] : `being built · ${workTime(state, cell)}`}`;
}
