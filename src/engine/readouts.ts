/**
 * Readouts (spec 14, Disclosure): what the screen tells of where the game is
 * and what comes next (what it shows at all is `disclosure.ts`). The arc
 * named and what the next needs, the royal jelly gates and the next one, what
 * a swarm hardens and what maps the fog. Every answer is derived from state
 * (ADR 0006), never stored. Pure.
 */
import { arcOf, arcRules, inTheAbyss, isMapped, type ArcFacts } from './arc';
import { TUNING, type BuiltArc } from './catalogue';
import { rubedoHive } from './goal';
import { cellsWithin, hexOf, HIVE_RADIUS, PLANET_SYMBOL, ring, type Hive } from './hive';
import { D, fmt, lt, type Num } from './num';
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
export interface ArcReadout {
  readonly arc: BuiltArc;
  /** Whether this hive is the one the arc was entered in: the crossing, a milestone the screen marks. */
  readonly entered: boolean;
  readonly next: { readonly arc: BuiltArc; readonly needs: string } | null;
}

/** The facts the arc and fog readouts read. */
type Facts = ArcFacts & Pick<GameState, 'hive'>;

/**
 * Whether this hive is the one `arc` was entered in: Albedo's first hive (the
 * first swarm founded it), the hive ♄ fell in (it keeps Albedo's radius), the
 * hive the Abyss fell in (not founded in Rubedo). Nigredo is never entered.
 */
function enteredHere(state: Facts, arc: BuiltArc): boolean {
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
export function arcReadout(state: Facts): ArcReadout {
  const arc = arcOf(state);
  return { arc, entered: enteredHere(state, arc), next: NEXT_ARC[arc] };
}

/**
 * How much harder a hive's qliphoth are for the swarms behind it: every
 * resistance is generated ×`swarmFactor` per swarm (generate.ts), so
 * ×swarmFactor^swarms in all.
 */
export const swarmHardening = (swarms: number): number => TUNING.conquest.swarmFactor ** swarms;

/** A royal jelly gate: a total of jelly paid in all, and what paying it opens. */
export interface JellyGate {
  readonly threshold: number;
  readonly opens: string;
}

/**
 * Every royal jelly gate, by threshold: the ♄ sanctum mapped (`saturnJelly`),
 * the Supernals mapped (`abyssJelly`), and each of the first Stone's stages
 * that waits for jelly (`TUNING.stone.jelly`).
 */
export const JELLY_GATES: readonly JellyGate[] = [
  { threshold: TUNING.saturnJelly, opens: `the ${PLANET_SYMBOL.Saturn} sanctum mapped` },
  { threshold: TUNING.abyssJelly, opens: 'the Supernals mapped' },
  ...STAGES.flatMap((stage, i) => (TUNING.stone.jelly[i]! > 0 ? [{ threshold: TUNING.stone.jelly[i]!, opens: `the Stone’s ${stage} stage` }] : [])),
].sort((a, b) => a.threshold - b.threshold);

/** The first jelly gate `paid` (jelly paid in all) has not reached, or null once every one is paid. */
export const nextJellyGate = (paid: Num): JellyGate | null => JELLY_GATES.find((g) => lt(paid, g.threshold)) ?? null;

/** The arcs in order, the first whose radius reaches a ring being the one that maps it. */
const ARCS: readonly BuiltArc[] = ['Nigredo', 'Albedo', 'Citrinitas', 'Rubedo'];

/** Which hive first maps an arc's radius: the arc's first, by what founds it. */
const FOUNDED_IN: Readonly<Record<BuiltArc, string>> = {
  Nigredo: 'the first hive',
  Albedo: 'the hive the first swarm founds',
  Citrinitas: `a hive founded once ${PLANET_SYMBOL.Saturn} is unsealed`,
  Rubedo: 'a hive founded once the Abyss is crossed',
};

/** The nearest ring of `hive` under fog: unmapped and not drawn as the Abyss. Null when none is. */
function fogRing(hive: Hive): number | null {
  const rings = cellsWithin(HIVE_RADIUS)
    .filter((c) => !isMapped(hive, c) && !inTheAbyss(hive, c))
    .map(ring);
  return rings.length > 0 ? Math.min(...rings) : null;
}

/** Whether `hive` maps the ♄ sanctum's cell. */
const saturnMapped = (hive: Hive): boolean => !!hive.sanctums.Saturn && isMapped(hive, hexOf(hive.sanctums.Saturn));

/**
 * The fog's one readout (spec 14, the fog says what maps it): what maps its
 * nearest ring. The next hive, where this arc reaches it already (the hive ♄
 * fell in keeps Albedo's radius); otherwise the hive that founds the arc that
 * does. In Albedo, ring 4's ♄ sanctum is mapped sooner, by royal jelly (ADR
 * 0006), so a hive without it names that too, counting the jelly. Null where
 * nothing is under fog. Fogged cells are never inspected one by one.
 */
export function fogReadout(state: Facts & Pick<GameState, 'history'>): string[] | null {
  const n = fogRing(state.hive);
  if (n === null) return null;
  const arc = arcOf(state);
  if (arcRules(arc).radius >= n) return [`Ring ${n} is mapped in the next hive.`];
  const maps = ARCS.find((a) => arcRules(a).radius >= n)!;
  const sanctum =
    arc === 'Albedo' && n === 4 && !saturnMapped(state.hive)
      ? [
          `Its ${PLANET_SYMBOL.Saturn} sanctum is mapped sooner, in a hive founded once ${PLANET_SYMBOL.Mars} and ${PLANET_SYMBOL.Jupiter} are unsealed and ${TUNING.saturnJelly} royal jelly has been paid in all · ${fmt(jellyPaid(state))} / ${fmt(D(TUNING.saturnJelly))}.`,
        ]
      : [];
  return [`Beyond this arc. Ring ${n} is mapped in ${FOUNDED_IN[maps]}.`, ...sanctum];
}
