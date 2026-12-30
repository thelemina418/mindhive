/**
 * The story's telling (spec 10, The story; ADR 0042): what is told once at
 * each hollow, before it and after it is freed, and as each Hero is met (ADR
 * 0043), and which of it is owed now.
 * What it says and how it is drawn are the UI's (`src/ui/storyWords.ts`). The
 * Opening tells what comes before the Gate. Told only in tending, once the
 * reports are closed, so it never interrupts a session. Pure.
 */
import { defeatsOf } from './ladder';
import { showsBeganAgain } from './began-again';
import { join } from './heroes';
import { heroesWon, heroOwed } from './hero-trees';
import { showsCarried } from './carried';
import { showsOpening } from './opening';
import { heartOf } from './map';
import { shellById, type NamedShellId, type ShellId } from './shells';
import { HERO_IDS, type GameState, type HeroId } from './state';

/** One telling: `propylaia-after` is what is told once the Gate is passed, `warrior-met` the meeting with the Warrior, `crossroads` what the crossroads are, `comb` the old comb there restored (#693). */
export type StoryId = `${NamedShellId}-${'before' | 'after'}` | `${HeroId}-met` | 'crossroads' | 'comb';

/** What there is to tell so far, in the order it is read again. Past Mellivora nothing is told yet. */
export const STORIES = [
  'propylaia-after', 'warrior-met', 'crossroads',
  'lilith-before', 'lilith-after', 'architect-met', 'comb',
  'gamaliel-before', 'gamaliel-after', 'matriarch-met',
  'samael-before', 'samael-after',
  'aarab-zaraq-before', 'aarab-zaraq-after',
  'thagirion-before', 'thagirion-after',
  'golachab-before', 'golachab-after',
  'ghagsheblah-before', 'ghagsheblah-after',
] as const satisfies readonly StoryId[];

/** The Hero a telling is the meeting with, or null for a hollow's. */
export const metIn = (id: StoryId): HeroId | null => HERO_IDS.find((hero) => id === `${hero}-met`) ?? null;

const about = (shell: ShellId, when: 'before' | 'after'): StoryId => `${shell as NamedShellId}-${when}`;

/** The shells whose hearts are held now: the hive's that plays, then the one at rest's, which may have won its own in the session the other took over in. */
function held(state: GameState): ShellId[] {
  const hives = [{ shell: state.ladder.shell, map: state.map }, ...(state.second?.hive ? [state.second.hive] : [])];
  return hives.filter((h) => h.map.cells[heartOf(shellById(h.shell))]?.side === 'hive').map((h) => h.shell);
}

/** The story owed now, or null: what a hollow tells once it is freed, what the one the hive stands on tells before it first is, then the Hero found there. */
export function storyOwed(state: GameState): StoryId | null {
  if (state.session.mode !== 'tending' || state.report !== null || state.honesty !== null) return null;
  if (showsOpening(state) || showsCarried(state) || showsBeganAgain(state)) return null;
  const { shell, defeats } = state.ladder;
  const freed = held(state);
  const at = freed.map((id) => about(id, 'after'));
  // Nothing comes before the first hollow but the Opening.
  if (defeats.length > 0 && !freed.includes(shell) && defeatsOf(defeats, shell) === 0) at.push(about(shell, 'before'));
  const told = STORIES.find((id) => at.includes(id) && !state.told.includes(id));
  if (told !== undefined) return told;
  const hero = heroOwed(state);
  return hero === null ? null : `${hero}-met`;
}

/** What the crossroads tell as they are opened, each once and after whatever else is owed: what they are, from the first hollow freed, then the old comb once it is restored. */
export function hallOwed(state: GameState): 'crossroads' | 'comb' | null {
  if (state.session.mode !== 'tending' || state.report !== null || state.honesty !== null || state.ladder.defeats.length === 0 || storyOwed(state) !== null) return null;
  if (!state.told.includes('crossroads')) return 'crossroads';
  return state.second !== null && !state.told.includes('comb') ? 'comb' : null;
}

/** `state` with the story owed told, so it is never shown by itself again. A meeting is kept by its Hero having joined, not in `told`. */
export function hearStory(state: GameState): GameState {
  const owed = storyOwed(state) ?? hallOwed(state);
  if (owed === null) return state;
  const hero = metIn(owed);
  return hero === null ? { ...state, told: [...state.told, owed] } : join(state, hero);
}

/** Whether `id` may be read again: its Hero has joined, or its hollow has been freed, or was told of as the hive came to it. */
export function mayReread(state: GameState, id: StoryId): boolean {
  const hero = metIn(id);
  if (hero !== null) return heroesWon(state).includes(hero);
  if (state.told.includes(id)) return true;
  return id !== 'crossroads' && id !== 'comb' && defeatsOf(state.ladder.defeats, id.slice(0, id.lastIndexOf('-')) as NamedShellId) > 0;
}
