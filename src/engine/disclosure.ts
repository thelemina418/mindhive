/**
 * Progressive disclosure (03-cadence.md, "The first screen"): which elements
 * of the screen the game has unlocked. One pure query, so each later rule (the
 * Swarm button once ☿ and ♀ are unsealed, the Queen row from the first swarm)
 * is one more line here, tested from the state alone.
 *
 * It answers what is unlocked, not what the current mode shows: the focus
 * screen still hides the Goal and `Begin focus`, and the Inspector, which waits
 * on a click (UI state), is gated by the UI.
 */
import type { Hive, Planet, SigilKind, Variety } from './hive';
import { allowedPlanets, availableVarieties } from './levels';
import type { Grimoire } from './grimoire';
import { swarmUnsealed } from './swarm';
import { abyssDrawn, arcOf, arcRules, fillsStone } from './arc';
import { hasSwarmed, stoneMade } from './progress';

/** An element the screen can show, a placeable variety or sigil readout by its name. */
export type Disclosed =
  | 'hive'
  | Variety
  | SigilKind
  | 'qliphah'
  | 'abyss'
  | 'honey'
  | 'spirit'
  | 'stone'
  | 'multiplicatio'
  | 'jelly'
  | 'goal'
  | 'beginFocus'
  | 'swarm'
  | 'autoSwarm'
  | 'target'
  | 'zodiac'
  | 'decans'
  | 'autoBuy'
  | 'queen'
  | 'vows'
  | 'almanac'
  | 'grimoire';

/** What disclosure is judged from. */
type Judged = {
  readonly hive: Hive;
  readonly planetTime: Readonly<Partial<Record<Planet, number>>>;
  readonly unsealed: readonly Planet[];
  readonly swarms: number;
  readonly history: readonly unknown[];
  readonly grimoire: Grimoire;
  readonly revealedDecans: readonly unknown[];
  readonly abyssCrossed?: boolean;
  readonly stonesMade?: number;
};

/** The unlocked elements, in screen order. A fresh game gives exactly the eight of the first screen. */
export function disclosure(state: Judged): readonly Disclosed[] {
  const { hive } = state;
  const placeable = allowedPlanets(state).flatMap((p) => availableVarieties(state, p));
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
    // The Abyss ring and the Supernals mark, from the moment ♄ is unsealed: whenever the map draws the Abyss.
    ...(abyssDrawn(hive) ? (['abyss'] as const) : []),
    'honey',
    // The Spirit readout, from the first time Spirit forms (the Grimoire's Spirit
    // concept); the appeared set only grows, so it never flickers.
    ...(state.grimoire.appeared.includes('Spirit') ? (['spirit'] as const) : []),
    // The Philosopher's Stone, in an arc that fills it (from the crossing, #52): permanent, so it never flickers.
    ...(fillsStone(state) ? (['stone'] as const) : []),
    // Multiplicatio, from the first Stone made (#54): Stones made only grow, so it never flickers.
    ...(stoneMade(state) ? (['multiplicatio'] as const) : []),
    // The royal jelly readout, from the first swarm on.
    ...(hasSwarmed(state) ? (['jelly'] as const) : []),
    'goal',
    'beginFocus',
    // The Zodiac, from the first screen (spec 10): something to buy from the start.
    'zodiac',
    // Its auto-buy toggle, in an arc that buys the zodiac itself (Citrinitas on).
    ...(arcRules(arcOf(state)).autoBuy ? (['autoBuy'] as const) : []),
    // The Swarm button, once ☿ and ♀ are unsealed (permanent, so it never flickers).
    ...(swarmUnsealed(state.unsealed) ? (['swarm'] as const) : []),
    // The auto-swarm control beside it, in an arc that swarms by itself (from the crossing).
    ...(arcRules(arcOf(state)).autoSwarm ? (['autoSwarm'] as const) : []),
    // The ledger's Conquest entry, only while a target is set.
    ...(hive.target ? (['target'] as const) : []),
    // The decan row, once the first decan is revealed; revealed decans are kept, so it never flickers.
    ...(state.revealedDecans.length > 0 ? (['decans'] as const) : []),
    // The Queen row, from the first swarm on, when there is first jelly to spend.
    ...(hasSwarmed(state) ? (['queen'] as const) : []),
    // The vows, once a hive has conquered every cell it maps (spec 17): their Grimoire entry, which only stays.
    ...(state.grimoire.appeared.includes('Vows') ? (['vows'] as const) : []),
    ...(played ? (['almanac', 'grimoire'] as const) : []),
  ];
}
