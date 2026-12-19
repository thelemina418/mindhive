/**
 * A planet's card in the Inspector (spec 07, The Inspector; #382), in the
 * cells' grammar (`inspect.ts`): its name and level as the heading, its habit
 * under it, its credited hours against the next level's as the lead, then its
 * blessing and its next grant, and as the second line what its levels have
 * granted: allowance, kinds and caste.
 */
import { gather, grantName, habitById, isAllowance, planetReadout, TUNING, type GameState, type Planet } from '../engine/engine';
import { levelList } from './format';
import { readoutLines, type Readout, type Row } from './inspect';

/** A factor to two decimal places at most: `1.5`, `2.25`, `3.38`. */
const times = (x: number): string => String(Math.round(x * 100) / 100);

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/**
 * `Sun` · `level 3`, under it `habit Writing`; `To level 4` · `7 / 10 h`;
 * `Blessing harvest ×1.09`, `Next level 6 · allowance +1`; `Granted` ·
 * `allowance +1 from level 3`, and a kind as `nectary from level 2`.
 */
export function planetInspection(state: GameState, planet: Planet): Readout {
  const p = planetReadout(state).find((r) => r.planet === planet)!;
  const habit = habitById(state, p.habit)?.name;
  const { allowance } = gather(p.granted);
  const held = TUNING.options.filter((o) => o.planet === planet && o.level <= p.level);
  const from = levelList(held.filter((o) => isAllowance(o.grant)).map((o) => o.level));
  const granted = [...(allowance > 0 ? [`allowance +${allowance} from ${from}`] : []), ...held.flatMap((o) => (isAllowance(o.grant) ? [] : [`${grantName(o.grant)} from level ${o.level}`]))];
  const need = p.hours + p.toNext;
  const facts: Row[] = [
    ...(p.blessing === null ? [] : [{ label: 'Blessing', value: `${p.blessing.effect} ×${times(p.blessing.factor)}` }]),
    ...(p.next ? [{ label: 'Next', value: `level ${p.next.level} · ${grantName(p.next.grant)}` }] : []),
  ];
  return {
    title: planet,
    note: `level ${p.level}`,
    under: [habit === undefined ? 'no habit' : `habit ${habit}`],
    lead: { label: `To level ${p.level + 1}`, beside: null, value: `${hours(p.hours)} / ${hours(need)} h`, fill: need > 0 ? Math.max(0, Math.min(1, p.hours / need)) : 0 },
    facts,
    more: granted.length > 0 ? { label: 'Granted', value: granted.join(' · ') } : null,
  };
}

/** A planet's card as lines (`planetInspection`). */
export const planetLines = (state: GameState, planet: Planet): string[] => readoutLines(planetInspection(state, planet));
