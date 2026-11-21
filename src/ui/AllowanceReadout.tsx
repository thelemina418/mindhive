import { PLANET_SYMBOL, VARIETIES, type Hive, type Planet } from '../engine/engine';

/** How many glyphs of `planet` are on the hive. */
const placed = (hive: Hive, planet: Planet): number =>
  Object.values(hive.contents).filter((c) => c.kind === 'glyph' && c.planet === planet).length;

/** One `☉ Sol · 0 of 1 placed` readout per planet with an allowance. */
export function AllowanceReadout({ hive }: { hive: Hive }) {
  const planets = Object.entries(hive.allowance.planets) as [Planet, number][];
  return (
    <ul class="allowance">
      {planets.map(([planet, allowed]) => (
        <li key={planet} class="readout">
          {`${PLANET_SYMBOL[planet]} ${VARIETIES[planet]?.[0] ?? planet} · ${placed(hive, planet)} of ${allowed} placed`}
        </li>
      ))}
    </ul>
  );
}
