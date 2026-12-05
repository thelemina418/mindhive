/**
 * Modality (spec 19, #207, ADR 0015): how a sign acts on qi of its element.
 * Cardinal generates (each glyph tinting that element adds qi of its own),
 * fixed multiplies (that element's qi, once per route), mutable spreads (that
 * element's qi keeps part of its worth after another tint, and is drained
 * less). So the three reward a wide, a deep and a mixed hive. Each effect is
 * linear in the sign's level as it counts in this hive (a rectified sign's
 * more, `rectifiedLevels`), so production stays polynomial in level (ADR 0004).
 * The walk (`walk.ts`) applies them. Pure.
 */
import { TUNING, type Element, type TintElement } from './catalogue';
import type { Sign, SignLevels } from './state';

export type Modality = 'cardinal' | 'fixed' | 'mutable';

/** Each element's sign of each modality (the triplicity), in the order the Zodiac tab shows them: cardinal, fixed, mutable. */
export const TRIPLICITY: Readonly<Record<TintElement, readonly [cardinal: Sign, fixed: Sign, mutable: Sign]>> = {
  Fire: ['Aries', 'Leo', 'Sagittarius'],
  Water: ['Cancer', 'Scorpio', 'Pisces'],
  Air: ['Libra', 'Aquarius', 'Gemini'],
  Earth: ['Capricorn', 'Taurus', 'Virgo'],
};

/** What an element's three signs do to its qi on a walk, each ×1 or +0 with no levels. */
export interface ElementSigns {
  /** The share of a walk's emitted qi each glyph tinting the element adds (cardinal). */
  readonly generates: number;
  /** The factor on the element's qi where a walk first takes its tint (fixed). */
  readonly multiplies: number;
  /** The factor on the element's qi when another tint replaces it, once per walk (mutable). */
  readonly keeps: number;
  /** The share of its drain the element's qi takes (mutable). */
  readonly drained: number;
}

/** The signs' effects on each element's qi: absent where its three signs have no level. */
export type SignEffects = Readonly<Partial<Record<TintElement, ElementSigns>>>;

/** The effects per sign levels, so the same levels give the same object. */
const effects = new WeakMap<SignLevels, SignEffects>();

/** What `levels` (as they count in this hive) do to each element's qi. */
export function signEffects(levels: SignLevels): SignEffects {
  const known = effects.get(levels);
  if (known) return known;
  const { generates, multiplies, keeps, drainLess } = TUNING.zodiac.modality;
  const out: Partial<Record<TintElement, ElementSigns>> = {};
  for (const [element, [cardinal, fixed, mutable]] of Object.entries(TRIPLICITY) as [TintElement, readonly [Sign, Sign, Sign]][]) {
    const [c, f, m] = [levels[cardinal] ?? 0, levels[fixed] ?? 0, levels[mutable] ?? 0];
    if (c + f + m === 0) continue;
    out[element] = { generates: generates * c, multiplies: 1 + multiplies * f, keeps: 1 + keeps * m, drained: 1 / (1 + drainLess * m) };
  }
  effects.set(levels, out);
  return out;
}

/** The effects on qi of `tint`: none for raw qi or Spirit, or an element no sign has a level in. */
export const signsOn = (effects: SignEffects, tint: Element | null): ElementSigns | undefined =>
  tint === null || tint === 'Spirit' ? undefined : effects[tint];
