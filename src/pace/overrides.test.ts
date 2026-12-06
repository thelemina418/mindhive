import { describe, expect, it } from 'vitest';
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
