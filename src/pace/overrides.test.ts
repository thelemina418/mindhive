import { describe, expect, it } from 'vitest';
import { applyOverrides, parseOverrides } from './overrides';

describe('parseOverrides', () => {
  it('reads every --override <path>=<value>, either form, its value as JSON', () => {
    expect(parseOverrides(['--hours', '60', '--override', 'queen.multiplier.base=2', '--override=resistance.Albedo.rings=[1000,50000,30000]'])).toEqual([
      { path: 'queen.multiplier.base', value: 2 },
      { path: 'resistance.Albedo.rings', value: [1000, 50000, 30000] },
    ]);
  });

  it('is empty when no override is given', () => {
    expect(parseOverrides(['--seed', '4'])).toEqual([]);
  });

  it('refuses an override with no = or a value that is not JSON, naming it', () => {
    expect(() => parseOverrides(['--override', 'saturnJelly'])).toThrow(/saturnJelly/);
    expect(() => parseOverrides(['--override', 'saturnJelly=lots'])).toThrow(/saturnJelly.*JSON/);
  });
});

describe('applyOverrides', () => {
  const tuning = () => ({ saturnJelly: 480, resistance: { Albedo: { rings: [1_000, 48_000, 32_000], sanctums: { Mars: 25 } } }, flag: true });

  it('patches a nested path, a key in a resistance table and an array element', () => {
    const t = tuning();
    applyOverrides(
      [
        { path: 'saturnJelly', value: 500 },
        { path: 'resistance.Albedo.sanctums.Mars', value: 30 },
        { path: 'resistance.Albedo.rings.1', value: 50_000 },
      ],
      t,
    );
    expect(t).toEqual({ saturnJelly: 500, resistance: { Albedo: { rings: [1_000, 50_000, 32_000], sanctums: { Mars: 30 } } }, flag: true });
  });

  it('replaces an array or an object whole', () => {
    const t = tuning();
    applyOverrides([{ path: 'resistance.Albedo', value: { rings: [1], sanctums: {} } }], t);
    expect(t.resistance.Albedo).toEqual({ rings: [1], sanctums: {} });
  });

  it('refuses an unknown path, naming it, and changes nothing', () => {
    const t = tuning();
    expect(() => applyOverrides([{ path: 'saturnJelly', value: 1 }, { path: 'resistance.Albedo.sanctums.Venus', value: 3 }], t)).toThrow(/resistance\.Albedo\.sanctums\.Venus/);
    expect(() => applyOverrides([{ path: 'nope.deeper', value: 3 }], t)).toThrow(/nope\.deeper/);
    expect(t).toEqual(tuning());
  });

  it('refuses a value of another JSON type than the current one, naming the path', () => {
    const t = tuning();
    expect(() => applyOverrides([{ path: 'saturnJelly', value: '480' }], t)).toThrow(/saturnJelly.*number.*string/);
    expect(() => applyOverrides([{ path: 'resistance.Albedo.rings', value: { 0: 1 } }], t)).toThrow(/rings.*array.*object/);
    expect(() => applyOverrides([{ path: 'resistance.Albedo', value: [1] }], t)).toThrow(/Albedo.*object.*array/);
    expect(() => applyOverrides([{ path: 'flag', value: null }], t)).toThrow(/flag.*boolean.*null/);
    expect(t).toEqual(tuning());
  });
});
