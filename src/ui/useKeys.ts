/** Listening for a screen's keys (spec 02, Keys; #524, #650): what `readKey` reads goes to `act`, wherever focus is, and is kept from the browser where it was used. */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { readKey, type KeyAct } from './hiveKeys';

/** Whether `el` takes the key itself: whatever is typed into, and a slider its arrows. */
function takes(el: Element | null, act: KeyAct): boolean {
  if (el instanceof HTMLInputElement) return el.type !== 'range' || act.act === 'walk';
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable);
}

/** Hands every key read to `act`, which says whether it used it. None while a dialog is open, while something is typed into, or on a key a focused control has used. `on` is whether the single keys act. */
export function useKeys(on: boolean, act: (does: KeyAct, key: string) => boolean): void {
  // Bound once: the handler reads the last render's state.
  const last = useRef({ act, on });
  last.current = { act, on };
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
      const does = readKey(e, last.current.on);
      if (does === null || takes(document.activeElement, does)) return;
      if (last.current.act(does, e.key)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}
