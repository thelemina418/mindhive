/** Test helper: pace reports set by hand, for the targets and the printed report. */
import { initialState, NO_KINDS, shellById, type ShellId } from '../engine/engine';
import type { Attempt, PaceReport, ReachedMilestone } from './run';
import { fallTarget } from './targets';

/** Lilith's attempt over the whole of a 3-hour run, every per-attempt target met: no flicker, no bounty, four tendings. */
export const attempt = (over: Partial<Attempt> = {}): Attempt => ({
  shell: 'lilith',
  from: 0,
  to: 3,
  powers: [],
  afford: [0, 1, 2, 2],
  flicker: [],
  bounty: 0,
  tribute: 0,
  longest: 0.75,
  deployed: NO_KINDS,
  ...over,
});

/** A milestone of attempt `attempt` (the first unless named) reached at `hours` credited from the run's start. */
export const at = (id: string, hours: number, attempt = 0): ReachedMilestone => {
  const words: Record<string, readonly [string, string]> = {
    'first-ground': ['First ground taken', 'under 10 minutes'],
    'first-deployment': ['First deployment', 'within the first session'],
    'first-stall': ['The front first stalls', 'reported'],
    'first-deposit': ['First deposit taken', 'within the first session'],
    'lilith-falls': ['Lilith falls', '2:30 to 3:30'],
    'gamaliel-falls': ['Gamaliel falls', '5:57 to 8:03'],
    'ghagsheblah-falls': ["Gha'agsheblah falls", '52:16 to 70:44'],
  };
  const shell = /^(.+)-falls$/.exec(id)?.[1];
  const [label, target] = words[id] ?? [`${shellById(shell as ShellId).name} falls`, fallTarget(shell as ShellId)];
  return { id, label, target, hours, attempt };
};

/** A 3-hour run of one attempt on Lilith, every target met. */
export const report = (over: Partial<PaceReport> = {}): PaceReport => ({
  hours: 3,
  credited: 3,
  sessions: 4,
  breathers: 4,
  reached: [at('first-ground', 234 / 3600), at('first-deployment', 310 / 3600), at('first-stall', 0.75), at('first-deposit', 0.8)],
  events: [],
  gaps: [],
  buys: [[], [], [], []],
  fallbacks: 0,
  tendingChanged: false,
  changes: [22, 4, 1],
  honeyZero: false,
  ground: [4, 9, 11, 12],
  fortMoves: [0, 1, 2],
  attempts: [attempt()],
  farming: [],
  options: [],
  fell: [],
  achievements: [],
  state: initialState(),
  ...over,
});
