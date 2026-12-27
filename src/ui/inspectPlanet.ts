/**
 * A planet's card in the Inspector (spec 07, The Inspector; #382), in the
 * cells' grammar (`inspect.ts`): its name and level as the heading, what it
 * means under it (the player's own line, or what it suits), its credited hours against the next level's as the lead, and the
 * building its levels are free on (spec 09, Buildings, Free levels), where the
 * hive may raise it: none is named before the shell that brings it.
 */
import { buildingOf, buildingsHere, planetReadout, type GameState, type Planet } from '../engine/engine';
import type { Readout } from './inspect';
import { meaning } from './PlanetChoice';
import { capitalise } from './words';

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/** `Sun` · `level 3`, under it `your main work, whatever feeds the rest`; `To level 4` · `7 / 10 h`. */
export function planetInspection(state: GameState, planet: Planet): Readout {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const building = buildingsHere(state).find((k) => k === buildingOf(planet)) ?? null;
  const need = p.hours + p.toNext;
  return {
    title: planet,
    note: `level ${p.level}`,
    under: [meaning(state, planet)],
    lead: { label: `To level ${p.level + 1}`, beside: null, value: `${hours(p.hours)} / ${hours(need)} h`, fill: need > 0 ? Math.max(0, Math.min(1, p.hours / need)) : 0 },
    facts: building === null || p.level === 0 ? [] : [{ label: 'Free levels', value: `${capitalise(building)} + ${p.level}` }],
    more: null,
  };
}
