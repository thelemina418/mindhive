/**
 * The Grimoire's engine side (spec 03, Grimoire): which concepts have
 * appeared in play, and which entries the player has read. An entry appears
 * when its concept first appears in play: derived from the state where it
 * can be, else from a flag set when it first appears (`noteConcepts`). The
 * entries' words live in the UI. Pure.
 */
import { VIRTUES, virtueRank } from './virtues';
import { frontWord } from './front';
import { gt, ZERO } from './num';
import { kindsHeld, showsBuildings, total } from './buildings';
import { showsStrength } from './buying';
import { opens, showsJelly } from './ladder';
import { showsVows } from './vows';
import { achievementsHeld } from './achievements';
import { showsPlanets } from './options';
import { talismanPoints } from './talismans';
import { PLANETS } from './planets';
import { showsNurses } from './caste-mix';
import { showsChampions } from './champions';
import { showsWalls } from './walls';
import { demonsOf, type DemonKind } from './demons';
import { reliquariesNow } from './reliquaries';
import { SHELLS, shellAt, LAST_NAMED, type Shell } from './shells';
import type { GameState } from './state';

/** The concepts the Grimoire holds, in its order; the Opening is its first entry. */
export const CONCEPTS = ['Opening', 'Heart', 'Cell', 'Warmth', 'Bee', 'Caste', 'Order', 'Aim', 'Rally marker', 'Front', 'Harry', 'Stall', 'Deposit', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Chandlery', 'Comb', 'Nectary', 'Nurse', 'Champion', 'Placement', 'Site', 'Deployment', 'Propolis', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Wax processing', 'Wax', 'Husk', 'Shell', 'Demon', 'Vepar', 'Amdusias', 'Valefor', 'Focalor', 'Halphas', 'Raum', 'Vinea', 'Propylaia', 'Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel', 'Numbered shells', 'Ladder', 'Royal jelly', 'Bounty', 'Reliquary', 'Completion', 'Swarm', 'Scout', 'Kit', 'Queen power', 'Vow', 'Virtue', 'Achievement', 'Focus session', 'Breather', 'Habit', 'Planet level', 'Blessing', 'Talisman'] as const;

export type Concept = (typeof CONCEPTS)[number];

/** The concepts a flag marks: those whose first appearance the state does not keep. */
export const FLAGGED = ['Stall', 'Deposit', 'Rally marker', 'Swarm', 'Harry'] as const satisfies readonly Concept[];

export type Flagged = (typeof FLAGGED)[number];

/**
 * What the save keeps: the entries read, and the flagged concepts that have
 * appeared, each in the order it happened. The Opening is never recorded: it
 * is read before the first screen.
 */
export interface Grimoire {
  readonly seen: readonly Concept[];
  readonly flagged: readonly Flagged[];
}

/** A new game's Grimoire: nothing read, nothing flagged. */
export const NO_GRIMOIRE: Grimoire = { seen: [], flagged: [] };

/** Whether `state` holds a deposit now: a cell of the hive's ground richer than ×1. */
const holdsDeposit = (state: GameState): boolean => Object.values(state.map.cells).some((c) => c.side === 'hive' && c.yield > 1);

/** When each flagged concept appears, read from the state at that moment. */
const FLAGS: Readonly<Record<Flagged, (state: GameState) => boolean>> = {
  Stall: (s) => frontWord(s) === 'Stalled',
  // A held deposit can be lost back to the shell, so its first hold is flagged.
  Deposit: holdsDeposit,
  // Set in tending and clearable before time passes, so `setRally` flags it too.
  'Rally marker': (s) => s.orders.rally !== null,
  // A swarm leaves nothing of itself in the state, so the first is flagged by the swarm alone (`arrive`, through `flagNow`); time passing never flags it.
  Swarm: () => false,
  // Soldiers harry only while the front has no room for them, so the first second they do is flagged, from the hive's own tally of it.
  Harry: (s) => s.hive.tally.harried > 0,
};

/** Whether `shell`'s formation stands a demon, of `kind` if given. */
const hasDemons = (shell: Shell, kind?: DemonKind): boolean => Object.values(demonsOf(shell)).some((k) => kind === undefined || k === kind);

/** Whether `state` has met a shell standing a demon (of `kind`, if given): such a shell attempted, or opened, which never closes. */
const metDemons = (s: GameState, kind?: DemonKind): boolean => SHELLS.some((shell) => hasDemons(shell, kind) && (s.ladder.shell === shell.id || opens(s.ladder.defeats, shell.id)));

/** The concepts that appear with the buildings panel (`showsBuildings`). */
const WITH_BUILDINGS = ['Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Propolis'] as const satisfies readonly Concept[];
type WithBuildings = (typeof WITH_BUILDINGS)[number];
const withBuildings = (concept: Concept): concept is WithBuildings => (WITH_BUILDINGS as readonly Concept[]).includes(concept);

/** The concepts that appear with the strength panel (`showsStrength`). */
const WITH_STRENGTH = ['Strength', 'Foragers', 'Craft', 'Brood', 'Stingers'] as const satisfies readonly Concept[];
type WithStrength = (typeof WITH_STRENGTH)[number];
const withStrength = (concept: Concept): concept is WithStrength => (WITH_STRENGTH as readonly Concept[]).includes(concept);

/** The shells after Propylaia, each with its own entry. */
export type LaterShell = 'Lilith' | 'Gamaliel' | 'Samael' | "A'arab Zaraq" | 'Thagirion' | 'Golachab' | "Gha'agsheblah" | 'Choronzon' | 'Satariel' | 'Ghagiel' | 'Thaumiel';

/** `f` of each named shell after Propylaia, by the shell's name: its concept. The numbered shells share one entry. */
export const byLaterShell = <T>(f: (shell: Shell) => T): Readonly<Record<LaterShell, T>> =>
  Object.fromEntries(SHELLS.slice(1).map((shell) => [shell.name, f(shell)])) as unknown as Record<LaterShell, T>;

/** Whether `concept`'s flag is set: it has appeared (`noteFlags`). */
const flagged =
  (concept: Flagged) =>
  (state: GameState): boolean =>
    state.grimoire.flagged.includes(concept);

/** When each other concept appears, judged from the state. */
const APPEARS: Readonly<Record<Exclude<Concept, WithBuildings | WithStrength>, (state: GameState) => boolean>> = {
  Opening: () => true,
  // On the first screen: the Heart, the bees, the caste mix, the orders, the front, the shell and its name.
  Heart: () => true,
  Bee: () => true,
  Caste: () => true,
  Order: () => true,
  Aim: () => true,
  Front: () => true,
  // A cell's level and the warmth written on the hive's cells of the front are on the first map.
  Cell: () => true,
  Warmth: () => true,
  Shell: () => true,
  // Her demons are seen from the first tending on a shell whose formation stands any: such a shell attempted, or opened, which never closes.
  Demon: (s) => metDemons(s),
  // Each of the shells' own demons as Demon is, once a shell standing one is met (spec 02, The shells' demons).
  Vepar: (s) => metDemons(s, 'vepar'),
  Amdusias: (s) => metDemons(s, 'amdusias'),
  Valefor: (s) => metDemons(s, 'valefor'),
  Focalor: (s) => metDemons(s, 'focalor'),
  Halphas: (s) => metDemons(s, 'halphas'),
  Raum: (s) => metDemons(s, 'raum'),
  Vinea: (s) => metDemons(s, 'vinea'),
  Harry: flagged('Harry'),
  Propylaia: () => true,
  // Each later shell's entry, as the shell opens, or while it is attempted: a save on Lilith from before Propylaia has not opened her by a fall (#305).
  ...byLaterShell((shell) => (s: GameState) => opens(s.ladder.defeats, shell.id) || s.ladder.shell === shell.id),
  // One entry for every numbered shell, from Shell 11's opening.
  'Numbered shells': (s) => opens(s.ladder.defeats, shellAt(LAST_NAMED + 1).id),
  // From the first swarm.
  Swarm: flagged('Swarm'),
  Ladder: flagged('Swarm'),
  'Queen power': flagged('Swarm'),
  // From the first defeat: the scout, the kit and her completion are planned on the Tree, which the defeats open.
  Scout: (s) => s.ladder.defeats.length > 0,
  Kit: (s) => s.ladder.defeats.length > 0,
  Completion: (s) => s.ladder.defeats.length > 0,
  // From the first tending on a shell that has them, as demons are, or once one has ever been taken.
  Reliquary: (s) => reliquariesNow(s).length > 0 || Object.keys(s.ladder.reliquaries).length > 0,
  // With the Tree's vows: derived from the defeats, which never shrink.
  Vow: (s) => showsVows(s),
  // From Lilith's first defeat, which grants Regnum: derived from the defeats, which never shrink, so no flag (spec 06, The spheres' virtues).
  Virtue: (s) => VIRTUES.some((v) => virtueRank(s, v.id) > 0),
  // From the first held: derived from the defeats (and the built deeds), which never shrink, so no flag.
  Achievement: (s) => achievementsHeld(s).length > 0,
  // From the first defeat, as the ledger's royal jelly: derived from the defeats, with no flag.
  'Royal jelly': showsJelly,
  Bounty: (s) => s.ladder.defeats.length > 0,
  Stall: flagged('Stall'),
  Deposit: flagged('Deposit'),
  'Rally marker': flagged('Rally marker'),
  // Honey has been made once there is any, or a building stands or has deployed.
  Honey: (s) => gt(s.honey, ZERO) || total(s.hive.deployed) > 0 || Object.keys(s.buildings).length > 0,
  'Focus session': (s) => s.session.mode === 'focus' || s.history.some((e) => e.kind === 'session'),
  Breather: (s) => s.session.mode === 'breather' || s.history.some((e) => e.kind === 'breather'),
  // Habits are archived, never removed.
  Habit: (s) => s.habits.length > 0,
  // With the planet row: from the first option granted, derived from planet time, which never falls.
  'Planet level': showsPlanets,
  // A blessing acts from a planet's first level, but is named with the planet row, whose Inspector shows it.
  Blessing: showsPlanets,
  // From the first talisman point: derived from planet time, which never falls (spec 07, Talismans).
  Talisman: (s) => PLANETS.some((p) => talismanPoints(s, p) > 0),
  // From ♀'s level that grants it: derived from planet time, which never falls, so no flag.
  Nectary: (s) => kindsHeld(s).includes('nectary'),
  // With the nurses' rows: once the hive has room for one, in a nursery (#342).
  Nurse: showsNurses,
  // With the champions' line: once an armoury gives room for one, or one is trained.
  Champion: showsChampions,
  // Her push back (#344): wax, her husks and the chandlery from the first tending on a shell that sends husks, derived from the shell attempted.
  Wax: showsWalls,
  Husk: showsWalls,
  Chandlery: (s) => showsBuildings(s) && kindsHeld(s).includes('chandlery'),
  'Wax processing': (s) => showsStrength(s) && showsWalls(s),
};

/**
 * Whether `concept` has appeared in `state`. The buildings panel's concepts
 * are derived: the panel shows once honey reaches the cheapest price, and
 * stays once a building has deployed, stands or is marked. Strength's are the same: they show with the
 * strength panel (`showsStrength`). Both are called late: buildings.ts and
 * buying.ts import state.ts, which imports this module.
 */
const appears = (state: GameState, concept: Concept): boolean =>
  withBuildings(concept) ? showsBuildings(state) : withStrength(concept) ? showsStrength(state) : APPEARS[concept](state);

/** One entry as the view lists it. */
export interface GrimoireEntry {
  readonly concept: Concept;
  readonly seen: boolean;
}

/** The appeared entries in the Grimoire's order, the Opening first and read, each with whether it has been read. */
export const grimoireEntries = (state: GameState): readonly GrimoireEntry[] =>
  CONCEPTS.filter((c) => appears(state, c)).map((concept) => ({ concept, seen: concept === 'Opening' || state.grimoire.seen.includes(concept) }));

/** Whether any appeared entry is unread: the Grimoire's quiet dot. */
export const hasUnseen = (state: GameState): boolean => grimoireEntries(state).some((e) => !e.seen);

/** Whether `concept` may be read: listed, and not yet read. */
export const mayRead = (state: GameState, concept: Concept): boolean => grimoireEntries(state).some((e) => e.concept === concept && !e.seen);

/** `state` with `concept`'s entry read. */
export const readEntry = (state: GameState, concept: Concept): GameState => ({ ...state, grimoire: { ...state.grimoire, seen: [...state.grimoire.seen, concept] } });

/**
 * `state` with each of `concepts` that has appeared in it recorded, in
 * `FLAGGED`'s order, or the very same state when none is new. An action that
 * makes a concept appear in tending, where no time may pass before it goes
 * again, notes its own (`swarm`); it changes nothing the hive plays.
 */
export function noteFlags(state: GameState, concepts: readonly Flagged[]): GameState {
  const fresh = FLAGGED.filter((c) => concepts.includes(c) && !state.grimoire.flagged.includes(c) && FLAGS[c](state));
  return fresh.length === 0 ? state : { ...state, grimoire: { ...state.grimoire, flagged: [...state.grimoire.flagged, ...fresh] } };
}

/** `state` with `concept` flagged now, whatever the state shows: for a concept only an action shows (the swarm). */
export const flagNow = (state: GameState, concept: Flagged): GameState =>
  state.grimoire.flagged.includes(concept) ? state : { ...state, grimoire: { ...state.grimoire, flagged: [...state.grimoire.flagged, concept] } };

/** `state` with every flagged concept that has appeared in it recorded (`noteFlags`). Asked after time passes. */
export const noteConcepts = (state: GameState): GameState => noteFlags(state, FLAGGED);
