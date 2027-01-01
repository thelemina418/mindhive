/**
 * The Research screen's reading (spec 09, Research; #716): what is studied
 * now and how long it has to go, and each building's row, its pair and the
 * boost that never runs out, as each stands. Pure.
 */
import { offerOf } from './abilities';
import type { AbilityId } from './ability-state';
import { buildingsHere } from './buildings';
import { scoutingNow } from './hive';
import { toNumber } from './num';
import { broughtBy, hasPollen } from './pollen';
import { mayStudy, putInto, queuedWith, researchPrice, studiedNow } from './research';
import { isEndless, RESEARCH, type ResearchId } from './research-state';
import { shellOf } from './shells';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** How a research stands: done; studied now; able to be studied; waiting for its building's level, or its first ability (`ahead`); or shut, its pair's other taken. */
export type Stands = 'done' | 'now' | 'open' | 'ahead' | 'shut';

export interface ResearchItem {
  readonly id: ResearchId;
  readonly stands: Stands;
  /** Its place in the queue, from 1; null out of it. */
  readonly place: number | null;
  /** The pollen it asks in all, once its turn comes. */
  readonly price: number;
  /** The pollen already put into it. */
  readonly put: number;
}

/** A building's row: the level raised, the level its next ability waits for or null once it has all it may, whether it may have both, its pair, and its boost with how many times it is done. */
export interface ResearchRow {
  readonly kind: BuildingKind;
  readonly level: number;
  readonly waits: number | null;
  readonly both: boolean;
  readonly pair: readonly (ResearchItem & { readonly id: AbilityId })[];
  readonly boost: ResearchItem & { readonly times: number };
}

export interface ResearchReadout {
  /** What is studied now, with the seconds of play it has to go: null with no scouts on it, or no pollen for it. */
  readonly now: (ResearchItem & { readonly left: number | null }) | null;
  /** The queue but for what is studied now, in its order. */
  readonly next: readonly ResearchItem[];
  readonly rows: readonly ResearchRow[];
  readonly pollen: number;
  /** The scouts at the pollen cells, and those studying; the pollen they bring in an hour. */
  readonly fetching: number;
  readonly students: number;
  readonly brings: number;
}

/** The seconds until `need` more pollen is used, at `uses` a second while there is any, from `held` and `brings` a second more. */
function secondsFor(need: number, held: number, uses: number, brings: number): number | null {
  if (uses <= 0) return null;
  if (need <= held || brings >= uses) return need / uses;
  const until = held / (uses - brings);
  if (need <= uses * until) return need / uses;
  return brings > 0 ? until + (need - uses * until) / brings : null;
}

/** What the Research screen reads; null where no pollen is met. */
export function researchReadout(state: GameState): ResearchReadout | null {
  if (!hasPollen(shellOf(state))) return null;
  const studied = studiedNow(state);
  const { queue } = state.research;
  const item = <I extends ResearchId>(id: I, stands: Stands): ResearchItem & { readonly id: I } => {
    const at = queue.indexOf(id);
    // An ability's price rises with each the hive has, so it is read as its turn will find it, where it is queued or would be (`queuedWith`).
    const turn = at < 0 ? queuedWith(state, id) : queue;
    const before = isEndless(id) || studied === id ? 0 : turn.slice(0, turn.indexOf(id)).filter((q) => !isEndless(q)).length;
    return { id, stands: studied === id ? 'now' : stands, place: at < 0 ? null : at + 1, price: researchPrice(state, id) * TUNING.abilities.dearer ** before, put: putInto(state, id) };
  };
  const rows = buildingsHere(state).flatMap((kind): ResearchRow[] => {
    const offer = offerOf(state, kind);
    if (offer === null) return [];
    const pair = offer.pair.map(({ ability, taken }) => item(ability, taken ? 'done' : offer.full ? 'shut' : offer.reached ? 'open' : 'ahead'));
    const boost = { ...item(kind, mayStudy(state, kind) ? 'open' : 'ahead'), times: state.research.endless[kind] ?? 0 };
    return [{ kind, level: offer.raised, waits: offer.full || offer.reached ? null : offer.level, both: offer.both, pair, boost }];
  });
  const items = new Map<ResearchId, ResearchItem>(rows.flatMap((r) => [...r.pair, r.boost]).map((i) => [i.id, i]));
  const { at, students, uses } = scoutingNow(state);
  const now = studied === null ? undefined : items.get(studied);
  const [held, brings] = [toNumber(state.pollen), broughtBy(at)];
  return {
    now: now === undefined ? null : { ...now, left: secondsFor(now.price - now.put, held, uses, brings) },
    next: queue.flatMap((id) => (id === studied ? [] : (items.get(id) ?? []))),
    rows,
    pollen: held,
    fetching: at.reduce((n, g) => n + g.scouts, 0),
    students,
    brings: 3600 * brings,
  };
}

/** Whether the hive has something its scouts might study, and nothing they do. */
export const idleScouts = (state: GameState): boolean => hasPollen(shellOf(state)) && studiedNow(state) === null && RESEARCH.some((id) => mayStudy(state, id));
