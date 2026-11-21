export const AUTOSAVE_EVERY_MS = 10_000;

/**
 * Calls `save` every 10 s and on every `visibilitychange` of `doc` (the
 * document, in the app). Returns a function that stops both.
 */
export function startAutosave(save: () => void, doc: EventTarget): () => void {
  const timer = setInterval(save, AUTOSAVE_EVERY_MS);
  doc.addEventListener('visibilitychange', save);
  return () => {
    clearInterval(timer);
    doc.removeEventListener('visibilitychange', save);
  };
}
