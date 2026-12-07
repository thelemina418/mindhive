import { describe, expect, it } from 'vitest';
import { parseArgs } from './measure-args';

describe('npm run measure’s arguments (#233)', () => {
  it('records 10 minutes of play at ×30 from seed 5 on Lilith unless told otherwise', () => {
    expect(parseArgs(['--record'])).toEqual({ ok: true, mode: 'record', minutes: 10, speed: 30, seed: 5, shell: 'lilith', spur: false });
  });

  it('reads the minutes, the speed, the seed and the shell, in any order', () => {
    expect(parseArgs(['--seed', '11', '--record', '--speed', '60', '--shell', 'ghagsheblah', '--minutes', '2.5'])).toEqual({ ok: true, mode: 'record', minutes: 2.5, speed: 60, seed: 11, shell: 'ghagsheblah', spur: false });
  });

  it('begins with a spur standing on --spur (spec 07)', () => {
    expect(parseArgs(['--record', '--spur', '--shell', 'ghagsheblah'])).toMatchObject({ ok: true, shell: 'ghagsheblah', spur: true });
  });

  it('refuses no mode, naming the usage', () => {
    const r = parseArgs([]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/no mode given.*usage: npm run measure -- --record/s);
  });

  it.each([
    [['--record', '--minutes', '0'], '"0"'],
    [['--record', '--minutes', 'ten'], '"ten"'],
    [['--record', '--speed', '-2'], '"-2"'],
    [['--record', '--seed', '1.5'], '"1.5"'],
    [['--record', '--seed', '-1'], '"-1"'],
    [['--record', '--shell', 'choronzon'], '"choronzon"'],
  ])('refuses the bad number in %j, quoting it', (argv, quoted) => {
    const r = parseArgs(argv);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(quoted);
  });

  it('refuses a flag with no value and an unknown flag', () => {
    for (const argv of [['--record', '--minutes'], ['--record', '--state', 'nigredo'], ['--record', '--record']]) {
      expect(parseArgs(argv).ok, argv.join(' ')).toBe(false);
    }
  });
});
