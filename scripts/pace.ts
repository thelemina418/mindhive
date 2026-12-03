// Pace runner (spec 01): a headless scripted player that prints a milestone
// timeline in credited hours against progression-map.md targets, then the
// report's checks (#55). The plain player is binding; searching is the guard,
// works one habit only (spec 14), and takes as its Hour the planet nearest its next level (spec 15).
// Usage: npm run pace [-- --hours N (default 270)] [--seed N] [--player plain|searching] [--tithe light|even|heavy (default light; plain plays Light only)]
// Re-deriving a table (#144, ADR 0005 "How to re-derive"):
//   [--override <TUNING path>=<JSON>]...  patches TUNING in this run only (e.g. --override resistance.Albedo.sanctums.Mars=30)
//   [--seeds 1,4,5,7,42] [--players plain,searching] [--workers N (default 3)]  runs the grid and prints one table, flagged against each milestone's window
//   [--print-pins]  runs what the registry pin tests run and prints their recorded values, to paste over the old
import { applyOverrides, parseOverrides } from '../src/pace/overrides';
// Types only, erased: nothing of the engine loads before the overrides apply.
import type { GridRow } from '../src/pace/grid';
import type { PaceJob } from '../src/pace/job';

const argv = process.argv.slice(2);
// Before the engine loads: some of it reads TUNING as it does.
const overrides = parseOverrides(argv);
applyOverrides(overrides);

const { parseGrid, parseHours, parseRun, parseSeed, parseWorkers } = await import('../src/pace/args');
const { formatReport } = await import('../src/pace/format');
const { paceFlags } = await import('../src/pace/checks');
const { MILESTONES, PLAYER_CHECKS } = await import('../src/pace/registry');
const { runPlayer } = await import('../src/pace/job');
const { formatGrid } = await import('../src/pace/grid');
const { formatPin, pinRunKey, pinRuns, PINS } = await import('../src/pace/pins');
const { runInWorkers } = await import('./pace-pool');

const jobLabel = (job: PaceJob) => `${job.player} seed ${job.seed} · ${job.hours}h${job.kind === 'pin' && job.untilStone ? ' to the Stone' : ''}`;
const grid = parseGrid(argv);

if (argv.includes('--print-pins')) {
  // The longest runs first, so the workers finish together.
  const runs = pinRuns(Object.values(PINS)).sort((a, b) => b.hours - a.hours);
  const results = await runInWorkers(runs.map((r) => ({ kind: 'pin', ...r })), parseWorkers(argv), overrides, jobLabel);
  const reached = new Map(runs.map((r, i) => [pinRunKey(r), results[i]!.reached]));
  for (const pin of Object.values(PINS)) {
    for (const line of formatPin(pin, (player, seed) => pin.record(reached.get(pinRunKey({ ...pin.span, player, seed }))!))) console.log(line);
    console.log('');
  }
} else if (grid) {
  const hours = parseHours(argv);
  const jobs: PaceJob[] = grid.players.flatMap((player) => grid.seeds.map((seed) => ({ kind: 'grid', player, seed, hours, tithe: grid.tithe }) as const));
  const rows = (await runInWorkers(jobs, grid.workers, overrides, jobLabel)) as GridRow[];
  const patched = overrides.map((o) => `${o.path}=${JSON.stringify(o.value)}`).join(' · ');
  console.log(`Pace grid · ${hours}h · tithe ${grid.tithe} · ${patched === '' ? 'TUNING as committed' : `overrides ${patched}`}`);
  console.log('');
  for (const line of formatGrid(rows, MILESTONES)) console.log(line);
} else {
  const { player, tithe } = parseRun(argv);
  const report = runPlayer({ player, seed: parseSeed(argv), hours: parseHours(argv), tithe });
  for (const line of formatReport(report, paceFlags(report, PLAYER_CHECKS[player]))) console.log(line);
}
