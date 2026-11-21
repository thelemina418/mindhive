import type { Milestone, Strategy } from './run';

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
 * The baseline greedy tending strategy (spec 01). Each move is a no-op until
 * the chunk that builds what it acts on (purchases, allowance, conquest).
 */
const baselineStrategies: Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: (s) => s },
  { id: 'place-all-allowance', tend: (s) => s },
  { id: 'target-nearest-conquerable-qliphah', tend: (s) => s },
];

export const MILESTONES: readonly Milestone[] = [...foundationMilestones];
export const STRATEGIES: readonly Strategy[] = [...baselineStrategies];
