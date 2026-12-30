/**
 * The browser's side of keeping the save (#629): its leave to keep the
 * game's storage when it is short of space, and a copy as a file. Outside the
 * tested seam: the tab and the save controls decide when, this only how.
 */

let asked = false;

/** Asks the browser to keep the game's storage, once a page. Firefox asks the player; the others decide by themselves. */
export function askToKeep(): void {
  if (asked || typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  asked = true;
  // Refused, or not to be asked: the copies stand in for it.
  void navigator.storage.persisted().then((kept) => kept || navigator.storage.persist()).catch(() => {});
}

/** Hands `text` to the browser to save as the file `name`. */
export function saveFile(name: string, text: string): void {
  saveBlob(name, new Blob([text], { type: 'application/json' }));
}

/** The same, of anything a file may hold: the profile card's picture (#690). */
export function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
