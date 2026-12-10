/** Reads the Inspector (#323) as the tests read it: its heading, then each row as `label · value`, as `inspectorLines` gives them. */

/** The Inspector's lines (none while it is blank), or null while it is not on screen. */
export function inspectorText(root: Element): string[] | null {
  const aside = root.querySelector('[aria-label="Inspector"]');
  if (!aside) return null;
  const head = aside.querySelector('.inspector-head')?.textContent;
  const rows = [...aside.querySelectorAll('.inspector-rows .row')].map((r) => `${r.querySelector('dt')?.textContent} · ${r.querySelector('dd')?.textContent}`);
  return head === undefined || head === null ? [] : [head, ...rows];
}
