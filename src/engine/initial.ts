import { ZERO } from './num';
import { FIRST_SEED, generateHive } from './generate';
import { openingGrimoire, reveal } from './grimoire';
import { NO_VOWS, session, type GameState } from './state';

/**
 * A new game as the host starts it (#85): the first hive laid out from `seed`,
 * with the Opening still to show before the first screen. The host picks a
 * fresh seed; tests use fixed ones.
 */
export const newGame = (seed: number = FIRST_SEED): GameState => ({ ...initialState(seed), openingSeen: false });

/**
 * The first screen of a new game, its first hive laid out from `seed` and the
 * Opening already left (see `newGame`). Tests and the pace runner start here.
 */
export function initialState(seed: number = FIRST_SEED): GameState {
  // Revealed at once: the first screen may already show concepts (a locked qliphah).
  return reveal({
    seed,
    swarms: 0,
    honey: ZERO,
    hiveHoney: ZERO,
    royalJelly: ZERO,
    tide: ZERO,
    hive: generateHive(seed, 0),
    absorbed: {},
    unsealed: [],
    session: session('tending', null),
    credited: 0,
    planetTime: {},
    dignity: {},
    visible: true,
    honesty: null,
    clock: null,
    habits: [],
    habitCount: 0,
    plan: { habit: null, hour: null, length: null },
    report: null,
    history: [],
    banked: null,
    breather: null,
    intentions: {},
    grimoire: openingGrimoire(),
    zodiac: {},
    elements: {},
    queen: {},
    autoBuy: true,
    decans: {},
    revealedDecans: [],
    abyssCrossed: false,
    autoSwarm: { on: false, threshold: null },
    overrun: true,
    mute: false,
    stone: ZERO,
    stonesMade: 0,
    finaleSeen: false,
    openingSeen: true,
    tithe: 'Light',
    bivouac: false,
    heldSinceBivouac: [],
    reattunement: false,
    vows: NO_VOWS,
  });
}
