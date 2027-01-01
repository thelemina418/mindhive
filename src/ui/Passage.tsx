/**
 * Between one hollow and the next (ADR 0043): as a hive begins somewhere new,
 * Hekate's sigil draws itself over the whole screen, a line in from either
 * end, and is drawn away into the place they met, with the hollow's name
 * under it. It asks nothing: it goes by itself, and a press or a key ends it.
 * What is told there comes before it, so the hive's map is beneath it already.
 */
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import drawn from './story/passage.svg?raw';

/** How long it stays: the sigil's own 3.7 s (`scripts/story/seal.ts`), then the hive shows through (`passage.css`). */
const STAYS_MS = 4100;

export function Passage({ to, onDone }: { to: string; onDone: () => void }) {
  const on = useRef<HTMLButtonElement>(null);
  // Takes the keyboard while it is there, and gives it back to what it covered.
  useLayoutEffect(() => {
    const was = document.activeElement;
    on.current?.focus({ preventScroll: true });
    return () => {
      if (was instanceof HTMLElement && was.isConnected) was.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const over = setTimeout(onDone, STAYS_MS);
    return () => clearTimeout(over);
  }, []);
  return (
    <button ref={on} type="button" class="passage" onClick={onDone} onKeyDown={(e) => e.key === 'Escape' && onDone()}>
      <span class="passage-sigil" dangerouslySetInnerHTML={{ __html: drawn }} />
      <span class="passage-to">{to}</span>
    </button>
  );
}
