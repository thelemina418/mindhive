/** Each variety's grant and effect sentence (#162), on the catalogue and derived from TUNING. */
import { describe, expect, it } from 'vitest';
import { availableVarieties, initialState, reveal, levelThreshold, varietyGrant, VARIETIES, type BuiltArc, type GameState, type Planet, type Variety } from './engine';
import { CATALOGUE, TUNING } from './catalogue';
import { REVEALS_BY_HAND, VARIETY_REVEALS } from './grimoire';

/**
 * `planet` at `level` exactly, in `arc`: ♄ unsealed from Citrinitas, the Abyss
 * crossed in Rubedo. A sealed planet has no time, since no habit can be
 * attuned to it.
 */
function at(planet: Planet, level: number, arc: BuiltArc): GameState {
  const late = arc === 'Citrinitas' || arc === 'Rubedo';
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', ...(late ? (['Saturn'] as const) : [])];
  const hours = level === 0 || !(unsealed.includes(planet) || planet === 'Sun' || planet === 'Moon') ? 0 : levelThreshold(level, planet);
  return { ...initialState(), swarms: arc === 'Nigredo' ? 0 : 3, unsealed, abyssCrossed: arc === 'Rubedo', planetTime: { [planet]: hours * 3600 } };
}

const ARCS: readonly BuiltArc[] = ['Nigredo', 'Albedo', 'Citrinitas', 'Rubedo'];
const later = (Object.entries(VARIETIES) as [Planet, readonly Variety[]][]).flatMap(([, vs]) => vs.slice(1));

describe('varietyGrant', () => {
  it('names a first variety’s planet, with no level, from Nigredo', () => {
    expect(varietyGrant('Hermes')).toEqual({ planet: 'Mercury', ordinal: 1, arc: 'Nigredo' });
    expect(varietyGrant('Ares')).toEqual({ planet: 'Mars', ordinal: 1, arc: 'Nigredo' });
  });

  it('gives a second variety the first variety level, a third the second, in the later of its place’s arc and its own', () => {
    expect(varietyGrant('Thoth')).toEqual({ planet: 'Mercury', ordinal: 2, level: TUNING.varietyLevels[0], arc: 'Albedo' });
    // ♄'s come no sooner than Citrinitas, which unsealing ♄ begins.
    expect(varietyGrant('Kronos')).toEqual({ planet: 'Saturn', ordinal: 1, arc: 'Citrinitas' });
    expect(varietyGrant('Shabbathai')).toEqual({ planet: 'Saturn', ordinal: 2, level: TUNING.varietyLevels[0], arc: 'Citrinitas' });
    expect(varietyGrant('Shemesh')).toEqual({ planet: 'Sun', ordinal: 3, level: TUNING.varietyLevels[1], arc: 'Citrinitas' });
    expect(varietyGrant('Kaiwan')).toEqual({ planet: 'Saturn', ordinal: 3, level: TUNING.varietyLevels[1], arc: 'Rubedo' });
    expect(varietyGrant('Enyalios')).toEqual({ planet: 'Mars', ordinal: 2, level: TUNING.varietyLevels[0], arc: 'Rubedo' });
  });

  it.each(later)('agrees with availableVarieties for %s: granted at its level from its arc, never below it or before it', (variety) => {
    const grant = varietyGrant(variety);
    if (grant.ordinal === 1) throw new Error('a later variety has a level');
    const { planet, level, arc } = grant;
    for (const a of ARCS) {
      const from = ARCS.indexOf(a) >= ARCS.indexOf(arc);
      expect(availableVarieties(at(planet, level, a), planet).includes(variety), `${variety} at ${level} in ${a}`).toBe(from);
      expect(availableVarieties(at(planet, level - 1, a), planet).includes(variety), `${variety} at ${level - 1} in ${a}`).toBe(false);
    }
  });
});

describe('the variety table', () => {
  it('writes each variety’s TUNING numbers into its effect sentence', () => {
    expect(Object.fromEntries(Object.entries(CATALOGUE).map(([name, info]) => [name, info.effect]))).toEqual({
      Sol: 'Emits raw qi and multiplies passing qi ×2',
      Shemesh: 'Emits qi; what it sends into the Heart arrives as 🜀 Spirit',
      Helios: 'Shines straight across empty cells to the next glyph or the Heart',
      Luna: 'Fixes 30% of passing qi into Tide',
      Selene: 'Fixes 30% of each route beside it into Tide; no drain beside it in a breather',
      Levanah: 'Fixes 30% of passing qi into Tide; its tint reaches meetings two cells away',
      Hermes: 'Passes qi on without loss',
      Thoth: 'Conducts across one empty cell in a straight line',
      Kokab: 'Its qi carries every tint its route has taken, for meetings',
      Aphrodite: 'Pulls adjacent sources’ qi through its route',
      Ishtar: 'Diverts into a target up to 2 cells away',
      Nogah: 'Links to the six cells two steps away between the straight lines',
      Ares: 'Qi it diverts counts ×2 against resistance',
      Enyalios: 'Diverts down any straight line of empty cells',
      Madim: 'Emits 0.5 qi/s per qliphah beside it',
      Zeus: 'Each route through or beside him: qi ×1.5',
      Marduk: 'Each route within two cells of him: qi ×1.5',
      Tzedek: 'Beside a meeting: the qi leaving him and his neighbours is 🜀 Spirit',
      Kronos: 'Closed on two sides; leaves a crystal where its qi passes',
      Shabbathai: 'Open only along its ring; leaves a crystal where its qi passes',
      Kaiwan: 'Closed toward the Heart; leaves a crystal where its qi passes',
    });
  });
});

describe('the Grimoire’s variety reveals', () => {
  it('are generated for every later variety, and none is written by hand', () => {
    expect(Object.keys(VARIETY_REVEALS).sort()).toEqual([...later].sort());
    expect(Object.keys(REVEALS_BY_HAND).filter((c) => (later as readonly string[]).includes(c))).toEqual([]);
  });

  it.each(later)('reveal %s once it is granted, and not before', (variety) => {
    const grant = varietyGrant(variety);
    if (grant.ordinal === 1) throw new Error('a later variety has a level');
    const { planet, level, arc } = grant;
    expect(reveal(at(planet, level, arc)).grimoire.appeared).toContain(variety);
    expect(reveal(at(planet, level - 1, arc)).grimoire.appeared).not.toContain(variety);
  });
});
