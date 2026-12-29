/** The panel's amounts as written: rates and gains to three significant figures, and past a thousand as `fmt` writes them. Pure. */
import { D, fmt } from '../engine/num';

const at = (n: number, p: number): string => (n >= 1000 ? fmt(D(n)) : String(Number(n.toPrecision(p))));

/** An amount: `4.27`, `0.933`, `1 204`, `1.23e6`. */
export const figure = (n: number): string => at(n, 3);

/** `now` and `next` to three significant figures, or more where three would write them alike. */
export function figures(now: number, next: number): [string, string] {
  let p = 3;
  while (p < 6 && now !== next && at(now, p) === at(next, p)) p++;
  return [at(now, p), at(next, p)];
}

/** An amount gained or lost, signed: `+0.83`, `−0.3`, `+0`. */
export const signed = (n: number): string => `${n < 0 ? '−' : '+'}${figure(Math.abs(n) < 1e-9 ? 0 : Math.abs(n))}`;
