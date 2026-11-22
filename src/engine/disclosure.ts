/**
 * Progressive disclosure (03-cadence.md, "The first screen"): which elements
 * of the screen the game has unlocked. One pure query, so each later rule (the
 * zodiac row when a sign is first affordable, the planet panel when a second
 * planet is unsealed) is one more line here, tested from the state alone.
 *
 * It answers what is unlocked, not what the current mode shows: the flow
 * screen still hides the Goal and `Begin flow`, and the Inspector, which waits
 * on a click (UI state), is gated by the UI.
 */
import { VARIETIES, type Hive, type Planet, type SigilKind, type Variety } from './hive';
import { allowedPlanets } from './levels';
import type { Grimoire } from './grimoire';
import { swarmUnsealed } from './swarm';

/** An element the screen can show, a placeable variety or sigil readout by its name. */
export type Disclosed =
  | 'hive'
  | Variety
  | SigilKind
  | 'qliphah'
  | 'honey'
  | 'jelly'
  | 'goal'
  | 'beginFlow'
  | 'swarm'
  | 'target'
  | 'zodiac'
  | 'planets'
  | 'almanac'
  | 'grimoire';

/** What disclosure is judged from. */
type Judged = {
  readonly hive: Hive;
  readonly planetTime: Readonly<Partial<Record<Planet, number>>>;
  readonly unsealed: readonly Planet[];
  readonly history: readonly unknown[];
  readonly grimoire: Grimoire;
  readonly swarms: number;
};

/** The unlocked elements, in screen order. A fresh game gives exactly the seven of the first screen. */
export function disclosure(state: Judged): readonly Disclosed[] {
  const { hive } = state;
  const placeable = allowedPlanets(state).flatMap((p) => VARIETIES[p]?.slice(0, 1) ?? []);
  // A sigil with any allowance gets its readout; only the ☿ sanctum grants one (the Conduit).
  const sigils = (Object.entries(hive.allowance.sigils) as [SigilKind, number][]).filter(([, n]) => n > 0).map(([k]) => k);
  const qliphah = Object.values(hive.cells).some((c) => c.kind === 'sealed');
  // The Almanac and Grimoire wait for the first ended session.
  const played = state.history.length > 0;
  return [
    'hive',
    ...placeable,
    ...sigils,
    ...(qliphah ? (['qliphah'] as const) : []),
    'honey',
    // The royal jelly readout, from the first swarm on.
    ...(state.swarms >= 1 ? (['jelly'] as const) : []),
    'goal',
    'beginFlow',
    // The Swarm button, once ☿ and ♀ are unsealed (permanent, so it never flickers).
    ...(swarmUnsealed(state.unsealed) ? (['swarm'] as const) : []),
    // The flow screen's Conquest bar, only while a target is set.
    ...(hive.target ? (['target'] as const) : []),
    // The zodiac row, once the Grimoire's Zodiac concept has appeared (the first
    // affordable sign); the appeared set only grows, so the row never flickers.
    ...(state.grimoire.appeared.includes('Zodiac') ? (['zodiac'] as const) : []),
    // The planet panel, once a sanctum has unsealed its planet.
    ...(state.unsealed.length > 0 ? (['planets'] as const) : []),
    ...(played ? (['almanac', 'grimoire'] as const) : []),
  ];
}
