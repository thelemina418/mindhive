/**
 * The kit (spec 06, Between shells: The kit; GLOSSARY.md, Kit): the
 * buildings the next attempt brings, set on the Tree in any tending as an
 * ordered list of kinds, paid from the next attempt's starting propolis
 * (the base and the planets'; never the propolis bought, which the swarm
 * clears). On arrival each stands at once on a free held cell beside the
 * Heart, nearest first in the kit's order, at level 1, or 2 under Temenos;
 * any the cells beside the Heart can't take are marked as sites on the
 * nearest free cells of the next ring. It carries from one attempt to the
 * next until changed; a kit that costs more than the next attempt starts
 * with is cut from its end. Pure.
 */
import { depthOf, HEART } from './map';
import { shellOf } from './shells';
import { copyPrice, kindsHeld, priceOfCopy, topLevel } from './buildings';
import { optionsHeld } from './options';
import { open } from './placement';
import { byKey } from './front';
import { TUNING } from './tuning';
import { BUILDING_KINDS, type BuildingKind, type BuildingLevels, type Buildings, type GameState } from './state';

/** The most entries a kit holds: more than any attempt's propolis reaches. */
export const KIT_MOST = 12;

/** The propolis an attempt starts with: the base and the planets', never the propolis bought. */
export const startingPropolis = (state: Pick<GameState, 'planetTime'>): number => TUNING.propolis + optionsHeld(state).propolis;

/** The kinds a kit may hold: the base four (the chandlery among them, though it lands only on a shell that sends husks) and each the planets grant. */
export const kitKinds = (state: Pick<GameState, 'planetTime'>): BuildingKind[] => {
  const granted = optionsHeld(state).kinds;
  return BUILDING_KINDS.filter((k) => k !== 'nectary' || granted.includes(k));
};

/** The propolis `kinds` cost, each a further copy of the kinds before it (spec 04, Late buildings). */
export const kitCost = (kinds: readonly BuildingKind[]): number => kinds.reduce((n, k, i) => n + priceOfCopy(k, kinds.slice(0, i).filter((x) => x === k).length), 0);

/** Whether `kinds` may be the kit now: kinds a kit may hold, no more than `KIT_MOST`, costing no more than an attempt starts with, and not the kit already. */
export const maySetKit = (state: GameState, kinds: readonly BuildingKind[]): boolean =>
  Array.isArray(kinds) &&
  kinds.length <= KIT_MOST &&
  kinds.every((k) => kitKinds(state).includes(k)) &&
  kitCost(kinds) <= startingPropolis(state) &&
  (kinds.length !== state.kit.length || kinds.some((k, i) => k !== state.kit[i]));

/** `state` with `kinds` as its kit. */
export const setKit = (state: GameState, kinds: readonly BuildingKind[]): GameState => (maySetKit(state, kinds) ? { ...state, kit: [...kinds] } : state);

/** What of `kit` lands on the attempt `state` begins: the kinds held there (a chandlery only where she sends husks), cut from the end to the propolis it starts with. */
export function kitLanding(state: Pick<GameState, 'planetTime' | 'ladder' | 'map'>, kit: readonly BuildingKind[]): BuildingKind[] {
  const held = kindsHeld(state);
  const kinds = kit.filter((k) => held.includes(k));
  while (kitCost(kinds) > startingPropolis(state)) kinds.pop();
  return kinds;
}

/**
 * The kit landed on `state`, an attempt just begun: each kind of
 * `kitLanding` on a free held cell beside the Heart, then on Regnum's held
 * cells of the next ring (spec 06, Virtues), nearest first (then by key),
 * standing; the rest sites on the next ring's free cells, nearest first; each at level 1, or 2 (its top at most) when the Queen holds
 * Temenos, and holding what its copy costs.
 */
export function landKit(state: GameState, kit: readonly BuildingKind[]): Pick<GameState, 'buildings' | 'sites' | 'buildingLevels' | 'propolisHeld'> {
  const shell = shellOf(state);
  const ring = (depth: number) =>
    Object.keys(state.map.cells)
      .filter((k) => k !== HEART && depthOf(shell, k) === depth)
      .sort(byKey);
  const buildings: Record<string, BuildingKind> = { ...state.buildings };
  const sites: Record<string, BuildingKind> = { ...state.sites };
  const buildingLevels: Record<string, BuildingLevels[string]> = { ...state.buildingLevels };
  const propolisHeld: Record<string, number> = { ...state.propolisHeld };
  const beside = ring(1);
  const next = ring(2);
  for (const kind of kitLanding(state, kit)) {
    const here = { ...state, buildings: buildings as Buildings, sites: sites as Buildings };
    const standing = [...beside, ...next].find((k) => state.map.cells[k]!.side === 'hive' && open(here, kind, k));
    const key = standing ?? next.find((k) => open(here, kind, k));
    if (key === undefined) continue;
    propolisHeld[key] = copyPrice(here, kind);
    if (standing !== undefined) buildings[key] = kind;
    else sites[key] = kind;
    const level = Math.min(topLevel(kind), state.queen.temenos > 0 ? 2 : 1);
    if (level > 1) buildingLevels[key] = { level, work: 0 };
  }
  return { buildings, sites, buildingLevels, propolisHeld };
}

/** The kit as the Tree reads it: each kind in order and whether it lands on the next attempt (`kitLanding`, on the scouted shell where one is), and its propolis of what an attempt starts with (`2 of 3`). */
export function kitReadout(state: GameState, next: Pick<GameState, 'planetTime' | 'ladder' | 'map'> = state): { readonly kinds: readonly { readonly kind: BuildingKind; readonly lands: boolean }[]; readonly propolis: string } {
  const landing = kitLanding(next, state.kit);
  let left = [...landing];
  const kinds = state.kit.map((kind) => {
    const i = left.indexOf(kind);
    if (i >= 0) left = [...left.slice(0, i), ...left.slice(i + 1)];
    return { kind, lands: i >= 0 };
  });
  return { kinds, propolis: `${kitCost(state.kit)} of ${startingPropolis(state)}` };
}
