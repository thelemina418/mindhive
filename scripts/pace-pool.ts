// Runs pace jobs across worker processes (#144), each forked with the same
// overrides, handing each idle worker the next job. Progress goes to stderr,
// so stdout holds only the report.
import { fork, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { JobResult, PaceJob } from '../src/pace/job';
import type { Override } from '../src/pace/overrides';

const WORKER = fileURLToPath(new URL('./pace-worker.ts', import.meta.url));

type Reply = { ready: true } | { id: number; result: JobResult } | { id: number; error: string };

/** Each job's result, in the jobs' order. `label` names a job in the progress lines. */
export function runInWorkers(jobs: readonly PaceJob[], workers: number, overrides: readonly Override[], label: (job: PaceJob) => string): Promise<JobResult[]> {
  const results: JobResult[] = [];
  const started = Date.now();
  let next = 0;
  let done = 0;
  return new Promise((resolve, reject) => {
    const children: ChildProcess[] = [];
    const fail = (e: Error) => {
      for (const c of children) c.kill();
      reject(e);
    };
    const give = (child: ChildProcess) => {
      if (next >= jobs.length) return void child.disconnect();
      const id = next++;
      child.send({ id, job: jobs[id] });
    };
    for (let i = 0; i < Math.min(workers, jobs.length); i++) {
      // tsx loads the worker's TypeScript, whatever the parent runs under (tsx, or vitest).
      const child = fork(WORKER, [JSON.stringify(overrides)], { execArgv: ['--import', 'tsx'] });
      children.push(child);
      child.on('message', (reply: Reply) => {
        if ('ready' in reply) return give(child);
        if ('error' in reply) return fail(new Error(`${label(jobs[reply.id]!)}: ${reply.error}`));
        results[reply.id] = reply.result;
        done++;
        const minutes = ((Date.now() - started) / 60_000).toFixed(1);
        process.stderr.write(`[${done}/${jobs.length}] ${label(jobs[reply.id]!)} · ${minutes} min\n`);
        if (done < jobs.length) return give(child);
        // A worker still connected keeps this process alive.
        for (const c of children) if (c.connected) c.disconnect();
        resolve(results);
      });
      child.on('exit', (code) => {
        if (code !== 0 && done < jobs.length) fail(new Error(`a pace worker exited with code ${code}`));
      });
    }
  });
}
