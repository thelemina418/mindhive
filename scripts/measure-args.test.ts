import { describe, expect, it } from 'vitest';
import { parseArgs } from './measure-args';

describe('npm run measure’s arguments (#233)', () => {
  it('records 10 minutes of play at ×30 from seed 5 on Lilith unless told otherwise', () => {
    expect(parseArgs(['--record'])).toEqual({ ok: true, mode: 'record', minutes: 10, speed: 30, seed: 5, shell: 'lilith', standing: null });
  });

  it('reads the minutes, the speed, the seed and the shell, in any order', () => {
    expect(parseArgs(['--seed', '11', '--record', '--speed', '60', '--shell', 'ghagsheblah', '--minutes', '2.5'])).toEqual({ ok: true, mode: 'record', minutes: 2.5, speed: 60, seed: 11, shell: 'ghagsheblah', standing: null });
  });

  it('begins with an armoury standing on --armoury (spec 04)', () => {
    expect(parseArgs(['--record', '--armoury', '--shell', 'ghagsheblah'])).toMatchObject({ ok: true, shell: 'ghagsheblah', standing: 'armoury' });
  });

  it('begins with nurses hatched on --nurse (spec 07)', () => {
    expect(parseArgs(['--record', '--nurse'])).toMatchObject({ ok: true, standing: 'nurse' });
  });

  it('begins with a nectary standing on --nectary (spec 07)', () => {
    expect(parseArgs(['--nectary', '--record'])).toMatchObject({ ok: true, shell: 'lilith', standing: 'nectary' });
  });

  it('watches the layout on --layout (#299)', () => {
    expect(parseArgs(['--layout', '--seed', '7'])).toEqual({ ok: true, mode: 'layout', minutes: 10, speed: 30, seed: 7, shell: 'lilith', standing: null });
  });

  it('refuses two modes', () => {
    expect(parseArgs(['--record', '--layout']).ok).toBe(false);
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
    [['--record', '--shell', 'kether'], '"kether"'],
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
