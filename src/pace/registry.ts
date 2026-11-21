import type { Milestone, Strategy } from './run';
import {
  apply,
  CATALOGUE,
  cellsWithin,
  HIVE_RADIUS,
  isFree,
  remaining,
  VARIETIES,
  type GameState,
  type Planet,
  type Variety,
} from '../engine/engine';

/**
 * The pace runner's registries. Each chunk adds its milestones (with targets
 * from progression-map.md) and its tending moves here; the runner loop never
 * changes.
 */

/** Chunk 01 has no progression yet: one placeholder so the timeline has a row. */
const foundationMilestones: Milestone[] = [
  {
    id: 'first-flow-session',
    label: 'First flow session (placeholder)',
    target: '—',
    reached: (s) => s.credited >= 50 * 60,
  },
];

/**
 * Places every glyph the allowance still has room for: sources first, each on
 * the free open cell nearest the Heart (ring, then q, then r). Only through `apply`.
 */
function placeAllAllowance(state: GameState, at: number): GameState {
  const varieties = (Object.keys(state.hive.allowance.planets) as Planet[])
    .map((p) => VARIETIES[p]?.[0])
    .filter((v): v is Variety => v !== undefined)
    .sort((a, b) => Number(CATALOGUE[b].emits !== undefined) - Number(CATALOGUE[a].emits !== undefined));
  let s = state;
  for (const variety of varieties) {
    while (remaining(s.hive, CATALOGUE[variety].planet) > 0) {
      const cell = cellsWithin(HIVE_RADIUS).find((c) => isFree(s.hive, c));
      if (!cell) return s;
      s = apply(s, { type: 'place', variety, cell, at });
    }
  }
  return s;
}

/**
 * The baseline greedy tending strategy (spec 01). A move is a no-op until the
 * chunk that builds what it acts on (purchases, conquest).
 */
const baselineStrategies: Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: (s) => s },
  { id: 'place-all-allowance', tend: placeAllAllowance },
  { id: 'target-nearest-conquerable-qliphah', tend: (s) => s },
];

export const MILESTONES: readonly Milestone[] = [...foundationMilestones];
export const STRATEGIES: readonly Strategy[] = [...baselineStrategies];
