/**
 * A planet's card in the Inspector (spec 07, The Inspector; #382), in the
 * cells' grammar (`inspect.ts`): its name and level as the heading, its habit
 * under it, its credited hours against the next level's as the lead, then its
 * blessing, its next grant and its talismans, whether Somnium picks its
 * blessing once Somnium is held (spec 06), and as the second line what
 * its levels have granted: propolis, kinds and caste.
 */
import { virtueRank, gather, grantName, habitById, isPropolis, planetReadout, showsWalls, talismanEffect, talismanReadout, talismanRule, TUNING, type GameState, type Planet } from '../engine/engine';
import { levelList } from './format';
import { readoutLines, type Readout, type Row } from './inspect';

/** A factor to two decimal places at most: `1.5`, `2.25`, `3.38`. */
const times = (x: number): string => String(Math.round(x * 100) / 100);

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/**
 * `Sun` · `level 3`, under it `habit Writing`; `To level 4` · `7 / 10 h`;
 * `Blessing harvest ×1.09`, `Next level 6 · propolis +1`; `Granted` ·
 * `propolis +1 from level 3`, and a kind as `nectary from level 2`.
 */
export function planetInspection(state: GameState, planet: Planet): Readout {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const habit = habitById(state, p.habit)?.name;
  const { propolis } = gather(p.granted);
  const held = TUNING.options.filter((o) => o.planet === planet && o.level <= p.level);
  const from = levelList(held.filter((o) => isPropolis(o.grant)).map((o) => o.level));
  const granted = [...(propolis > 0 ? [`propolis +${propolis} from ${from}`] : []), ...held.flatMap((o) => (isPropolis(o.grant) ? [] : [`${grantName(o.grant)} from level ${o.level}`]))];
  const need = p.hours + p.toNext;
  const facts: Row[] = [
    ...(p.blessing === null ? [] : [{ label: 'Blessing', value: `${p.blessing.effect} ×${times(p.blessing.factor)}` }]),
    ...(p.next ? [{ label: 'Next', value: `level ${p.next.level} · ${grantName(p.next.grant)}` }] : []),
  ];
  // Its talismans (spec 07, Talismans): those placed of its points, the level of its next point, and what one does.
  const t = talismanReadout(state).find((r) => r.planet === planet)!;
  const charms: Row = { label: 'Talismans', value: `${t.placed} of ${t.points} placed · next at level ${t.nextAt} · each ${talismanEffect(state, planet)} on its cell and beside it` };
  // The dearer talismans its points reach (#428, #433): each a rule on its area, or a landmark.
  const dearer = ([2, 3] as const).filter((n) => t.points >= n).map((n) => `${n} points: ${talismanRule(planet, n)}`);
  const rules: Row[] = dearer.length === 0 ? [] : [{ label: 'Rules', value: dearer.join(' · ') }];
  // Somnium's pick (spec 06, The spheres' virtues), once it is held: whether this planet's blessing is picked, and what it is in a breather if so.
  const dreams: Row[] =
    virtueRank(state, 'somnium') === 0
      ? []
      : [{ label: 'Somnium', value: state.somnium.includes(planet) ? `picked · in a breather ×${times(1 + TUNING.blessings[planet] * TUNING.somnium * p.level)}, its talismans with it` : 'not picked' }];
  return {
    title: planet,
    note: `level ${p.level}`,
    under: [habit === undefined ? 'no habit' : `habit ${habit}`],
    lead: { label: `To level ${p.level + 1}`, beside: null, value: `${hours(p.hours)} / ${hours(need)} h`, fill: need > 0 ? Math.max(0, Math.min(1, p.hours / need)) : 0 },
    // Not where they would do nothing: ♄'s and ☽'s on a shell that sends no husks (#346).
    facts: [...(t.points > 0 && p.blessing !== null && (planet !== 'Moon' || showsWalls(state)) ? [...facts, charms, ...rules] : facts), ...dreams],
    more: granted.length > 0 ? { label: 'Granted', value: granted.join(' · ') } : null,
  };
}

/** A planet's card as lines (`planetInspection`). */
export const planetLines = (state: GameState, planet: Planet): string[] => readoutLines(planetInspection(state, planet));
