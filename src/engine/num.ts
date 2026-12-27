import Decimal, { type DecimalSource } from 'break_eternity.js';

/**
 * The single gateway to break_eternity.js (ADR-0003). Every economy value is a
 * `Num`; nothing else in the codebase imports break_eternity directly.
 */
export type Num = Decimal;

/** Anything that can become a `Num`: a number, a string such as `'1e400'`, or a `Num`. */
export type NumLike = DecimalSource;

export function D(x: NumLike): Num {
  return new Decimal(x);
}

export const ZERO: Num = D(0);
export const ONE: Num = D(1);

export const add = (a: NumLike, b: NumLike): Num => D(a).add(b);
export const sub = (a: NumLike, b: NumLike): Num => D(a).sub(b);
export const mul = (a: NumLike, b: NumLike): Num => D(a).mul(b);
export const div = (a: NumLike, b: NumLike): Num => D(a).div(b);
export const pow = (a: NumLike, b: NumLike): Num => D(a).pow(b);
export const log10 = (a: NumLike): Num => D(a).log10();
/** Rounded down to a whole number. */
export const floor = (a: NumLike): Num => D(a).floor();

/** A `Num` as a plain number, for shares and display; Infinity past the float range. */
export const toNumber = (a: NumLike): number => D(a).toNumber();

export const lt = (a: NumLike, b: NumLike): boolean => D(a).lt(b);
export const lte = (a: NumLike, b: NumLike): boolean => D(a).lte(b);
export const gt = (a: NumLike, b: NumLike): boolean => D(a).gt(b);
export const gte = (a: NumLike, b: NumLike): boolean => D(a).gte(b);
export const eq = (a: NumLike, b: NumLike): boolean => D(a).eq(b);
export const max = (a: NumLike, b: NumLike): Num => Decimal.max(a, b);
export const min = (a: NumLike, b: NumLike): Num => Decimal.min(a, b);

/** True when `x` is a `Num`. */
export const isNum = (x: unknown): x is Num => x instanceof Decimal;

/**
 * A `Num` as its exact components `[sign, layer, mag]`, for saving. Unlike a
 * string, the components round-trip with no loss at any magnitude.
 */
export type NumParts = readonly [sign: number, layer: number, mag: number];

export const toParts = (d: Num): NumParts => [d.sign, d.layer, d.mag];

/** Rebuilds a `Num` from `toParts`, or returns null if `x` is not a valid triple. */
export function fromParts(x: unknown): Num | null {
  if (!Array.isArray(x) || x.length !== 3) return null;
  if (!x.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  return Decimal.fromComponents_noNormalize(x[0], x[1], x[2]);
}

const THIN = ' ';
const SCI_FROM = 1e6;

function plain(n: number): string {
  return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, THIN);
}

/** The largest float. Below it a value is shown directly; past it, by its exponent. */
const FLOAT_MAX = new Decimal(Number.MAX_VALUE);

/**
 * Mantissa truncated (never rounded up) to two decimals, trailing zeros
 * trimmed. The small slack absorbs float error from pow/log, so that a value
 * computed as 1.1999999999 still reads 1.2.
 */
function mantissa(m: number): string {
  const cents = Math.floor(m * 100 + 1e-6);
  return String(cents / 100);
}

/** Formats a value below FLOAT_MAX. */
function body(d: Num): string {
  if (d.lt(SCI_FROM)) return plain(d.toNumber());
  return `${mantissa(d.mantissa)}e${d.exponent}`;
}

/**
 * Display formatter for every economy value.
 * - below 1e6: plain digits grouped by thin spaces (`12 480`)
 * - up to e308: `1.23e45`
 * - beyond: one `e` per exponent taken, then the exponent (`e1.2e308`, `ee1e12`)
 */
export function fmt(d: Num): string {
  if (d.lt(0)) return '-' + fmt(d.neg());
  let prefix = '';
  let v = d;
  while (v.gte(FLOAT_MAX)) {
    v = v.log10();
    prefix += 'e';
  }
  return prefix + body(v);
}

/**
 * A total that ticks in one place, as the top strip's honey does: `fmt`, but a
 * mantissa keeps both its decimals (`6.20e7`), so no tick makes it shorter
 * and moves what stands after it.
 */
export function fmtSteady(d: Num): string {
  return fmt(d).replace(/^(e*)(\d)(?:\.(\d+))?(?=e)/, (_, e: string, whole: string, part = '') => `${e}${whole}.${part.padEnd(2, '0')}`);
}

/** A total against the gate it fills, `410 / 615` (spec 14, gates show progress). */
export const fmtProgress = (paid: Num, threshold: NumLike): string => `${fmt(paid)} / ${fmt(D(threshold))}`;

/**
 * Display formatter for a rate per second: one decimal place, truncated like
 * fmt's mantissa (with the same slack for float error), so `2.0` and `1.4`.
 * From 1e6 it is `fmt`. Negative rates do not occur.
 */
export function fmtRate(d: Num): string {
  if (d.gte(SCI_FROM)) return fmt(d);
  const tenths = Math.floor(d.toNumber() * 10 + 1e-6);
  return `${plain(Math.floor(tenths / 10))}.${tenths % 10}`;
}

/**
 * A rate per second to the tenth, truncated, with no `.0` (`6.8/s`, `21/s`),
 * thousands grouped like `fmt` (`1 927.5/s`); under a tenth, to the hundredth
 * (`0.07/s`); from 1e6, as `fmt` writes it.
 */
export function perSecond(n: number): string {
  if (n > 0 && n < 0.1) return `${(Math.floor(n * 100 + 1e-6) / 100).toFixed(2)}/s`;
  if (n >= 1e6) return `${fmt(D(n))}/s`;
  const tenths = Math.floor(n * 10 + 1e-6);
  return `${fmt(D(Math.floor(tenths / 10)))}${tenths % 10 === 0 ? '' : `.${tenths % 10}`}/s`;
}
