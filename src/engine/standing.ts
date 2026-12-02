/**
 * Disclosure (spec 14): where the game stands, as the screen tells it. The arc
 * named and what the next needs, the royal jelly gates and the next one, what
 * a swarm hardens and what maps the fog. Every answer is derived from state
 * (ADR 0006), never stored. Pure.
 */
import { arcOf, arcRules, inTheAbyss, isMapped, type ArcFacts } from './arc';
import { TUNING, type BuiltArc } from './catalogue';
import { rubedoHive } from './goal';
import { cellsWithin, HIVE_RADIUS, PLANET_SYMBOL, ring, type Hive } from './hive';
import { add, fmt, gte, lt, pow, type Num } from './num';
import { STAGES } from './stone';
import { jellyPaid, type GameState } from './state';

/** The arc after each, and what it needs (progression-map.md); none after Rubedo. */
const NEXT_ARC: Readonly<Record<BuiltArc, { readonly arc: BuiltArc; readonly needs: string } | null>> = {
  Nigredo: { arc: 'Albedo', needs: 'the first swarm' },
  Albedo: { arc: 'Citrinitas', needs: `${PLANET_SYMBOL.Saturn} unsealed` },
  Citrinitas: { arc: 'Rubedo', needs: 'the Abyss crossed' },
  Rubedo: null,
};

/** The arc the game is in, whether this hive is the one it was entered in, and the next arc with what it needs. */
export interface ArcStanding {
  readonly arc: BuiltArc;
  /** Whether this hive is the one the arc was entered in: the crossing, a milestone the screen marks. */
  readonly entered: boolean;
  readonly next: { readonly arc: BuiltArc; readonly needs: string } | null;
}

type Standing = ArcFacts & Pick<GameState, 'hive'>;

/**
 * Whether this hive is the one `arc` was entered in: Albedo's first hive (the
 * first swarm founded it), the hive ♄ fell in (it keeps Albedo's radius), the
 * hive the Abyss fell in (not founded in Rubedo). Nigredo is never entered.
 */
function enteredHere(state: Standing, arc: BuiltArc): boolean {
  switch (arc) {
    case 'Nigredo':
      return false;
    case 'Albedo':
      return state.swarms === 1;
    case 'Citrinitas':
      return state.hive.maxRadius < arcRules('Citrinitas').radius;
    case 'Rubedo':
      return !rubedoHive(state);
  }
}

/** The arc named (spec 14, Disclosure): read from `arcOf`, so it cannot drift from the facts (ADR 0006). */
export function arcStanding(state: Standing): ArcStanding {
  const arc = arcOf(state);
  return { arc, entered: enteredHere(state, arc), next: NEXT_ARC[arc] };
}
