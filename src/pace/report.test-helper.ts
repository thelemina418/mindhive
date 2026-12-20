/** Test helper: pace reports set by hand, for the targets and the printed report. */
import { initialState, NO_KINDS, shellById, type ShellId } from '../engine/engine';
import type { Attempt, PaceReport, ReachedMilestone } from './run';
import { fallTarget } from './targets';

/** An attempt on Gamaliel, a derived shell held to every per-attempt target (#352), over the whole of a 3-hour run, every one met: no flicker, no bounty, four tendings. */
export const attempt = (over: Partial<Attempt> = {}): Attempt => ({
  shell: 'gamaliel',
  from: 0,
  to: 3,
  powers: [],
  afford: [1, 3, 12, 20],
  early: { honey: 3500, price: 3000 },
  flicker: [],
  bounty: 0,
  reliquaries: 0,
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
  };
  const shell = /^(.+)-falls$/.exec(id)?.[1];
  const [label, target] = words[id] ?? [`${shellById(shell as ShellId).name} falls`, fallTarget(shell as ShellId)];
  return { id, label, target, hours, attempt };
};

/** A 3-hour run of one attempt on Gamaliel, every target met; Propylaia's fall, before it, is reached (she is set by play, #352). */
export const report = (over: Partial<PaceReport> = {}): PaceReport => ({
  hours: 3,
  credited: 3,
  sessions: 4,
  breathers: 4,
  reached: [at('propylaia-falls', 1), at('first-ground', 234 / 3600), at('first-deployment', 310 / 3600), at('first-stall', 0.75), at('first-deposit', 0.8)],
  events: [],
  gaps: [],
  buys: [[], [], [], []],
  tendingChanged: false,
  changes: [22, 4, 1],
  honeyZero: false,
  ground: [4, 9, 11, 12],
  attempts: [attempt()],
  farming: [],
  options: [],
  fell: [],
  achievements: [],
  state: initialState(0, 'lilith'),
  ...over,
});
