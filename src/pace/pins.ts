/**
 * What each registry pin test runs (#144): its players, seeds, span and the
 * values it records. The pin tests (`registry*.test.ts`) and
 * `npm run pace -- --print-pins` both read these, so the values printed are
 * the values the tests assert, and re-recording a pin is a paste.
 */
import { PACE_SEEDS, type PlayerId } from './args';
import { MILESTONES, PLAYERS } from './registry';
import { runPace, type PaceReport, type ReachedMilestone } from './run';
import { stoneMade } from '../engine/engine';

/** A recorded value as the pin files write it. */
export type PinValue = number | null | readonly PinValue[] | { readonly [key: string]: PinValue };

/** The span of one pinned run: `hours` credited, stopped at the first Stone when `untilStone`. */
export interface PinSpan {
  readonly hours: number;
  readonly untilStone?: true;
}

export interface Pin {
  /** The test file that asserts it, and the describe block its values sit in. */
  readonly file: string;
  readonly describe: string;
  /** With both players, a line per player keyed by seed; with plain only, a line per seed. */
  readonly players: readonly PlayerId[];
  readonly seeds: readonly number[];
  readonly span: PinSpan;
  readonly record: (reached: readonly ReachedMilestone[]) => PinValue;
}

/** The credited minute a milestone was reached at, rounded (credited seconds gather rounding error); null when not reached. */
export const minuteOf = (reached: readonly ReachedMilestone[], id: string): number | null => {
  const hours = reached.find((m) => m.id === id)?.hours;
  return hours === undefined ? null : Math.round(hours * 60);
};

/** The hive a milestone fell in, null when not reached. */
export const hiveOf = (reached: readonly ReachedMilestone[], id: string): number | null => reached.find((m) => m.id === id)?.hive ?? null;

const BOTH: readonly PlayerId[] = ['plain', 'searching'];
const minutes = (ids: readonly string[]) => (reached: readonly ReachedMilestone[]) => ids.map((id) => minuteOf(reached, id));

export const ALBEDO_ARC = ['first-swarm', 'unseal-mars', 'unseal-jupiter', 'reach-saturn-sanctum'] as const;
export const CITRINITAS_ARC = ['unseal-saturn', 'first-spirit', 'abyss-reached', 'abyss-crossed'] as const;
export const RUBEDO_ARC = ['abyss-crossed', 'first-rubedo-hive', 'ring-5-reached', 'stone-black', 'stone-white', 'stone-yellow', 'stone-red', 'the-stone-is-made'] as const;

/**
 * The plain runs the Citrinitas and Rubedo pins share: the runner's 270h,
 * stopped once the first Stone is made (#63), which every seed does by then.
 * Nothing pinned comes after the Stone, and a run is the same up to it
 * however long it was asked to go.
 */
const TO_THE_STONE: PinSpan = { hours: 270, untilStone: true };

export const PINS = {
  /** First conquest, ☿ and ♀ unsealed over 15h (#55 review fixes). */
  reviewFixes: {
    file: 'src/pace/registry.test.ts',
    describe: 'the pace runs recorded for the #55 review fixes',
    players: BOTH,
    seeds: PACE_SEEDS,
    span: { hours: 15 },
    record: minutes(['first-conquest', 'unseal-mercury', 'unseal-venus']),
  },
  /** The tending each player first swarmed at, over 20h (#63). */
  firstSwarm: {
    file: 'src/pace/registry.test.ts',
    describe: 'the First swarm milestone',
    players: BOTH,
    seeds: PACE_SEEDS,
    span: { hours: 20 },
    record: (reached) => minuteOf(reached, 'first-swarm'),
  },
  /** First swarm, ♂, ♃ and the ♄ sanctum over 60h (#75). */
  albedoArc: {
    file: 'src/pace/registry.albedo.test.ts',
    describe: 'the Albedo arc over 60h',
    players: BOTH,
    seeds: PACE_SEEDS,
    span: { hours: 60 },
    record: minutes(ALBEDO_ARC),
  },
  /** ♄ unsealed, First Spirit, the Abyss reached and crossed, and the crossing's hive (#30). */
  citrinitasArc: {
    file: 'src/pace/registry.citrinitas.test.ts',
    describe: 'the Citrinitas arc',
    players: ['plain'],
    seeds: PACE_SEEDS,
    span: TO_THE_STONE,
    record: (reached) => ({ minutes: minutes(CITRINITAS_ARC)(reached), hive: hiveOf(reached, 'abyss-crossed') }),
  },
  /** The Rubedo milestones, minutes and hives (#63). */
  rubedo: {
    file: 'src/pace/registry.citrinitas.test.ts',
    describe: 'the Rubedo milestones with the derived tables',
    players: ['plain'],
    seeds: PACE_SEEDS,
    span: TO_THE_STONE,
    record: (reached) => ({ minutes: minutes(RUBEDO_ARC)(reached), hives: RUBEDO_ARC.map((id) => hiveOf(reached, id)) }),
  },
} as const satisfies Record<string, Pin>;

/** A distinct run some pin needs. */
export interface PinRun extends PinSpan {
  readonly player: PlayerId;
  readonly seed: number;
}

/** One pinned run, in-process: the player's moves alone, at the default rotation and Hour, as the pins were recorded. */
export function runPin({ hours, untilStone, player, seed }: PinRun): PaceReport {
  return runPace({ hours, milestones: MILESTONES, player: PLAYERS[player], seed, ...(untilStone ? { until: stoneMade } : {}) });
}

export const pinRunKey = (r: PinRun): string => `${r.player} ${r.seed} ${r.hours}${r.untilStone ? ' stone' : ''}`;

/** Every distinct run the pins need, each once, so pins sharing a run share it. */
export function pinRuns(pins: readonly Pin[]): PinRun[] {
  const runs = new Map<string, PinRun>();
  for (const pin of pins) {
    for (const player of pin.players) {
      for (const seed of pin.seeds) {
        const run: PinRun = { player, seed, ...pin.span };
        runs.set(pinRunKey(run), runs.get(pinRunKey(run)) ?? run);
      }
    }
  }
  return [...runs.values()];
}

/** A value as the pin files write it: `[1, null]`, `{ minutes: [...], hive: 12 }`. */
function literal(v: PinValue): string {
  if (v === null || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `[${(v as readonly PinValue[]).map(literal).join(', ')}]`;
  return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(', ')} }`;
}

/** A pin's values in its file's shape, under a comment naming the file and describe block, ready to paste over the old. */
export function formatPin(pin: Pin, value: (player: PlayerId, seed: number) => PinValue): string[] {
  const byPlayer = pin.players.length > 1;
  const lines = byPlayer
    ? pin.players.map((p) => `    ${p}: { ${pin.seeds.map((s) => `${s}: ${literal(value(p, s))}`).join(', ')} },`)
    : pin.seeds.map((s) => `    ${s}: ${literal(value(pin.players[0]!, s))},`);
  return [`// ${pin.file} · ${pin.describe}`, ...lines];
}
