/**
 * The save's number encoding: every `Num` in a saved state is written as
 * `{ "$num": [sign, layer, mag] }` and read back, so the JSON stays plain.
 */
import { fromParts, isNum, toParts, ZERO } from '../engine/num';
import { isPlain } from './shape';

const NUM_TAG = '$num';

/** A save that cannot be parsed, migrated or shape-checked. */
export class Unreadable extends Error {}

/** Plain JSON with every `Num` replaced by its tagged components. */
export function encode(value: unknown): unknown {
  if (isNum(value)) return { [NUM_TAG]: toParts(value) };
  if (Array.isArray(value)) return value.map(encode);
  if (isPlain(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]));
  return value;
}

/** Undoes `encode`, throwing Unreadable on a malformed tagged number. */
export function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (isPlain(value)) {
    if (NUM_TAG in value) {
      const n = fromParts(value[NUM_TAG]);
      if (n === null) throw new Unreadable('corrupt number');
      return n;
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
  }
  return value;
}

/** A tagged number's value, or zero for anything else (the shape check rejects what matters). */
export const numOf = (x: unknown) => (isPlain(x) && NUM_TAG in x ? (fromParts(x[NUM_TAG]) ?? ZERO) : ZERO);
