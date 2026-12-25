/**
 * A planet's card in the Inspector (spec 07, The Inspector; #382), in the
 * cells' grammar (`inspect.ts`): its name and level as the heading, its habit
 * under it, its credited hours against the next level's as the lead, and the
 * building its levels are free on (spec 09, Buildings, Free levels), where the
 * hive may raise it: none is named before the shell that brings it.
 */
import { buildingOf, buildingsHere, habitById, planetReadout, type GameState, type Planet } from '../engine/engine';
import type { Readout } from './inspect';
import { capitalise } from './words';

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/** `Sun` · `level 3`, under it `habit Writing`; `To level 4` · `7 / 10 h`. */
export function planetInspection(state: GameState, planet: Planet): Readout {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const habit = habitById(state, p.habit)?.name;
  const building = buildingsHere(state).find((k) => k === buildingOf(planet)) ?? null;
  const need = p.hours + p.toNext;
  return {
    title: planet,
    note: `level ${p.level}`,
    under: [habit === undefined ? 'no habit' : `habit ${habit}`],
    lead: { label: `To level ${p.level + 1}`, beside: null, value: `${hours(p.hours)} / ${hours(need)} h`, fill: need > 0 ? Math.max(0, Math.min(1, p.hours / need)) : 0 },
    facts: building === null || p.level === 0 ? [] : [{ label: 'Free levels', value: `${capitalise(building)} + ${p.level}` }],
    more: null,
  };
}
