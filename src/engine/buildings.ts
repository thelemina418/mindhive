/**
 * Buildings (spec 04, Buildings): what each kind costs, the allowance, where
 * the hive deploys each kind (`deploySite`, the one rule deployment, the
 * Inspector and the pace runner share), and when the build plan is
 * disclosed. `play` deploys from the plan through `siteOn` and `ready`. Pure.
 */
import { gte, type Num } from './num';
import { HEART, neighbours, type Cell } from './map';
import { fortCovers, hiveFrontOf, pushedOn, spurStrike, strikeOrder, type Aim } from './front';
import { bees } from './hive';
import { shellOf, type Shell } from './shells';
import { byRally } from './rally';
import { allowanceTotal, holdingFactor } from './strength';
import { kindsGranted, pointsByPlanet } from './options';
import { PLANET_SYMBOL } from './planets';
import { TUNING } from './tuning';
import { forbids, vowsNow } from './vows';
import { BUILDING_KINDS, type BuildingKind, type Buildings, type BuildPlan, type ByKind, type GameState, type VowId } from './state';

/** The honey a kind costs to deploy on `shell`: Lilith's × the shell's prices, rounded to whole honey. */
export const price = (shell: Shell, kind: BuildingKind): number => Math.round(TUNING[kind].price * shell.prices);

/** The allowance points a standing building of `kind` costs. */
export const points = (kind: BuildingKind): number => TUNING[kind].points;

/** The kinds granted from the start (spec 04): comb and fort. Every other is a planet's option (spec 07). */
const BASE_KINDS: readonly BuildingKind[] = ['comb', 'fort'];

/** The building kinds the hive holds now, in the plan panel's order: comb and fort, and each the planets have granted. */
export const kindsHeld = (state: Pick<GameState, 'planetTime'>): BuildingKind[] => {
  const granted = kindsGranted(state);
  return BUILDING_KINDS.filter((kind) => BASE_KINDS.includes(kind) || granted.includes(kind));
};

/** The points the standing `buildings` cost in all. */
export const pointsUsed = (buildings: Buildings): number => Object.values(buildings).reduce((n, kind) => n + points(kind), 0);

/** The allowance (spec 04, Buildings; spec 05; spec 07): the points standing buildings cost, and the budget, its base plus the points bought and the planets' points. */
export const allowance = (state: GameState): { used: number; total: number } => ({ used: pointsUsed(state.buildings), total: allowanceTotal(state) });

/** All of a count by kind. */
export const total = (counts: ByKind): number => BUILDING_KINDS.reduce((n, kind) => n + counts[kind], 0);

/** The held cells a building may stand on: no building on them, never the Heart. */
const freeHeld = (cells: Cells, buildings: Buildings): string[] =>
  Object.keys(cells).filter((key) => key !== HEART && cells[key]!.side === 'hive' && buildings[key] === undefined);

type Cells = Readonly<Record<string, Cell>>;

/** A kind's rule for its site: which free held cells it may take (all when absent), ranked best first before the rally tie-break. */
interface Rule {
  readonly may?: (key: string) => boolean;
  readonly by: (a: string, b: string) => number;
}

/** Push back equal but for the float sums' last digits. */
const EVEN = 1e-9;

/** Each kind's rule on `cells` of `shell` with `buildings` standing, the soldiers aimed as `aim` says. */
const RULES: Readonly<Record<BuildingKind, (shell: Shell, cells: Cells, buildings: Buildings, aim: Aim) => Rule>> = {
  // The richest free cell by yield: a deposit when one is free, else plain ground.
  comb: (_shell, cells) => ({ by: (a, b) => cells[b]!.yield - cells[a]!.yield }),
  // A front cell: one no fort covers first, then the hardest pressed.
  fort: (shell, cells, buildings) => {
    const onFront = new Set(hiveFrontOf(shell, cells));
    const pushed = (key: string): number => pushedOn(shell, cells, key);
    const covered = (key: string): number => (fortCovers(shell, buildings, key) ? 1 : 0);
    return {
      may: (key) => onFront.has(key),
      by: (a, b) => covered(a) - covered(b) || (Math.abs(pushed(b) - pushed(a)) > EVEN ? pushed(b) - pushed(a) : 0),
    };
  },
  // A front cell beside the shell cell struck first, by the push and the rally marker; a struck cell a spur already faces goes after every other.
  spur: (shell, cells, buildings, aim) => {
    const order = strikeOrder(shell, cells, buildings, aim);
    const place = new Map(order.map((key, i) => [key, spurStrike(shell, buildings, key) > 1 ? i + order.length : i]));
    const faces = (key: string): number => Math.min(...neighbours(shell, key).map((n) => place.get(n) ?? Infinity));
    return { may: (key) => faces(key) < Infinity, by: (a, b) => faces(a) - faces(b) };
  },
  // Ground between deposits, never one: the cell beside the most held deposits, ties by the richest; beside none, never.
  nectary: (shell, cells) => {
    const beside = (key: string): Cell[] => neighbours(shell, key).flatMap((n) => (cells[n]?.side === 'hive' && cells[n]!.yield > 1 ? [cells[n]!] : []));
    const rich = (key: string): number => beside(key).reduce((n, c) => n + c.yield, 0);
    return { may: (key) => cells[key]!.yield <= 1 && beside(key).length > 0, by: (a, b) => beside(b).length - beside(a).length || rich(b) - rich(a) };
  },
};

/**
 * Where `kind` would deploy on `cells` of `shell` with `buildings` standing: the best
 * free held cell by the kind's rule, ties toward `aim`'s rally marker, then by key; null
 * with none. `play`'s form of `deploySite`.
 */
export function siteOn(shell: Shell, cells: Cells, buildings: Buildings, kind: BuildingKind, aim: Aim): string | null {
  const { may = () => true, by } = RULES[kind](shell, cells, buildings, aim);
  const tie = byRally(aim.rally);
  return (
    freeHeld(cells, buildings)
      .filter(may)
      .sort((a, b) => by(a, b) || tie(a, b))[0] ?? null
  );
}

/** Where the hive would deploy `kind` now (spec 04, Buildings), or null with no site for it. */
export const deploySite = (state: GameState, kind: BuildingKind): string | null =>
  siteOn(shellOf(state), state.map.cells, state.buildings, kind, { push: state.orders.push, rally: state.orders.rally, soldiers: bees(state).soldiers, holding: holdingFactor(state) });

/**
 * The plan's next kind, when the hive can pay its honey on `shell` and its points are
 * free of the allowance's `total`; null while the plan waits on it for
 * either, or is empty. Where it stands is `siteOn`'s to say.
 */
export function ready(shell: Shell, plan: BuildPlan, used: number, total: number, honey: Num, vows: readonly VowId[]): BuildingKind | null {
  const kind = nextKind(plan, vows);
  if (kind === null || used + points(kind) > total || !gte(honey, price(shell, kind))) return null;
  return kind;
}

/** `plan` with its next kind moved on past every kind `vows` forbid (Unwalled's forts), cycling; as it is when every kind is forbidden. */
export function passedOver(plan: BuildPlan, vows: readonly VowId[]): BuildPlan {
  for (let i = 0; i < plan.kinds.length; i++) {
    const next = (plan.next + i) % plan.kinds.length;
    if (!forbids(vows, plan.kinds[next]!)) return next === plan.next ? plan : { ...plan, next };
  }
  return plan;
}

/** The kind the plan deploys next under `vows`, past those they forbid; null when it is empty or every kind is forbidden. */
export function nextKind(plan: BuildPlan, vows: readonly VowId[]): BuildingKind | null {
  const kind = plan.kinds[passedOver(plan, vows).next];
  return kind === undefined || forbids(vows, kind) ? null : kind;
}

/** The plan once its next kind has deployed: on to the kind after it, cycling. */
export const advancePlan = (plan: BuildPlan): BuildPlan => ({ ...plan, next: (plan.next + 1) % plan.kinds.length });

/** Whether the build plan is disclosed (spec 04, Settled): honey reaches the cheapest kind's price, or any building has deployed or stands (Temenos's, from an attempt's first frame). */
export const showsBuildPlan = (state: GameState): boolean =>
  gte(state.honey, Math.min(...BUILDING_KINDS.map((kind) => price(shellOf(state), kind)))) || total(state.hive.deployed) > 0 || Object.keys(state.buildings).length > 0;

/** One kind of the build plan as its panel reads it: `comb · 150 honey · 1 point`, and whether it is next. */
export interface PlanItem {
  readonly kind: BuildingKind;
  readonly price: string;
  readonly points: string;
  readonly next: boolean;
}

/** The build plan readout (spec 04, UI): its kinds in order, each with its price and points, the next marked, and the allowance (`1 of 3`), naming the planets' points (`1 of 5 · ☉ +1 · ☽ +1`, spec 07). */
export function planReadout(state: GameState): { kinds: readonly PlanItem[]; allowance: string } {
  const { used, total: budget } = allowance(state);
  const { next } = passedOver(state.buildPlan, vowsNow(state));
  const kinds = state.buildPlan.kinds.map((kind, i) => ({ kind, price: `${price(shellOf(state), kind)} honey`, points: points(kind) === 1 ? '1 point' : `${points(kind)} points`, next: i === next }));
  const planets = pointsByPlanet(state).map((p) => `${PLANET_SYMBOL[p.planet]} +${p.points}`);
  return { kinds, allowance: [`${used} of ${budget}`, ...planets].join(' · ') };
}
