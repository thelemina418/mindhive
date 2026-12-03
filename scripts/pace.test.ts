import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { budget } from '../src/test-budget';

const run = (...args: string[]) => promisify(execFile)(process.execPath, ['--import', 'tsx', 'scripts/pace.ts', ...args]);

describe('npm run pace’s grid (#144)', () => {
  it('runs seeds × players over several workers, the override in each, prints one table and exits 0', async () => {
    // Ring 1 at 1e12 resistance: ☿ is unsealed late or not at all in 6h, so it is flagged past its 3–5h on every row.
    const { stdout, stderr } = await run('--hours', '6', '--seeds', '1,4', '--players', 'plain,searching', '--workers', '2', '--override', 'resistance.Nigredo.rings.0=1e12');
    const lines = stdout.trimEnd().split('\n');
    expect(lines[0]).toBe('Pace grid · 6h · tithe Light · overrides resistance.Nigredo.rings.0=1000000000000');
    const rows = lines.filter((l) => /^\| (plain|searching) /.test(l));
    expect(rows.map((l) => l.split('|').slice(1, 3).map((c) => c.trim()))).toEqual([
      ['plain', '1'],
      ['plain', '4'],
      ['searching', '1'],
      ['searching', '4'],
    ]);
    const cells = (l: string) => l.split('|').map((c) => c.trim());
    const mercury = cells(lines.find((l) => l.startsWith('| player'))!).indexOf('☿ unsealed 3–5h');
    expect(mercury).toBeGreaterThan(0);
    for (const row of rows) expect(cells(row)[mercury]).toMatch(/✗$/);
    expect(stderr).toContain('[4/4]');
  }, budget(60_000));

  it('fails on an unknown override path, naming it', async () => {
    await expect(run('--hours', '1', '--seeds', '1', '--override', 'resistance.Nigredo.sanctums.Pluto=3')).rejects.toThrow(/resistance\.Nigredo\.sanctums\.Pluto: no such TUNING path/);
  }, budget(30_000));
});
