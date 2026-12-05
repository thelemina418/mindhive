/**
 * Spec 19's refund (#210, ADR 0015): a save from before spec 19 bought sign
 * levels that now act by modality, and decan levels that no longer exist
 * (decans are found, not bought). On load every sign and decan level is
 * cleared and the honey they cost is credited back to the hive's honey.
 *
 * The costs are the ones those saves paid, frozen here so that a later
 * re-derivation of the sign costs (#192) does not change what is refunded.
 */
import { add, D, ZERO, type Num } from '../engine/num';
import { encode, numOf } from './codec';
import { isPlain, type Plain } from './shape';
import type { SaveBlob } from './migrations';

/** A sign's first level's cost before spec 19; each next level cost ×SIGN_GROWTH. */
const SIGN_BASE: Readonly<Record<string, number>> = {
  Leo: 50, Cancer: 80, Gemini: 2000, Virgo: 3500, Taurus: 6000, Libra: 9000,
  Aries: 60_000, Scorpio: 90_000, Sagittarius: 120_000, Pisces: 180_000, Capricorn: 250_000, Aquarius: 360_000,
};
const SIGN_GROWTH = 1.6;

/** A decan's first level cost 100 × its sign's base, ×2 for II and ×4 for III; each next level ×DECAN_GROWTH. */
const DECAN_SHARE: Readonly<Record<string, number>> = { I: 100, II: 200, III: 400 };
const DECAN_GROWTH = 1.8;

/** The honey levels 0 to `level` − 1 cost: base × (growth^level − 1) / (growth − 1). */
const spent = (base: number, growth: number, level: unknown): Num =>
  typeof level === 'number' && Number.isInteger(level) && level > 0 ? D(base).mul(D(growth).pow(level).sub(1)).div(growth - 1) : ZERO;

/** A decan's first level's cost, or 0 for a name no decan had. */
const decanBase = (decan: string): number => {
  const [sign, numeral] = decan.split(' ');
  return (SIGN_BASE[sign ?? ''] ?? 0) * (DECAN_SHARE[numeral ?? ''] ?? 0);
};

/** What `levels` cost, each priced by `base`, growing by `growth`. */
const total = (levels: unknown, base: (name: string) => number, growth: number): Num =>
  isPlain(levels) ? Object.entries(levels).reduce<Num>((sum, [name, level]) => add(sum, spent(base(name), growth, level)), ZERO) : ZERO;

/** v32: a v31 state with no sign or decan levels, and the honey they cost added to its honey. */
export function refundZodiac(blob: SaveBlob): SaveBlob {
  if (!isPlain(blob.state)) return { ...blob, version: 32 };
  const { decans, zodiac, honey, ...rest } = blob.state as Plain;
  const refund = add(total(zodiac, (s) => SIGN_BASE[s] ?? 0, SIGN_GROWTH), total(decans, decanBase, DECAN_GROWTH));
  return { ...blob, version: 32, state: { ...rest, zodiac: {}, honey: refund.eq(0) ? honey : encode(add(numOf(honey), refund)) } };
}
