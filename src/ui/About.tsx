/**
 * The way from a thing to its page of the Grimoire (#677; philosophy, The
 * Grimoire: a page is reached from the thing it describes): a quiet button
 * beside it, once the Grimoire is a screen and has that page. Never the
 * explanation itself. Styled in grimoire.css.
 */
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { hasPage, type Concept, type GameState } from '../engine/engine';

/** Opens the Grimoire at a page; null while the Grimoire is no screen yet. */
export const ToPage = createContext<((page: Concept) => void) | null>(null);

const NAMES: Readonly<Partial<Record<Concept, string>>> = {
  'Bees and buildings': 'bees and buildings',
  'Wax and unrest': 'wax and unrest',
  'Ground and demons': 'ground and demons',
  'Pollen and abilities': 'pollen and abilities',
  'Combs and Works': 'combs and Works',
  Heroes: 'Heroes',
  'The crossroads': 'the crossroads',
};

export function About({ state, page, onGo }: { state: GameState; page: Concept; onGo?: () => void }) {
  const to = useContext(ToPage);
  if (to === null || !hasPage(state, page)) return null;
  return (
    <button
      type="button"
      class="about"
      onClick={() => {
        onGo?.();
        to(page);
      }}
    >
      About {NAMES[page] ?? page}
    </button>
  );
}
