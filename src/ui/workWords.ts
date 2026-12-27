/** The Works in words (spec 09, Works): each one's name, what it does, and how long one takes. Pure. */
import { levelIn, nextWorkAt, secondsAhead, TUNING, workAsks, workOn, workSeconds, worksOf, type GameState, type WorkKind } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { capitalise, word } from './words';

const { granary, gatehouse, rampart, spire } = TUNING.works;

/** What each Work does, as the sheet, the Inspector and the Grimoire say it. */
export const WORK_LINES: Readonly<Record<WorkKind, string>> = {
  granary: `${word(granary)} more workers have a place here, and those crowding do half`,
  yard: 'builders work twice as fast on the cells beside it',
  gatehouse: `${gatehouse === 2 ? 'twice' : `${gatehouse} times`} as many soldiers have a place at its edges, and those crowding do half`,
  rampart: `it holds ${word(rampart)} walls more`,
  trench: 'wax is laid here twice as fast',
  spire: `melissae reach ${spire === 1 ? 'a cell' : `${word(spire)} cells`} deeper from it`,
};

export const workName = (kind: WorkKind): string => capitalise(kind);

/** How long the builders take over the Work on `cell`, or one ordered there: `about 9 min`, or why none is built. */
export function workTime(state: GameState, cell: string): string {
  const seconds = workSeconds(state, cell);
  return seconds === null ? 'no builders yet' : `about ${fmt(D(Math.max(1, Math.round(secondsAhead(state, seconds) / 60))))} min`;
}

/** What a Work on `cell` asks: `asks 5 400 work · about 9 min`. */
export const asksLine = (state: GameState, cell: string): string => `asks ${fmt(D(Math.ceil(workAsks(levelIn(state.levels, cell)))))} work · ${workTime(state, cell)}`;

/** The Work on `cell` as its card says it: what it does once it stands, how long it takes until then; null with none. */
export function workLine(state: GameState, cell: string): string | null {
  const w = workOn(state, cell);
  return w === null ? null : `${workName(w.kind)} · ${w.stands ? WORK_LINES[w.kind] : `being built · ${workTime(state, cell)}`}`;
}

/** The hive's Works against what the Lodge allows, and the level that allows one more: `1 of 3 · one more at Lodge level 12`. */
export function worksLine(state: GameState): string {
  const { has, may } = worksOf(state);
  return `${has} of ${may} · one more at Lodge level ${nextWorkAt(state)}`;
}
