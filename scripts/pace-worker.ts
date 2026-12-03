// A pace grid worker process (#144), forked by scripts/pace-pool.ts. It
// applies the overrides it was forked with before the engine loads, then
// runs each job the parent sends and sends back its result.
import { applyOverrides, type Override } from '../src/pace/overrides';
import type { PaceJob } from '../src/pace/job';

applyOverrides(JSON.parse(process.argv[2] ?? '[]') as Override[]);
const { runJob } = await import('../src/pace/job');

process.on('message', ({ id, job }: { id: number; job: PaceJob }) => {
  try {
    process.send!({ id, result: runJob(job) });
  } catch (e) {
    process.send!({ id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) });
  }
});
process.send!({ ready: true });
