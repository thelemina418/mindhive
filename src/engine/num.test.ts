import { afterEach, describe, expect, it } from 'vitest';
import { D, add, sub, mul, div, pow, lt, lte, gt, gte, eq, max, min, fmt, fmtRate, fmtSteady, fmtThree, writeNumbers } from './num';

const THIN = ' ';

describe('fmt below 1e6: plain digits, thin-space grouping', () => {
  it('groups thousands with a thin space', () => {
    expect(fmt(D(12480))).toBe(`12${THIN}480`);
  });

  it('shows small values without a separator', () => {
    expect(fmt(D(0))).toBe('0');
    expect(fmt(D(7))).toBe('7');
    expect(fmt(D(999))).toBe('999');
    expect(fmt(D(1000))).toBe(`1${THIN}000`);
  });

  it('drops the fraction rather than rounding up', () => {
    expect(fmt(D(41.99))).toBe('41');
  });

  it('keeps the largest value of the tier as plain digits', () => {
    expect(fmt(D(999999))).toBe(`999${THIN}999`);
    expect(fmt(D(999999.9))).toBe(`999${THIN}999`);
  });
});

describe('fmt from 1e6 up to e308: scientific', () => {
  it('switches to scientific at exactly 1e6', () => {
    expect(fmt(D(1e6))).toBe('1e6');
  });

  it('shows two mantissa decimals', () => {
    expect(fmt(D(1.23e45))).toBe('1.23e45');
  });

  it('truncates the mantissa rather than rounding up', () => {
    expect(fmt(D(9.999e45))).toBe('9.99e45');
  });

  it('trims trailing zeros from the mantissa', () => {
    expect(fmt(D(1.5e7))).toBe('1.5e7');
  });

  it('stays scientific near e308', () => {
    expect(fmt(D(1.79e308))).toBe('1.79e308');
  });
});

describe('fmt beyond e308: exponent-prefixed', () => {
  it('shows a value just past e308 by its exponent', () => {
    // 10^308.3 ≈ 2e308, past the largest float
    expect(fmt(D(10).pow(308.3))).toBe('e308');
  });

  it('groups a plain exponent like any plain number', () => {
    expect(fmt(D(10).pow(12480.5))).toBe(`e12${THIN}480`);
  });

  it('shows a scientific exponent as e1.2e308', () => {
    expect(fmt(D(10).pow(1.2e308))).toBe('e1.2e308');
  });

  it('adds a second e once the exponent itself is past e308', () => {
    // 10^(10^308.3): the exponent is ≈2e308, whose own exponent is 308
    expect(fmt(D(10).pow(D(10).pow(308.3)))).toBe('ee308');
  });

  it('formats the ee tier with a scientific inner exponent', () => {
    // 10^(10^(10^12))
    expect(fmt(D(10).pow(D(10).pow(1e12)))).toBe('ee1e12');
  });
});

describe('fmt sign', () => {
  it('prefixes a minus sign and formats the magnitude', () => {
    expect(fmt(D(-12480.5))).toBe(`-12${THIN}480`);
    expect(fmt(D(-1.23e45))).toBe('-1.23e45');
  });
});

describe('arithmetic and comparison', () => {
  it('accepts numbers, strings and Decimals', () => {
    expect(fmt(add(D('1e6'), 5e5))).toBe('1.5e6');
    expect(fmt(sub(100, D(58)))).toBe('42');
    expect(fmt(mul(3, 4))).toBe('12');
    expect(fmt(div(1, 4))).toBe('0');
    expect(fmt(pow(2, 10))).toBe(`1${THIN}024`);
  });

  it('keeps working past 1e308 instead of becoming Infinity', () => {
    const big = mul(1e300, 1e300);
    expect(fmt(big)).toBe('e600');
    expect(gt(big, Number.MAX_VALUE)).toBe(true);
    expect(fmt(div(big, 1e300))).toBe('1e300');
  });

  it('compares values', () => {
    expect(lt(1, 2)).toBe(true);
    expect(lte(2, 2)).toBe(true);
    expect(gt(1, 2)).toBe(false);
    expect(gte(D('1e400'), D('1e399'))).toBe(true);
    expect(eq(D(5), 5)).toBe(true);
    expect(fmt(max(3, D(7)))).toBe('7');
    expect(fmt(min(3, D(7)))).toBe('3');
  });
});

describe('fmtRate: a rate per second, one decimal place', () => {
  it('shows one decimal place, even for a whole number', () => {
    expect(fmtRate(D(2))).toBe('2.0');
    expect(fmtRate(D(1.4))).toBe('1.4');
    expect(fmtRate(D(0))).toBe('0.0');
  });

  it('reads a float that lands just below a tenth as that tenth, and truncates otherwise', () => {
    expect(fmtRate(D(2).mul(0.7))).toBe('1.4');
    expect(fmtRate(D(0.36))).toBe('0.3');
  });

  it('groups thousands with a thin space like fmt', () => {
    expect(fmtRate(D(12480.25))).toBe('12 480.2');
  });

  it('hands over to fmt from 1e6', () => {
    expect(fmtRate(D(1.23e45))).toBe('1.23e45');
  });
});

describe('fmtSteady', () => {
  it('is fmt with both decimals of a mantissa, so a tick never shortens it', () => {
    for (const [n, reads] of [[999_999, `999${THIN}999`], [1e6, '1.00e6'], [6.2e7, '6.20e7'], [6.19e7, '6.19e7'], ['1e400', 'e400'], [0, '0']] as const) expect(fmtSteady(D(n)), String(n)).toBe(reads);
  });
});

describe('amounts in letters, as the player may have them (#613)', () => {
  afterEach(() => writeNumbers('scientific'));

  it('writes a million to a decillion with their letters, scientific past them, and plain digits as ever', () => {
    writeNumbers('letters');
    const amounts = [[999_999, `999${THIN}999`], [1e6, '1M'], [12_129_999, '12.12M'], [999_999_999, '999.99M'], [1e9, '1B'], [340.13e12, '340.13T'], [9.9999e14, '999.99T'], [1e15, '1Qa'], [12.5e18, '12.5Qi'], [1e21, '1Sx'], [1e24, '1Sp'], [1e27, '1Oc'], [1e30, '1No'], [340.13e33, '340.13Dc'], [1e36, '1e36'], [-2.5e6, '-2.5M'], ['1e1000', `e1${THIN}000`], [D(10).pow(1.2e7), 'e1.2e7']] as const;
    for (const [n, reads] of amounts) expect(fmt(D(n)), String(n)).toBe(reads);
    expect([fmtSteady(D(12e6)), fmtSteady(D(1e36)), fmtRate(D(1.5e9))]).toEqual(['12.00M', '1.00e36', '1.5B']);
    expect([999_999, 1.239e6, 12e6, 123.9e6, 1.2e36].map((n) => fmtThree(D(n)))).toEqual([`999${THIN}999`, '1.23M', '12.0M', '123M', '1.20e36']);
  });
});
