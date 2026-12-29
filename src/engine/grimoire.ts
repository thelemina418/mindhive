/**
 * The Grimoire's engine side (spec 03, Grimoire): which concepts have
 * appeared in play, and which entries the player has read. An entry appears
 * when its concept first appears in play: derived from the state where it
 * can be, else from a flag set when it first appears (`noteConcepts`). The
 * entries' words live in the UI. Pure.
 */
import { regnumRank } from './regnum';
import { frontWord } from './front';
import { gt, ZERO } from './num';
import { opens, showsJelly } from './ladder';
import { showsVows } from './vows';
import { achievementsHeld } from './achievements';
import { showsPlanets } from './levels';
import { showsWalls } from './walls';
import { demonsOf, type DemonKind } from './demons';
import { reliquariesNow } from './reliquaries';
import { hasMagic } from './classes';
import { worksOf } from './groundworks';
import { showsHeroes } from './heroes';
import { heroesWon } from './hero-trees';
import { hasPollen } from './pollen';
import { SHELLS, shellAt, shellOf, LAST_NAMED, type Shell } from './shells';
import { BUILDING_KINDS } from './hive-state';
import type { GameState } from './state';

/** The concepts the Grimoire holds, in its order; the Opening is its first entry. */
export const CONCEPTS = ['Opening', 'Heart', 'Cell', 'Places', 'Bee', 'Caste', 'Order', 'Aim', 'Beeline', 'Front', 'Stall', 'Deposit', 'Honey', 'Building', 'Training', 'Training queue', 'Nursery', 'Lodge', 'Armoury', 'Chandlery', 'Shrine', 'Dance floor', 'Pollen', 'Ability', 'Comb', 'Work', 'Hero', 'Warrior', 'Architect', 'Matriarch', 'Nurse', 'Free level', 'Wax', 'Surge', 'Husk', 'Shell', 'Class', 'Demon', 'Vepar', 'Amdusias', 'Valefor', 'Focalor', 'Halphas', 'Raum', 'Vinea', 'Propylaia', 'Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel', 'Numbered shells', 'Ladder', 'Royal jelly', 'Bounty', 'Reliquary', 'Completion', 'Crossroads', 'Swarm', 'Second hive', 'Mark', 'Queen power', 'Vow', 'Virtue', 'Achievement', 'Focus session', 'Breather', 'Habit', 'Planet level'] as const;

export type Concept = (typeof CONCEPTS)[number];

/** The concepts a flag marks: those whose first appearance the state does not keep. */
export const FLAGGED = ['Stall', 'Deposit', 'Beeline', 'Swarm'] as const satisfies readonly Concept[];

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
  // Drawn in tending and clearable before time passes, so `setBeeline` flags it too.
  Beeline: (s) => s.orders.beeline !== null,
  // A swarm leaves nothing of itself in the state, so the first is flagged by the swarm alone (`arrive`, through `flagNow`); time passing never flags it.
  Swarm: () => false,
};

/** Whether `shell`'s formation stands a demon, of `kind` if given. */
const hasDemons = (shell: Shell, kind?: DemonKind): boolean => Object.values(demonsOf(shell)).some((k) => kind === undefined || k === kind);

/** Whether `state` has met a shell standing a demon (of `kind`, if given): such a shell attempted, or opened, which never closes. */
const metDemons = (s: GameState, kind?: DemonKind): boolean => SHELLS.some((shell) => hasDemons(shell, kind) && (s.ladder.shell === shell.id || opens(s.ladder.defeats, shell.id)));

/** Whether `state` has met magic: a shell with it attempted, or opened, which never closes. */
const metMagic = (s: GameState): boolean => hasMagic(shellOf(s)) || opens(s.ladder.defeats, 'gamaliel');

/** Whether `state` has met pollen, as magic is met. */
const metPollen = (s: GameState): boolean => hasPollen(shellOf(s)) || opens(s.ladder.defeats, 'samael');

/** The shells after Propylaia, each with its own entry. */
export type LaterShell = 'Lilith' | 'Gamaliel' | 'Samael' | "A'arab Zaraq" | 'Thagirion' | 'Golachab' | "Gha'agsheblah" | 'Choronzon' | 'Satariel' | 'Ghagiel' | 'Thaumiel';

/** Those, in ladder order: a concept is the name the shell had first, as a save keeps it (#598). */
const LATER: readonly LaterShell[] = ['Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel'];

/** `f` of each named shell after Propylaia, by its concept. The numbered shells share one entry. */
export const byLaterShell = <T>(f: (shell: Shell) => T): Readonly<Record<LaterShell, T>> =>
  Object.fromEntries(SHELLS.slice(1).map((shell, i) => [LATER[i], f(shell)])) as unknown as Record<LaterShell, T>;

/** The named shell whose entry `concept` is; none of any other entry. */
export const shellOfConcept = (concept: string): Shell | undefined =>
  concept === 'Propylaia' ? SHELLS[0] : SHELLS[LATER.indexOf(concept as LaterShell) + 1 || SHELLS.length];

/** Whether `concept`'s flag is set: it has appeared (`noteFlags`). */
const flagged =
  (concept: Flagged) =>
  (state: GameState): boolean =>
    state.grimoire.flagged.includes(concept);

/** When each other concept appears, judged from the state. */
const APPEARS: Readonly<Record<Concept, (state: GameState) => boolean>> = {
  Opening: () => true,
  // On the first screen: the Heart, the bees and their castes, the buildings, the orders, the front, the shell and its name.
  Heart: () => true,
  Bee: () => true,
  Caste: () => true,
  Order: () => true,
  Building: () => true,
  Training: () => true,
  'Training queue': () => true,
  Nursery: () => true,
  Lodge: () => true,
  Armoury: () => true,
  Aim: () => true,
  Front: () => true,
  // A cell's level is on the first map, and the panel counts the workers against the ground's places.
  Cell: () => true,
  Places: () => true,
  Shell: () => true,
  // The shell's demons are seen from the first tending on a shell whose formation stands any: such a shell attempted, or opened, which never closes.
  Demon: (s) => metDemons(s),
  // Each of the shells' own demons as Demon is, once a shell standing one is met (spec 02, The shells' demons).
  Vepar: (s) => metDemons(s, 'vepar'),
  Amdusias: (s) => metDemons(s, 'amdusias'),
  Valefor: (s) => metDemons(s, 'valefor'),
  Focalor: (s) => metDemons(s, 'focalor'),
  Halphas: (s) => metDemons(s, 'halphas'),
  Raum: (s) => metDemons(s, 'raum'),
  Vinea: (s) => metDemons(s, 'vinea'),
  Propylaia: () => true,
  // Each later shell's entry, as the shell opens, or while it is attempted: a save on Lilith from before Propylaia has not opened it by a fall (#305).
  ...byLaterShell((shell) => (s: GameState) => opens(s.ladder.defeats, shell.id) || s.ladder.shell === shell.id),
  // One entry for every numbered shell, from Shell 11's opening.
  'Numbered shells': (s) => opens(s.ladder.defeats, shellAt(LAST_NAMED + 1).id),
  // From the first swarm.
  Swarm: flagged('Swarm'),
  Ladder: flagged('Swarm'),
  'Queen power': flagged('Swarm'),
  // From the first defeat: the mark, the shell's completion and the second hive's slot are at the crossroads, which the defeats open.
  Crossroads: (s) => s.ladder.defeats.length > 0,
  Mark: (s) => s.ladder.defeats.length > 0,
  Completion: (s) => s.ladder.defeats.length > 0,
  'Second hive': (s) => s.ladder.defeats.length > 0,
  // From the first tending on a shell that has them, as demons are, or once one has ever been taken.
  Reliquary: (s) => reliquariesNow(s).length > 0 || Object.keys(s.ladder.reliquaries).length > 0,
  // With the Tree's vows: derived from the defeats, which never shrink.
  Vow: (s) => showsVows(s),
  // From Lilith's first defeat, which grants Regnum: derived from the defeats, which never shrink, so no flag (spec 06, Virtues).
  Virtue: (s) => regnumRank(s) > 0,
  // From the first held: derived from the defeats (and the built deeds), which never shrink, so no flag.
  Achievement: (s) => achievementsHeld(s).length > 0,
  // From the first defeat, as the ledger's royal jelly: derived from the defeats, with no flag.
  'Royal jelly': showsJelly,
  Bounty: (s) => s.ladder.defeats.length > 0,
  Stall: flagged('Stall'),
  Deposit: flagged('Deposit'),
  Beeline: flagged('Beeline'),
  // Combs are raised on deposits.
  Comb: flagged('Deposit'),
  // Once the Lodge allows one, or from the first shell beaten.
  Work: (s) => worksOf(s).may > 0 || s.ladder.defeats.length > 0,
  Hero: showsHeroes,
  Warrior: (s) => heroesWon(s).includes('warrior'),
  Architect: (s) => heroesWon(s).includes('architect'),
  Matriarch: (s) => heroesWon(s).includes('matriarch'),
  // Honey has been made once there is any, or a building has been raised.
  Honey: (s) => gt(s.honey, ZERO) || BUILDING_KINDS.some((k) => s.buildings[k].level > 0),
  'Focus session': (s) => s.session.mode === 'focus' || s.history.some((e) => e.kind === 'session'),
  Breather: (s) => s.session.mode === 'breather' || s.history.some((e) => e.kind === 'breather'),
  // Habits are archived, never removed.
  Habit: (s) => s.habits.length > 0,
  // With the planets' levels: from the first level reached, derived from planet time, which never falls.
  'Planet level': showsPlanets,
  'Free level': showsPlanets,
  // Once a nursery has been raised to train one.
  Nurse: (s) => s.buildings.nursery.level > 0,
  // The shell's push back (spec 09): the Chandlery, wax, its surges and their husks from the first tending on a shell that sends surges, derived from the shell attempted.
  Chandlery: showsWalls,
  Wax: showsWalls,
  Surge: showsWalls,
  Husk: showsWalls,
  // Magic and the shell's classes of ground: from the first tending on a shell with them, or once one is opened, which never closes.
  Shrine: metMagic,
  Class: metMagic,
  // Pollen, and the building its scouts are trained in, likewise.
  'Dance floor': metPollen,
  Pollen: metPollen,
  Ability: metPollen,
};

/** Whether `concept` has appeared in `state`. */
const appears = (state: GameState, concept: Concept): boolean => APPEARS[concept](state);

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
