import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyOverrides, parseOverrides } from './overrides';

describe('parseOverrides', () => {
  it('reads every --override <path>=<value>, either form, its value as JSON', () => {
    expect(parseOverrides(['--hours', '40', '--override', 'pushBack.base=0.02', '--override=strike.shares=[0.5,0.3,0.2]'])).toEqual([
      { path: 'pushBack.base', value: 0.02 },
      { path: 'strike.shares', value: [0.5, 0.3, 0.2] },
    ]);
  });

  it('is empty when no override is given', () => {
    expect(parseOverrides(['--seeds', '4'])).toEqual([]);
  });

  it('refuses an override with no = or a value that is not JSON, naming it', () => {
    expect(() => parseOverrides(['--override', 'breather'])).toThrow(/breather/);
    expect(() => parseOverrides(['--override', 'breather=lots'])).toThrow(/breather.*JSON/);
  });
});

describe('applyOverrides', () => {
  const tuning = () => ({ breather: 2, strike: { shares: [0.6, 0.25, 0.15], margin: { inner: 0.1 } }, flag: true });

  it('patches a nested path, a key in a table and an array element', () => {
    const t = tuning();
    applyOverrides(
      [
        { path: 'breather', value: 3 },
        { path: 'strike.margin.inner', value: 0 },
        { path: 'strike.shares.1', value: 0.3 },
      ],
      t,
    );
    expect(t).toEqual({ breather: 3, strike: { shares: [0.6, 0.3, 0.15], margin: { inner: 0 } }, flag: true });
  });

  it('replaces an array or an object whole', () => {
    const t = tuning();
    applyOverrides([{ path: 'strike', value: { shares: [1], margin: {} } }], t);
    expect(t.strike).toEqual({ shares: [1], margin: {} });
  });

  it('refuses an unknown path, naming it, and changes nothing', () => {
    const t = tuning();
    expect(() => applyOverrides([{ path: 'breather', value: 1 }, { path: 'strike.margin.outer', value: 3 }], t)).toThrow(/strike\.margin\.outer/);
    expect(() => applyOverrides([{ path: 'nope.deeper', value: 3 }], t)).toThrow(/nope\.deeper/);
    expect(t).toEqual(tuning());
  });

  it('refuses a value of another JSON type than the current one, naming the path', () => {
    const t = tuning();
    expect(() => applyOverrides([{ path: 'breather', value: '2' }], t)).toThrow(/breather.*number.*string/);
    expect(() => applyOverrides([{ path: 'strike.shares', value: { 0: 1 } }], t)).toThrow(/shares.*array.*object/);
    expect(() => applyOverrides([{ path: 'strike', value: [1] }], t)).toThrow(/strike.*object.*array/);
    expect(() => applyOverrides([{ path: 'flag', value: null }], t)).toThrow(/flag.*boolean.*null/);
    expect(t).toEqual(tuning());
  });
});

describe('the ladder’s TUNING keys (spec 06, Pace runner: `--override` works for every new key)', () => {
  // Every number spec 06 put in TUNING, by path, with a value of its type.
  const LADDER = {
    'ladder.growth.6': 1.25,
    'ladder.holds': [0.4, 0.45, 0.5, 0.6, 0.7, 0.85, 1.1, 1.25, 3.2, 3, 3.8, 4],
    'ladder.numbered.holds': 5,
    'ladder.prices': 1.1,
    'bounty.base': 12,
    'bounty.growth': 2,
    'bounty.repeat': 0.2,
    'reliquary.jelly': 0.2,
    'completion.jelly': 0.25,
    'queen.fecund.price': 6,
    'queen.viaticum.amount': 400,
    'queen.quickening.factor': 1.3,
    'queen.temenos.growth': 3,
    'vows.bounty': 1.25,
    'vows.recovery': 2,
    'vows.brood': 0.5,
  } as const;

  afterEach(() => vi.resetModules());

  it('patches each of them, in a run of its own', async () => {
    vi.resetModules();
    const { TUNING } = await import('../engine/tuning');
    const { applyOverrides: apply } = await import('./overrides');
    apply(Object.entries(LADDER).map(([path, value]) => ({ path, value })));
    expect(TUNING.ladder.growth[6]).toBe(1.25);
    expect(TUNING.ladder.holds).toEqual(LADDER['ladder.holds']);
    expect([TUNING.bounty.repeat, TUNING.reliquary.jelly, TUNING.completion.jelly, TUNING.queen.temenos.growth, TUNING.vows.brood]).toEqual([0.2, 0.2, 0.25, 3, 0.5]);
  });

  it('reach the shells and the ladder’s rules when patched before the engine loads, as `npm run pace` patches them', async () => {
    vi.resetModules();
    const { applyOverrides: apply } = await import('./overrides');
    apply([
      { path: 'ladder.growth.6', value: 1.25 },
      { path: 'ladder.holds.2', value: 2 },
      { path: 'bounty.base', value: 20 },
      { path: 'queen.first', value: 7 },
    ]);
    const { bounty, initialState, queenReadout, shellById } = await import('../engine/engine');
    expect(shellById('gamaliel').holds.base).toBe(34_000);
    expect(shellById('golachab').holds.growth).toBe(1.25);
    expect(bounty(shellById('lilith'), 0, {})).toBe(20);
    expect(queenReadout(initialState()).find((p) => p.power === 'fecund')!.price).toBe(7);
  });
});
