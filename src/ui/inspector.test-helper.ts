/** Reads the Inspector's card (#382) as the tests read it: its lines as `inspectorLines` gives them, from what is drawn. */

const text = (e: Element | null | undefined): string | null => e?.textContent ?? null;

/** The card's lines (none while it is blank): its heading, note and the parts under it, a demon's rule last; its lead; each fact; its second line. Null while it is not on screen. */
export function inspectorText(root: Element): string[] | null {
  const aside = root.querySelector('[aria-label="Inspector"]');
  if (!aside) return null;
  const title = text(aside.querySelector('.inspector-head .title'));
  if (title === null) return [];
  const head = [title, text(aside.querySelector('.inspector-head .note')), ...[...aside.querySelectorAll('.inspector-under [data-part]')].map(text), text(aside.querySelector('.inspector-rule'))];
  const lead = aside.querySelector('.inspector-lead');
  const leadLine = lead ? [[text(lead.querySelector('.label')), text(lead.querySelector('.value')), text(lead.querySelector('.beside'))]] : [];
  const rows = [...aside.querySelectorAll('.inspector-facts .fact, .inspector-more .fact')].map((r) => [text(r.querySelector('dt')), text(r.querySelector('dd'))]);
  return [head, ...leadLine, ...rows].map((parts) => parts.filter((p) => p !== null).join(' · '));
}
