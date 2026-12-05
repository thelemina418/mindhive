/**
 * Named game states for checking layout (#147): one per arc (ADR 0006), and
 * one per mode the side column draws differently (focus, a breather, the
 * bivouac). Each is a state a player could reach, built from the engine's test
 * helpers, so its save loads with no migration. `npm run measure` loads them
 * in a browser, and the tests that hold measured numbers name the fixture
 * those numbers were measured on.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { advanceTo, apply, initialState, type GameState } from '../engine/engine';
import { createSaveStore } from '../save/store';
import { saturnHive } from '../engine/saturn.test-helper';
import { rubedoState } from '../engine/abyss.test-helper';
import { startFocus } from '../engine/focus.test-helper';
import { played } from '../save/store.test-helper';

/** `state` as the save store writes it: the current `SAVE_VERSION`, ready to go under `SAVE_KEY`. */
export const saveText = (state: GameState): string => createSaveStore({ getItem: () => null, setItem: () => {} }).exportText(state);

/** The state in save text, as the save store reads it: null if it cannot be read. */
const loaded = (text: string): GameState | null => createSaveStore({ getItem: () => text, setItem: () => {} }).load();

/**
 * Seed 5's plain player in Citrinitas, as the pace runner left it the first
 * time all seven planets reach a route (its history dropped): crystals laid,
 * Spirit reaching the Heart, Sulphur and ♃ Zeus along the routes. The fullest
 * Citrinitas Heart (#141). Saved since as spec 19's migration loads it (#210):
 * no sign, decan or element levels, the honey they cost refunded.
 */
function citrinitas(): GameState {
  const state = loaded(readFileSync(join(import.meta.dirname, 'citrinitas-heart.save.json'), 'utf8'));
  if (!state) throw new Error('citrinitas-heart.save.json no longer loads');
  return state;
}

/** A wall-clock ms for a fixture to start from: when the breather's session begins, and the clock a state with none is opened at. */
export const FIXTURE_CLOCK = 1_700_000_000_000;
const BEGUN = FIXTURE_CLOCK;

/** The Albedo hive after a 50-minute session, its banked breather taken. */
function breather(): GameState {
  const ended = BEGUN + 50 * 60_000;
  const focused = advanceTo(startFocus(advanceTo(saturnHive(), BEGUN), BEGUN, 50), ended);
  return apply(apply(focused, { type: 'endFocus', at: ended }), { type: 'takeBreather', at: ended });
}

export const FIXTURES: Record<string, () => GameState> = {
  /** The first screen: the first hive, nothing placed. */
  nigredo: () => initialState(),
  /** The third hive, ♂ and ♃ unsealed, with the ♄ sanctum mapped. */
  albedo: saturnHive,
  citrinitas,
  /** A hive founded with the Abyss crossed: radius 5. */
  rubedo: rubedoState,
  /** Fifty minutes of focus under way in the first hive, two habits made. */
  focus: () => played,
  breather,
  /** The Albedo hive swarmed: the bivouac, before the next hive is founded. */
  bivouac: () => apply(saturnHive(), { type: 'swarm', at: BEGUN }),
};
