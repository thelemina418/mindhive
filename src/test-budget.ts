// Time budgets for tests: timeouts and "stays fast" checks. Agents share this
// machine, and under load every test runs slower, so each budget is scaled by
// how busy the machine is when vitest starts. TEST_TIMEOUT_SCALE overrides it.
import { availableParallelism, loadavg } from 'node:os';

function scale(): number {
  const set = Number(process.env.TEST_TIMEOUT_SCALE);
  if (set > 0) return set;
  const busy = loadavg()[0]! / availableParallelism();
  return Math.max(1, Math.min(10, 2 * busy));
}

export const TEST_TIME_SCALE = scale();

/** `ms`, scaled for the machine's load. */
export const budget = (ms: number): number => Math.round(ms * TEST_TIME_SCALE);
