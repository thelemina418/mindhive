const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

/** Test helper: the sheet that confirms a swarm (`SwarmSheet.tsx`), what it says at its head and each line of what was earned and what was not; null while it is closed. */
export function sheet(root: Element) {
  const at = root.querySelector('.swarm-sheet');
  if (at === null) return null;
  const lines = (earned: boolean) => [...at.querySelectorAll(`:scope > section${earned ? '[data-earned]' : ':not([data-earned])'} dl > div`)].map((d) => [...d.children].map(text).join(': '));
  return { head: text(at.querySelector('h2')), from: text(at.querySelector('.swarm-from')), jelly: text(at.querySelector('.swarm-jelly')) ?? null, earned: lines(true), left: lines(false) };
}
