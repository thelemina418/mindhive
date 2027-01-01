/**
 * Research (spec 09, Research; #716): what the scouts work through with the
 * hive's pollen, in the order the player queues it. An ability may be studied
 * once its building offers it (`offerOf`), and a building's own boost once the
 * building has an ability; the boost never runs out, and goes back to the
 * queue's end each time it is done. Scouts split themselves between
 * fetching and studying, so that neither waits for the other. Studying uses
 * pollen as it goes, so nothing is paid up front and what is put in is never
 * lost. `studying` is a play's own, stepped by it. Pure.
 */
import { abilityPrice, offerOf } from './abilities';
import { offeredBy, type AbilityId } from './ability-state';
import { buildingsHere } from './buildings';
import { add, D, sub, toNumber } from './num';
import { broughtBy, gatheringOn, hasPollen, scoutsFor, type Flower, type Gathering } from './pollen';
import { isEndless, RESEARCH, type ResearchId } from './research-state';
import { shellOf } from './shells';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** What the research reads of a hive. */
type Studied = Pick<GameState, 'ladder' | 'vow' | 'map' | 'buildings' | 'abilities' | 'research'>;

/** The building whose row `id` is on. */
export const rowOf = (id: ResearchId): BuildingKind => (isEndless(id) ? id : offeredBy(id));

/** The pollen `id` asks in all now: an ability × `dearer` for each the hive has, a boost × its own `dearer` for each time it is done. */
export const researchPrice = ({ abilities, research }: Pick<GameState, 'abilities' | 'research'>, id: ResearchId): number =>
  isEndless(id) ? TUNING.research.price * TUNING.research.dearer ** (research.endless[id] ?? 0) : abilityPrice(abilities.length);

/** The pollen put into `id` so far, never past its price. */
export const putInto = (state: Pick<GameState, 'abilities' | 'research'>, id: ResearchId): number => Math.min(state.research.spent[id] ?? 0, researchPrice(state, id));

/** Whether `kind` has an ability. */
const hasOne = (state: Studied, kind: BuildingKind): boolean => state.abilities.some((a) => offeredBy(a) === kind);

/** Whether the scouts may study `id` now. */
export function mayStudy(state: Studied, id: ResearchId): boolean {
  if (isEndless(id)) return hasPollen(shellOf(state)) && buildingsHere(state).includes(id) && hasOne(state, id);
  return !state.abilities.includes(id) && offerOf(state, offeredBy(id))?.open === true;
}

/** What the scouts study now: the first of the queue they may, or null. */
export const studiedNow = (state: Studied): ResearchId | null => state.research.queue.find((id) => mayStudy(state, id)) ?? null;

/** Whether `id` has a place in a queue with the others of `queue`: it is not had, and its building may have it beside what it has and what is queued. */
function hasPlace(state: Studied, queue: readonly ResearchId[], id: ResearchId): boolean {
  if (isEndless(id)) return hasPollen(shellOf(state)) && buildingsHere(state).includes(id);
  const offer = offerOf(state, offeredBy(id));
  if (offer === null || state.abilities.includes(id)) return false;
  const row = offer.pair.filter((p) => p.taken || queue.includes(p.ability)).length;
  return row <= (offer.both ? 2 : 1);
}

/** Whether `queue` may be the research queue: each once, with a place in it, and not the one set. */
export const mayResearch = (state: GameState, queue: readonly ResearchId[]): boolean =>
  queue.join() !== state.research.queue.join() && new Set(queue).size === queue.length && queue.every((id) => RESEARCH.includes(id) && hasPlace(state, queue, id));

/** `state` with the research queue set. */
export const setResearch = (state: GameState, queue: readonly ResearchId[]): GameState => ({ ...state, research: { ...state.research, queue: [...queue] } });

/** The queue with `id` added: an ability before the boosts, which never run out, and in the place of the other of its pair where the building may have one alone. */
export function queuedWith(state: GameState, id: ResearchId): readonly ResearchId[] {
  const { queue } = state.research;
  if (queue.includes(id)) return queue;
  if (isEndless(id)) return [...queue, id];
  const other = offerOf(state, offeredBy(id))?.pair.find((p) => p.ability !== id)?.ability;
  if (other !== undefined && queue.includes(other) && !hasPlace(state, [...queue, id], id)) return queue.map((q) => (q === other ? id : q));
  const at = queue.findIndex(isEndless);
  return at < 0 ? [...queue, id] : [...queue.slice(0, at), id, ...queue.slice(at)];
}

/** What the hive before this one researched that this one still may, in its order: none where it is all queued or had. */
export const lastQueue = (state: GameState): readonly ResearchId[] =>
  state.research.last.reduce<readonly ResearchId[]>((queue, id) => (!queue.includes(id) && hasPlace(state, [...queue, id], id) ? [...queue, id] : queue), []);

/** `state`'s research as the hive after it begins with: nothing but what this one did, in order. */
export const clearedResearch = ({ abilities, research }: Pick<GameState, 'abilities' | 'research'>): GameState['research'] => {
  const did: readonly ResearchId[] = [...abilities, ...(Object.keys(research.endless) as BuildingKind[])];
  return { queue: [], spent: {}, endless: {}, last: did.length > 0 ? did : research.last };
};

/** The pollen a scout at study uses a second, each scout's work being `each`: its lever's, without what Full baskets add to what it carries. */
const studyEach = (each: number, baskets: number): number => (each / baskets) * TUNING.research.study;

/** Where a hive's scouts are: at the pollen cells, and studying, with the pollen they use a second while there is any. */
export interface Scouting {
  readonly at: readonly Gathering[];
  readonly students: number;
  readonly uses: number;
}

/** What a hive's scouts have to go by: the pollen cells in reach, how many they are, what one brings of each pollen a cell holds, what Full baskets make of that, the pollen held, and whether anything is there to study. */
export interface Sent {
  readonly flowers: readonly Flower[];
  readonly scouts: number;
  readonly each: number;
  readonly baskets: number;
  readonly held: number;
  readonly busy: boolean;
}

/**
 * How the scouts split themselves: as many study as use what the rest bring,
 * and what the hive holds within `TUNING.research.within` seconds, so neither
 * waits for the other however many there are. One fetches at the
 * least, where there is pollen in reach. With nothing to study they all fetch.
 */
export function splitScouts({ flowers, scouts, each, baskets, held, busy }: Sent): Scouting {
  const uses = studyEach(each, baskets);
  const split = (students: number): Scouting => ({ at: gatheringOn(flowers, scouts - students, each), students, uses: students * uses });
  if (!busy || scouts <= 0 || uses <= 0) return split(0);
  const [holds, full, over] = [flowers.map((f) => f.holds), TUNING.places.scouts, TUNING.crowd.does];
  const all = holds.reduce((n, h) => n + h, 0);
  const brings = (fetching: number): number => {
    const places = full * holds.length;
    if (fetching >= places) return each * all * (full + (holds.length === 0 ? 0 : ((fetching - places) / holds.length) * over));
    return each * holds.reduce((n, h, i) => n + h * Math.max(0, Math.min(full, fetching - i * full)), 0);
  };
  let [low, high] = [0, flowers.length === 0 ? scouts : scouts - 1];
  // To one scout, or past the numbers that count by ones (2 ** 53) to a share of them: there `mid + 1` is `mid`, and it would never end.
  while (high - low >= Math.max(1, high * 1e-12)) {
    const mid = Math.floor((low + high) / 2);
    if (mid * uses >= brings(scouts - mid) + held / TUNING.research.within) high = mid;
    else low = mid + 1;
  }
  return split(high);
}

/**
 * The seconds scouts `sent` so take over `need` more pollen, the cells in
 * reach staying as they are; null where they never come to it. Followed as it
 * will go, for as what is held runs down more of them fetch and fewer study.
 * After `SETTLES` times `within` their split holds, and the rest is reckoned.
 */
export function secondsToStudy(sent: Sent, need: number): number | null {
  const SETTLES = 8;
  const { within } = TUNING.research;
  let { held } = sent;
  let [t, left] = [0, need];
  while (t < SETTLES * within) {
    const { at, uses } = splitScouts({ ...sent, held });
    const brings = broughtBy(at);
    const step = Math.min(within / 8, Math.max(1, t / 8));
    const rate = Math.min(uses, brings + held / step);
    if (rate > 0 && left <= rate * step) return t + left / rate;
    left -= rate * step;
    held = Math.max(0, held + (brings - rate) * step);
    t += step;
  }
  const { at, uses } = splitScouts({ ...sent, held });
  const brings = broughtBy(at);
  if (uses <= 0) return null;
  // While some is held they use all they can, then what is brought.
  const lasts = brings >= uses ? Infinity : held / (uses - brings);
  if (left <= uses * lasts) return t + left / uses;
  return brings > 0 ? t + lasts + (left - uses * lasts) / brings : null;
}

/** How many scouts there is work for, which is what `All` of them is: every one there is room for while there is pollen to fetch or to use and something to study; else the places at the pollen cells. */
export const scoutsWanted = ({ flowers, held, busy }: Pick<Sent, 'flowers' | 'held' | 'busy'>): number => (busy && (flowers.length > 0 || held > 0) ? Infinity : scoutsFor(flowers));

/** A play's pollen and research, as its seconds go: what the hive has of each, and what its scouts do. */
export function studying(state: GameState) {
  let { pollen: held, abilities, research } = state;
  let head: ResearchId | null;
  let [put, price] = [0, 0];
  let brought = 0;
  let sent: Omit<Sent, 'held' | 'busy'> = { flowers: [], scouts: 0, each: 0, baskets: 1 };
  const turn = (): void => {
    const now = { ...state, abilities, research };
    head = studiedNow(now);
    if (head !== null) [put, price] = [research.spent[head] ?? 0, researchPrice(now, head)];
  };
  turn();
  return {
    get abilities(): readonly AbilityId[] {
      return abilities;
    },
    get endless() {
      return research.endless;
    },
    /** Sends the scouts to what there is: the cells they fly to. */
    send(to: typeof sent): readonly Gathering[] {
      sent = to;
      return gatheringOn(to.flowers, to.scouts, to.each);
    },
    /** The pollen brought in the last second. */
    get brought(): number {
      return brought;
    },
    /** How many scouts there is work for now. */
    wanted: (): number => scoutsWanted({ ...sent, held: toNumber(held), busy: head !== null }),
    /** Wins `pollen` at once, and says it. */
    won(pollen: number): number {
      if (pollen > 0) held = add(held, D(pollen));
      return pollen;
    },
    /** One second of it: what is brought, then what is studied with it. What it finishes, or null. */
    second(): ResearchId | null {
      const { at, uses } = splitScouts({ ...sent, held: toNumber(held), busy: head !== null });
      brought = broughtBy(at);
      if (brought > 0) held = add(held, D(brought));
      if (head === null || uses === 0) return null;
      const used = Math.max(0, Math.min(uses, price - put, toNumber(held)));
      put += used;
      held = sub(held, D(used));
      if (put < price * (1 - 1e-9)) return null;
      const done = head;
      const { [done]: _, ...spent } = research.spent;
      const left = research.queue.filter((id) => id !== done);
      if (isEndless(done)) research = { ...research, spent, queue: [...left, done], endless: { ...research.endless, [done]: (research.endless[done] ?? 0) + 1 } };
      else {
        research = { ...research, spent, queue: left };
        abilities = [...abilities, done];
      }
      turn();
      return done;
    },
    /** The hive's pollen, abilities and research as they stand. */
    now(): Pick<GameState, 'pollen' | 'abilities' | 'research'> {
      const same = head === null || put === (research.spent[head] ?? 0);
      return { pollen: held, abilities, research: same ? research : { ...research, spent: { ...research.spent, [head!]: put } } };
    },
  };
}
