/**
 * One pace run as the runner makes it, in this process or in a grid worker
 * (#144). A worker hands back only what the reports read (milestones and
 * flags), not the game state, which does not cross a process boundary.
 */
import type { Tithe } from '../engine/engine';
import type { PlayerId } from './args';
import { paceFlags } from './checks';
import type { GridRow } from './grid';
import { runPin, type PinRun } from './pins';
import { MILESTONES, PLAYER_CHECKS, PLAYER_HOUR, PLAYER_ROTATION, PLAYERS } from './registry';
import { runPace, type PaceReport, type ReachedMilestone } from './run';

/** A player's run as `npm run pace` makes it: its own rotation and Hour, at a tithe. */
export interface PlayerRun {
  readonly player: PlayerId;
  readonly seed: number;
  readonly hours: number;
  readonly tithe: Tithe;
}

/** One run of a player in this process. */
export function runPlayer({ player, seed, hours, tithe }: PlayerRun): PaceReport {
  return runPace({ hours, seed, tithe, milestones: MILESTONES, player: PLAYERS[player], rotation: PLAYER_ROTATION[player], hour: PLAYER_HOUR[player] });
}

/** A grid cell's run, or a run some registry pin needs. */
export type PaceJob = ({ readonly kind: 'grid' } & PlayerRun) | ({ readonly kind: 'pin' } & PinRun);
/** A grid job's row, or a pin job's milestones. */
export type JobResult = GridRow | { readonly reached: readonly ReachedMilestone[] };

/** Runs one job: in a grid worker, after its overrides are applied. */
export function runJob(job: PaceJob): JobResult {
  if (job.kind === 'pin') return { reached: runPin(job).reached };
  const report = runPlayer(job);
  return { player: job.player, seed: job.seed, endHours: report.endHours, reached: report.reached, flags: paceFlags(report, PLAYER_CHECKS[job.player]) };
}
