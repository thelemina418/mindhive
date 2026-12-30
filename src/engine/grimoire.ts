/**
 * The Grimoire's engine side (spec 03, Grimoire): which of its pages have
 * something to say yet, and which the player has read. A page appears with
 * the thing it explains: derived from the state where it can be, else from a
 * flag set when the thing first appears (`noteConcepts`). The pages' words and
 * drawings live in the UI. Pure.
 */
import { showsWalls } from './walls';
import { hasMagic } from './classes';
import { worksOf } from './groundworks';
import { showsHeroes } from './heroes';
import { hasPollen } from './pollen';
import { opens } from './ladder';
import { shellOf } from './shells';
import type { GameState } from './state';

/** The Grimoire's pages, in its order (#677): one for each idea, never one for each word. The first is what it opens on. */
export const CONCEPTS = ['How it plays', 'The map', 'Bees and buildings', 'Orders', 'Wax and unrest', 'Ground and demons', 'Pollen and abilities', 'Combs and Works', 'Heroes', 'The crossroads', 'Planets and habits', 'The hollows'] as const;

export type Concept = (typeof CONCEPTS)[number];

/** What a flag marks: a thing whose first appearance the state does not keep. */
export const FLAGGED = ['Deposit', 'Beeline'] as const;

export type Flagged = (typeof FLAGGED)[number];

/** What the save keeps: the pages read, and the flagged things that have appeared, each in the order it happened. */
export interface Grimoire {
  readonly seen: readonly Concept[];
  readonly flagged: readonly Flagged[];
}

/** A new game's Grimoire: nothing read, nothing flagged. */
export const NO_GRIMOIRE: Grimoire = { seen: [], flagged: [] };

/** Whether `state` holds a deposit now: a cell of the hive's ground richer than ×1. */
const holdsDeposit = (state: GameState): boolean => Object.values(state.map.cells).some((c) => c.side === 'hive' && c.yield > 1);

/** When each flagged thing appears, read from the state at that moment. */
const FLAGS: Readonly<Record<Flagged, (state: GameState) => boolean>> = {
  // A held deposit can be lost back to the shell, so its first hold is flagged.
  Deposit: holdsDeposit,
  // Drawn in tending and clearable before time passes, so `setBeeline` flags it too.
  Beeline: (s) => s.orders.beeline !== null,
};

/** Whether `state` has met magic: a shell with it attempted, or opened, which never closes. */
export const metMagic = (s: GameState): boolean => hasMagic(shellOf(s)) || opens(s.ladder.defeats, 'gamaliel');

const always = (): boolean => true;
const freedOne = (s: GameState): boolean => s.ladder.defeats.length > 0;

/** When each page appears, judged from the state. */
const APPEARS: Readonly<Record<Concept, (state: GameState) => boolean>> = {
  // What the first screens show.
  'How it plays': always,
  'The map': always,
  'Bees and buildings': always,
  Orders: always,
  // The first shell stands demons, seen from its first tending; the page says what blocks strike and magic once a shell with magic is met.
  'Ground and demons': always,
  // From the first shell that sends surges, attempted or opened, which never closes.
  'Wax and unrest': (s) => showsWalls(s) || opens(s.ladder.defeats, 'lilith'),
  'Pollen and abilities': (s) => hasPollen(shellOf(s)) || opens(s.ladder.defeats, 'samael'),
  'Combs and Works': (s) => s.grimoire.flagged.includes('Deposit') || worksOf(s).may > 0 || freedOne(s),
  Heroes: showsHeroes,
  // The defeats open the crossroads, and never shrink.
  'The crossroads': freedOne,
  'The hollows': freedOne,
  // Every session is given to a planet; habits are archived, never removed.
  'Planets and habits': (s) => s.habits.length > 0 || s.session.mode === 'focus' || s.history.some((e) => e.kind === 'session'),
};

/** One page as the view lists it. */
export interface GrimoireEntry {
  readonly concept: Concept;
  readonly seen: boolean;
}

/** The pages that have appeared, in the Grimoire's order, each with whether it has been read. */
export const grimoireEntries = (state: GameState): readonly GrimoireEntry[] =>
  CONCEPTS.filter((c) => APPEARS[c](state)).map((concept) => ({ concept, seen: state.grimoire.seen.includes(concept) }));

/** Whether any page that has appeared is unread: the Grimoire's quiet dot. */
export const hasUnseen = (state: GameState): boolean => grimoireEntries(state).some((e) => !e.seen);

/** Whether `concept` has a page yet, for what it explains to lead to it. */
export const hasPage = (state: GameState, concept: Concept): boolean => APPEARS[concept](state);

/** Whether `concept` may be read: listed, and not yet read. */
export const mayRead = (state: GameState, concept: Concept): boolean => hasPage(state, concept) && !state.grimoire.seen.includes(concept);

/** `state` with `concept`'s page read. */
export const readEntry = (state: GameState, concept: Concept): GameState => ({ ...state, grimoire: { ...state.grimoire, seen: [...state.grimoire.seen, concept] } });

/**
 * `state` with each of `concepts` that has appeared in it recorded, in
 * `FLAGGED`'s order, or the very same state when none is new. An action that
 * makes a concept appear in tending, where no time may pass before it goes
 * again, notes its own (`setBeeline`); it changes nothing the hive plays.
 */
export function noteFlags(state: GameState, concepts: readonly Flagged[]): GameState {
  const fresh = FLAGGED.filter((c) => concepts.includes(c) && !state.grimoire.flagged.includes(c) && FLAGS[c](state));
  return fresh.length === 0 ? state : { ...state, grimoire: { ...state.grimoire, flagged: [...state.grimoire.flagged, ...fresh] } };
}

/** `state` with every flagged thing that has appeared in it recorded (`noteFlags`). Asked after time passes. */
export const noteConcepts = (state: GameState): GameState => noteFlags(state, FLAGGED);
