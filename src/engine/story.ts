/**
 * The story's telling (spec 10, The story; ADR 0042): what is told once at
 * each hollow, before it and after it is freed, and which of it is owed now.
 * What it says and how it is drawn are the UI's (`src/ui/storyWords.ts`). The
 * Opening tells what comes before the Gate. Told only in tending, once the
 * reports are closed, so it never interrupts a session. Pure.
 */
import { defeatsOf } from './ladder';
import { showsBeganAgain } from './began-again';
import { showsCarried } from './carried';
import { showsOpening } from './opening';
import { heartOf } from './map';
import { shellById, type NamedShellId, type ShellId } from './shells';
import type { GameState } from './state';

/** One telling: `propylaia-after` is what is told once the Gate is passed. */
export type StoryId = `${NamedShellId}-${'before' | 'after'}`;

/** What there is to tell so far: the hollows past the Gate are #347's. */
export const STORIES = ['propylaia-after'] as const satisfies readonly StoryId[];

const after = (shell: ShellId): StoryId => `${shell as NamedShellId}-after`;

/** The shells whose hearts are held now: the hive's that plays, then the one at rest's, which may have won its own in the session the other took over in. */
function held(state: GameState): ShellId[] {
  const hives = [{ shell: state.ladder.shell, map: state.map }, ...(state.second?.hive ? [state.second.hive] : [])];
  return hives.filter((h) => h.map.cells[heartOf(shellById(h.shell))]?.side === 'hive').map((h) => h.shell);
}

/** The story owed now, or null. */
export function storyOwed(state: GameState): StoryId | null {
  if (state.session.mode !== 'tending' || state.report !== null || state.honesty !== null) return null;
  if (showsOpening(state) || showsCarried(state) || showsBeganAgain(state)) return null;
  const at = held(state).map(after);
  return STORIES.find((id) => at.includes(id) && !state.told.includes(id)) ?? null;
}

/** `state` with the story owed told, so it is never shown by itself again. */
export function hearStory(state: GameState): GameState {
  const owed = storyOwed(state);
  return owed === null ? state : { ...state, told: [...state.told, owed] };
}

/** Whether `id` may be read again: its shell has been beaten. */
export const mayReread = (state: GameState, id: StoryId): boolean => defeatsOf(state.ladder.defeats, id.slice(0, id.lastIndexOf('-')) as NamedShellId) > 0;
