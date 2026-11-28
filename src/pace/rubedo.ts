/**
 * The pace players' Rubedo rules (spec 08, Pace runner; #62): the ♂ and ♃
 * habits, auto-swarm's threshold, and the Spirit route into the Heart. Each
 * acts only through `apply`.
 */
import {
  along,
  apply,
  arcOf,
  arcRules,
  availableVarieties,
  DIRECTIONS,
  GOALS,
  HEART,
  isThreshold,
  keyOf,
  lastSwarmJelly,
  neighbours,
  ring,
  stoneRate,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from '../engine/engine';
import { gt, gte } from '../engine/num';
import { putOn } from './meeting';
import type { TendingMove } from './run';

/** The habits the players attune in Rubedo, for ♂'s and ♃'s varieties, which come only from the crossing. */
export const RUBEDO_HABITS: readonly { readonly planet: Planet; readonly name: string }[] = [
  { planet: 'Mars', name: 'Training' },
  { planet: 'Jupiter', name: 'Planning' },
];

/**
 * Attunes a new habit to ♂ and one to ♃ once the Abyss is crossed, as a
 * person whose planets have new varieties to earn starts working on them; the
 * runner works every habit in turn. Nothing before the crossing, and nothing
 * for a planet a habit is already attuned to.
 */
export function attuneMarsJupiter(state: GameState, at: number): GameState {
  if (arcOf(state) !== 'Rubedo') return state;
  let s = state;
  for (const { planet, name } of RUBEDO_HABITS) {
    if (!s.habits.some((h) => h.planet === planet)) s = apply(s, { type: 'createHabit', name, planet, at });
  }
  return s;
}

/**
 * Keeps auto-swarm on in an arc that has it (Rubedo) at the threshold the
 * Inspector suggests, the royal jelly the last swarm paid (`lastSwarmJelly`),
 * set again at each tending: each hive swarms once it pays what the last one
 * did. A swarm pays at least the threshold, so it never falls. Set only once
 * (at the crossing) it would keep a Citrinitas hive's jelly, which a Rubedo
 * hive, its jelly raised by the log of its honey, pays within a few
 * conquests, swarming before it grows. Nothing when the setting already
 * matches, or no swarm has paid a jelly auto-swarm can take.
 */
export function setAutoSwarmToLastSwarm(state: GameState, at: number): GameState {
  if (!arcRules(arcOf(state)).autoSwarm) return state;
  const threshold = lastSwarmJelly(state);
  if (!threshold || !isThreshold(threshold)) return state;
  return apply(state, { type: 'setAutoSwarm', setting: { on: true, threshold }, at });
}

/** Whether the Goal line has reached `Send Spirit into the Heart`: Rubedo, and every item before it done. */
function spiritIsTheGoal(state: GameState): boolean {
  if (arcOf(state) !== 'Rubedo') return false;
  const list = GOALS.Rubedo;
  return list.slice(0, list.findIndex((g) => g.id === 'send-spirit')).every((g) => g.done(state));
}

/** Whether Spirit is filling the Stone. */
const sendsSpirit = (state: GameState): boolean => gt(stoneRate(state), 0);

const isOpen = (state: GameState, c: Hex): boolean => state.hive.cells[keyOf(c)]?.kind === 'open';

/** A plan: each cell and the variety put on it, in order. */
type Plan = readonly (readonly [Hex, Variety])[];

/**
 * #30's spoke, the plain player's: Shemesh (Fire, a source) on ring 4, then
 * inward Levanah (Water), Kronos (Earth) and Hermes (Air) beside the Heart.
 * Levanah meets: Shemesh and Kronos are beside her, and she reads Hermes
 * across Kronos. Its qi leaves her as Spirit, and Spirit is never tinted
 * again, so it reaches the Heart. Kokab, which would make the meeting at
 * ring 1, needs ☿ at level 7, which no habit earns (#30): Levanah closes it
 * with the varieties the player has.
 */
const SPOKE: readonly Variety[] = ['Hermes', 'Kronos', 'Levanah', 'Shemesh'];

/**
 * The plans the rule tries, in order. For each direction from the Heart, in
 * DIRECTIONS order, with the spoke's four cells open: first, with Tzedek
 * granted, the spoke and Tzedek on each open ring-3 cell beside the meeting
 * (in DIRECTIONS order around it), where he carries the meeting onto every
 * route through the glyphs beside him; then the spoke alone.
 */
function plans(state: GameState): Plan[] {
  const tzedek = availableVarieties(state, 'Jupiter').includes('Tzedek');
  const out: Plan[] = [];
  for (const d of DIRECTIONS) {
    const cells = SPOKE.map((_, i) => along(HEART, d, i + 1));
    if (!cells.every((c) => isOpen(state, c))) continue;
    const spoke = SPOKE.map((v, i) => [cells[i]!, v] as const).reverse();
    const meeting = cells[2]!;
    const onSpoke = (c: Hex) => cells.some((s) => keyOf(s) === keyOf(c));
    if (tzedek) {
      for (const t of neighbours(meeting).filter((c) => ring(c) === 3 && isOpen(state, c) && !onSpoke(c))) out.push([...spoke, [t, 'Tzedek']]);
    }
    out.push(spoke);
  }
  return out;
}

/** Whether the hive holds a Tzedek. */
const holdsTzedek = (state: GameState): boolean =>
  Object.values(state.hive.contents).some((c) => c.kind === 'glyph' && c.variety === 'Tzedek');

/**
 * The Spirit route as a tending move, with the player's own placement
 * (`place`) to lay out again whatever a plan took off the hive. Once the Goal
 * line reaches `Send Spirit into the Heart` in a hive founded in Rubedo, while
 * no Spirit fills the Stone, or Tzedek is granted and not on the hive, it
 * tries the plans in order and keeps the first that sends Spirit in (with
 * Tzedek, no less than already goes in). Each piece is put on its cell
 * through `apply`, as the meeting rule puts them (`putOn`). No layouts are
 * compared: a person lays the five cells the varieties' lines describe.
 */
export function buildSpiritRoute(place: (state: GameState, at: number) => GameState): TendingMove['tend'] {
  return (state, at) => {
    if (!spiritIsTheGoal(state)) return state;
    const sending = sendsSpirit(state);
    const tzedek = availableVarieties(state, 'Jupiter').includes('Tzedek');
    if (sending && (!tzedek || holdsTzedek(state))) return state;
    const before = stoneRate(state);
    for (const plan of plans(state)) {
      if (sending && !plan.some(([, v]) => v === 'Tzedek')) continue;
      const cells = plan.map(([c]) => c);
      let s: GameState | null = state;
      for (const [cell, variety] of plan) s = s && putOn(s, cell, variety, cells, at);
      if (!s) continue;
      const laid = place(s, at);
      if (sendsSpirit(laid) && gte(stoneRate(laid), before)) return laid;
    }
    return state;
  };
}
