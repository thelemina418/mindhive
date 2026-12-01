import { FIRST_SEED, TITHES, type Tithe } from '../engine/engine';

/** Default span of credited hours: past the Stone made at about 250h, so the Stone and the start of Multiplicatio show (spec 08, Pace runner). */
export const DEFAULT_HOURS = 270;

/** The raw value of `--name N` or `--name=N`, or undefined when absent. */
function flag(argv: readonly string[], name: string): string | undefined {
  let raw: string | undefined;
  for (const [i, a] of argv.entries()) {
    if (a === `--${name}`) raw = argv[i + 1];
    else if (a.startsWith(`--${name}=`)) raw = a.slice(name.length + 3);
  }
  return raw;
}

/** Reads the span of credited hours from `--hours N` or `--hours=N`. */
export function parseHours(argv: readonly string[]): number {
  const raw = flag(argv, 'hours');
  if (raw === undefined) return DEFAULT_HOURS;
  const hours = Number(raw);
  if (!Number.isFinite(hours) || hours <= 0) throw new Error(`--hours must be a positive number, got "${raw}"`);
  return hours;
}

/** Reads the hive's seed from `--seed N` or `--seed=N`; the first seed by default. */
export function parseSeed(argv: readonly string[]): number {
  const raw = flag(argv, 'seed');
  if (raw === undefined) return FIRST_SEED;
  const seed = Number(raw);
  if (!Number.isInteger(seed)) throw new Error(`--seed must be a whole number, got "${raw}"`);
  return seed;
}

/** The scripted players (#55): plain is binding for the pace targets, searching guards them from arriving early. */
export const PLAYER_IDS = ['plain', 'searching'] as const;
export type PlayerId = (typeof PLAYER_IDS)[number];

/** Reads the scripted player from `--player plain|searching` or `--player=…`; plain by default. */
export function parsePlayer(argv: readonly string[]): PlayerId {
  const raw = flag(argv, 'player');
  if (raw === undefined) return 'plain';
  const player = PLAYER_IDS.find((p) => p === raw);
  if (!player) throw new Error(`--player must be plain or searching, got "${raw}"`);
  return player;
}

/** Reads the tithe the run plays at from `--tithe light|even|heavy` or `--tithe=…`, any case; Light by default. */
export function parseTithe(argv: readonly string[]): Tithe {
  const raw = flag(argv, 'tithe');
  if (raw === undefined) return 'Light';
  const tithe = TITHES.find((t) => t.toLowerCase() === raw.toLowerCase());
  if (!tithe) throw new Error(`--tithe must be light, even or heavy, got "${raw}"`);
  return tithe;
}

/**
 * Reads the player and the tithe together. The plain player tithes Light,
 * the tithe the tables are derived at (ADR 0005), so a plain run at any other
 * is refused; the searching player may be run at any, to report what the
 * other tithes do to the pace.
 */
export function parseRun(argv: readonly string[]): { readonly player: PlayerId; readonly tithe: Tithe } {
  const player = parsePlayer(argv);
  const tithe = parseTithe(argv);
  if (player === 'plain' && tithe !== 'Light') throw new Error(`the plain player tithes Light, the tithe the tables are derived at (ADR 0005); run --player searching at ${tithe.toLowerCase()}`);
  return { player, tithe };
}
