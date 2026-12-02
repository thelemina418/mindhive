/**
 * The Grimoire's engine side (03-cadence.md, Grimoire): which concepts have
 * appeared in play, and which the player has opened. The entries' words live
 * in the UI; here are only the predicates that reveal them. Pure.
 */
import { hexOf, ring, VARIETIES, type Planet } from './hive';
import { isBreather, isSession, type GameState } from './state';
import { TUNING, type PathName } from './catalogue';
import { hiveRates } from './routing';
import { spiritForms } from './meeting';
import { availableVarieties, planetLevel } from './levels';
import { gt, ZERO } from './num';
import { anySignAffordable } from './zodiac';
import { swarmUnsealed } from './swarm';
import { abyssDrawn, arcOf, arcRules } from './arc';
import { fallenShells, fallenSignShells } from './shells';
import { sessionBreather } from './focus';
import { dignityPlanets } from './dignity';

/** A concept the Grimoire can hold: a fixed one, or a planet's variety to come at a variety level (TUNING.varietyLevels). */
export type Concept =
  | 'Opening'
  | 'Heart'
  | 'Qliphoth'
  | 'Element lock'
  | 'Sanctum'
  | 'Conquest'
  | 'Tithe'
  | 'Sun'
  | 'Moon'
  | 'Mercury'
  | 'Venus'
  | 'Conduit'
  | 'Route'
  | 'Tint'
  | 'Paths'
  | 'Tree'
  | 'Samekh'
  | 'Ayin'
  | 'Nun'
  | 'Resh'
  | 'Tzaddi'
  | 'Peh'
  | 'Teth'
  | 'Lamed'
  | 'Yod'
  | 'Kaph'
  | 'Mem'
  | 'Zain'
  | 'Cheth'
  | 'Tide'
  | 'Breather'
  | 'Away time'
  | 'Zodiac'
  | 'Thoth'
  | 'Selene'
  | 'Helios'
  | 'Ishtar'
  | 'Swarm'
  | 'Royal jelly'
  | 'Queen row'
  | 'Bivouac'
  | 'Mars'
  | 'Ares'
  | 'Jupiter'
  | 'Zeus'
  | 'Marduk'
  | 'Tzedek'
  | 'Saturn'
  | 'Kronos'
  | 'Shabbathai'
  | 'Kaiwan'
  | 'Decans'
  | 'Spirit'
  | 'Shemesh'
  | 'Levanah'
  | 'Kokab'
  | 'Nogah'
  | 'Abyss'
  | 'Averse shells'
  | 'Stone'
  | 'Beth'
  | 'Gimel'
  | 'Tav'
  | 'Shin'
  | 'Qoph'
  | 'Aleph'
  | 'Daleth'
  | 'Heh'
  | 'Vav'
  | 'Auto-swarm'
  | 'Multiplicatio'
  | 'Dignity'
  | 'Enyalios'
  | 'Madim'
  | `${Planet} ${number}`;

/** The fixed concepts, in the Grimoire's order; variety-to-come entries follow them. */
export const CONCEPTS = ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Conquest', 'Tithe', 'Sun', 'Moon', 'Mercury', 'Venus', 'Conduit', 'Route', 'Tint', 'Paths', 'Tree', 'Samekh', 'Ayin', 'Nun', 'Resh', 'Tzaddi', 'Peh', 'Teth', 'Lamed', 'Yod', 'Kaph', 'Mem', 'Zain', 'Cheth', 'Beth', 'Gimel', 'Aleph', 'Daleth', 'Heh', 'Vav', 'Tav', 'Shin', 'Qoph', 'Tide', 'Breather', 'Away time', 'Zodiac', 'Thoth', 'Selene', 'Helios', 'Ishtar', 'Swarm', 'Royal jelly', 'Queen row', 'Bivouac', 'Mars', 'Ares', 'Enyalios', 'Madim', 'Jupiter', 'Zeus', 'Marduk', 'Tzedek', 'Saturn', 'Kronos', 'Shabbathai', 'Kaiwan', 'Decans', 'Spirit', 'Shemesh', 'Levanah', 'Kokab', 'Nogah', 'Abyss', 'Averse shells', 'Stone', 'Auto-swarm', 'Multiplicatio', 'Dignity'] as const;

/**
 * The Routes entry's concept (spec 12): titled Routes, kept under the id
 * `Route` that saves already hold. Link to it by this name.
 */
export const ROUTES_ENTRY = 'Route' satisfies Concept;

/** What the save keeps: the concepts that have appeared and those opened, each in the order it happened. */
export interface Grimoire {
  readonly appeared: readonly Concept[];
  readonly seen: readonly Concept[];
}

/** Whether the focus session under way will bank a breather: a timed plan long enough, or an untimed one run long enough. */
const banksBreather = (s: GameState): boolean => {
  const b = sessionBreather(s);
  return b !== null && 'banks' in b;
};

export const openingGrimoire = (): Grimoire => ({ appeared: ['Heart', 'Qliphoth'], seen: [] });

/** One entry as the view lists it. */
export interface GrimoireEntry {
  readonly concept: Concept;
  readonly seen: boolean;
}

/** Where an entry is listed: the fixed concepts in order, then every variety-to-come entry after them. */
const listOrder = (c: Concept): number => {
  const fixed = (CONCEPTS as readonly string[]).indexOf(c);
  return fixed >= 0 ? fixed : CONCEPTS.length;
};

/**
 * The Grimoire's first entry (spec 10, #85): the Opening's words, present and
 * seen from the start of every game, so the save never records it.
 */
const OPENING_ENTRY: GrimoireEntry = { concept: 'Opening', seen: true };

/** The Opening, then the appeared entries in the Grimoire's order, each with whether it has been opened. */
export function grimoireEntries(state: { readonly grimoire: Grimoire }): readonly GrimoireEntry[] {
  const { appeared, seen } = state.grimoire;
  const listed = [...appeared]
    .map((concept, i) => ({ concept, i }))
    .sort((a, b) => listOrder(a.concept) - listOrder(b.concept) || a.i - b.i)
    .map(({ concept }) => ({ concept, seen: seen.includes(concept) }));
  return [OPENING_ENTRY, ...listed];
}

/** Whether any appeared entry is still unopened: the Grimoire entry point's quiet dot. */
export const hasUnseen = (state: { readonly grimoire: Grimoire }): boolean =>
  state.grimoire.appeared.some((c) => !state.grimoire.seen.includes(c));

/** Whether a glyph of `planet` stands on the hive. */
const placed = (state: GameState, planet: Planet) =>
  Object.values(state.hive.contents).some((c) => c.kind === 'glyph' && c.planet === planet);

/**
 * When each fixed concept appears, judged from the state alone. Heart and
 * Qliphoth are there from the first screen.
 */
const PREDICATES: Record<(typeof CONCEPTS)[number], (state: GameState) => boolean> = {
  Heart: () => true,
  Qliphoth: () => true,
  // A locked qliphah within the arc's radius: on the map, so on the first screen of every first hive.
  'Element lock': (s) =>
    Object.entries(s.hive.cells).some(([k, c]) => c.kind === 'sealed' && c.lock !== null && ring(hexOf(k)) <= s.hive.maxRadius),
  // A sanctum within the arc's radius: both ☿ and ♀ lie in ring 2, so every first hive opens with it.
  Sanctum: (s) =>
    Object.entries(s.hive.cells).some(([k, c]) => c.kind === 'sealed' && c.sanctum !== null && ring(hexOf(k)) <= s.hive.maxRadius),
  // The first target set; appeared only grows, so clearing it keeps the entry.
  Conquest: (s) => s.hive.target !== null,
  // The tithe's control shows beside the Conquest bar, so it appears with the first target.
  Tithe: (s) => s.hive.target !== null,
  Sun: (s) => placed(s, 'Sun'),
  Moon: (s) => placed(s, 'Moon'),
  // A sanctum's planet, once unsealed.
  Mercury: (s) => s.unsealed.includes('Mercury'),
  Venus: (s) => s.unsealed.includes('Venus'),
  // The first Conduit allowance; appeared only grows, so a swarm keeps the entry.
  Conduit: (s) => (s.hive.allowance.sigils.Conduit ?? 0) > 0,
  // A source whose qi reaches the Heart; the layout's flow rates are cached per hive.
  Route: (s) => hiveRates(s).routes.some((r) => r.cells !== null),
  // Qi arriving at the Heart with a tint: the last entry of a route's tints.
  Tint: (s) => hiveRates(s).routes.some((r) => !!r.tints?.[r.tints.length - 1]),
  Paths: (s) => hiveRates(s).paths.length > 0,
  // The Tree of Life (spec 12), with Paths: in the same reveal, or in a save where Paths appeared before it.
  Tree: (s) => s.grimoire.appeared.includes('Paths') || hiveRates(s).paths.length > 0,
  // Each path's own entry, revealed when it is first active (spec 08, spec 14); appeared only grows, so it stays.
  Samekh: (s) => pathActive(s, 'Samekh'),
  Ayin: (s) => pathActive(s, 'Ayin'),
  Nun: (s) => pathActive(s, 'Nun'),
  Resh: (s) => pathActive(s, 'Resh'),
  Tzaddi: (s) => pathActive(s, 'Tzaddi'),
  Peh: (s) => pathActive(s, 'Peh'),
  Teth: (s) => pathActive(s, 'Teth'),
  Lamed: (s) => pathActive(s, 'Lamed'),
  Yod: (s) => pathActive(s, 'Yod'),
  Kaph: (s) => pathActive(s, 'Kaph'),
  Mem: (s) => pathActive(s, 'Mem'),
  Zain: (s) => pathActive(s, 'Zain'),
  Cheth: (s) => pathActive(s, 'Cheth'),
  Beth: (s) => pathActive(s, 'Beth'),
  Gimel: (s) => pathActive(s, 'Gimel'),
  Aleph: (s) => pathActive(s, 'Aleph'),
  Daleth: (s) => pathActive(s, 'Daleth'),
  Heh: (s) => pathActive(s, 'Heh'),
  Vav: (s) => pathActive(s, 'Vav'),
  Tav: (s) => pathActive(s, 'Tav'),
  Shin: (s) => pathActive(s, 'Shin'),
  Qoph: (s) => pathActive(s, 'Qoph'),
  // Tide held, being released, or released by a breather already run.
  Tide: (s) =>
    gt(s.tide, ZERO) ||
    (!!s.breather && gt(s.breather.tide, ZERO)) ||
    s.history.some((e) => isBreather(e) && gt(e.released, ZERO)),
  // A breather banked now, running, run, or once banked by a session long enough;
  // or disclosed by a session under way that will bank one.
  Breather: (s) =>
    s.banked !== null ||
    banksBreather(s) ||
    s.breather !== null ||
    s.history.some((e) => isBreather(e) || (isSession(e) && e.credited >= TUNING.banking.minCredited)),
  // The first honesty report owed (spec 11): the prompt and its entry arrive together.
  'Away time': (s) => s.honesty !== null,
  // The first time any open sign is affordable; appeared only grows, so the row stays after honey is spent.
  Zodiac: anySignAffordable,
  // A second variety, once granted: in Albedo, at its planet's first variety level.
  Thoth: (s) => availableVarieties(s, 'Mercury').includes('Thoth'),
  Selene: (s) => availableVarieties(s, 'Moon').includes('Selene'),
  Helios: (s) => availableVarieties(s, 'Sun').includes('Helios'),
  Ishtar: (s) => availableVarieties(s, 'Venus').includes('Ishtar'),
  // Once swarming is possible: ☿ and ♀ unsealed, for good.
  Swarm: (s) => swarmUnsealed(s.unsealed),
  // The first swarm, which pays the first jelly.
  'Royal jelly': (s) => s.swarms >= 1,
  // The Queen row appears with the first jelly to spend.
  'Queen row': (s) => s.swarms >= 1,
  // The bivouac appears as the first swarm leads into it.
  Bivouac: (s) => s.swarms >= 1,
  // The ♂ sanctum on the map: every Albedo hive lays one out in ring 3.
  Mars: (s) => s.hive.sanctums.Mars !== undefined,
  // ♂'s variety, once its sanctum is conquered.
  Ares: (s) => s.unsealed.includes('Mars'),
  // The ♃ sanctum on the map: every Albedo hive lays one out in ring 3.
  Jupiter: (s) => s.hive.sanctums.Jupiter !== undefined,
  // ♃'s variety, once its sanctum is conquered.
  Zeus: (s) => s.unsealed.includes('Jupiter'),
  // ♃'s second and third varieties, once granted: in Rubedo only, at ♃'s first and second variety levels.
  Marduk: (s) => availableVarieties(s, 'Jupiter').includes('Marduk'),
  Tzedek: (s) => availableVarieties(s, 'Jupiter').includes('Tzedek'),
  // The ♄ sanctum on the map: mapped beyond the radius once ♂ and ♃ are unsealed and the jelly is paid.
  Saturn: (s) => s.hive.sanctums.Saturn !== undefined,
  // ♄'s first variety, once its sanctum is conquered.
  Kronos: (s) => s.unsealed.includes('Saturn'),
  // ♄'s second variety, once granted: in Citrinitas, at ♄'s first variety level.
  Shabbathai: (s) => availableVarieties(s, 'Saturn').includes('Shabbathai'),
  // ♄'s third variety, once granted: in Rubedo only, at ♄'s second variety level.
  Kaiwan: (s) => availableVarieties(s, 'Saturn').includes('Kaiwan'),
  // The decans revealed: all 36 at once when ♄ is unsealed. Revealed decans are kept, so the entry is too.
  Decans: (s) => s.revealedDecans.length > 0,
  // The first time Spirit forms: a meeting with qi through it, or Spirit at the Heart.
  Spirit: (s) => spiritForms(hiveRates(s)),
  // ☉'s third variety, once granted: in Citrinitas, at ☉'s second variety level.
  Shemesh: (s) => availableVarieties(s, 'Sun').includes('Shemesh'),
  // ☽ ☿ ♀'s third varieties, likewise.
  Levanah: (s) => availableVarieties(s, 'Moon').includes('Levanah'),
  Kokab: (s) => availableVarieties(s, 'Mercury').includes('Kokab'),
  Nogah: (s) => availableVarieties(s, 'Venus').includes('Nogah'),
  // The Abyss, first drawn the moment ♄ is unsealed; the UI adds its coda once it is crossed.
  Abyss: (s) => abyssDrawn(s.hive),
  // The first averse shell to fall (#35); appeared only grows, so a swarm keeps the entry.
  'Averse shells': (s) => fallenShells(s.hive).length > 0 || fallenSignShells(s.hive).length > 0,
  // The Philosopher's Stone, at the crossing (#52).
  Stone: (s) => s.abyssCrossed,
  // From the crossing: Rubedo is the arc that swarms by itself (#55).
  'Auto-swarm': (s) => arcRules(arcOf(s)).autoSwarm,
  // The endless post-game, from the first Stone made (#54).
  Multiplicatio: (s) => s.stonesMade >= 1,
  // The first time a planet has Dignity this hive (spec 14); appeared only grows, so a swarm keeps the entry.
  Dignity: (s) => dignityPlanets(s).length > 0,
  // ♂'s second and third varieties, once granted: in Rubedo only, at ♂'s variety levels.
  Enyalios: (s) => availableVarieties(s, 'Mars').includes('Enyalios'),
  Madim: (s) => availableVarieties(s, 'Mars').includes('Madim'),
};

/** Whether `path` is active in the state's layout and arc. */
function pathActive(s: GameState, path: PathName): boolean {
  return hiveRates(s).paths.some((p) => p.path === path);
}

/**
 * The variety-to-come entries each planet's credited time has reached, but
 * for a level whose variety is already granted: its own entry stands instead.
 */
const varietiesToCome = (state: GameState): Concept[] =>
  (Object.entries(state.planetTime) as [Planet, number][]).flatMap(([planet, seconds]) => {
    const level = planetLevel(seconds, planet);
    const granted = availableVarieties(state, planet);
    const comes = (i: number) => {
      const variety = VARIETIES[planet]?.[i + 1];
      return !variety || !granted.includes(variety);
    };
    return TUNING.varietyLevels
      .filter((m, i) => level >= m && comes(i))
      .map((m): Concept => `${planet} ${m}`);
  });

/** The concepts `state` shows that have not appeared yet. */
function newlyAppeared(state: GameState): Concept[] {
  const has = new Set(state.grimoire.appeared);
  const fixed = CONCEPTS.filter((c) => !has.has(c) && PREDICATES[c](state));
  return [...fixed, ...varietiesToCome(state).filter((c) => !has.has(c))];
}

/**
 * Adds every concept `state` now shows to the appeared set, which only grows.
 * Returns the very same state when nothing is new.
 */
export function reveal(state: GameState): GameState {
  const fresh = newlyAppeared(state);
  if (fresh.length === 0) return state;
  return { ...state, grimoire: { ...state.grimoire, appeared: [...state.grimoire.appeared, ...fresh] } };
}

/**
 * Marks an appeared entry as seen, when the player opens it. An entry not yet
 * appeared, or already seen, leaves the very same state.
 */
export function markSeen(state: GameState, concept: Concept): GameState {
  const { appeared, seen } = state.grimoire;
  if (!appeared.includes(concept) || seen.includes(concept)) return state;
  return { ...state, grimoire: { appeared, seen: [...seen, concept] } };
}
