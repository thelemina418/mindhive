/** Reads the Inspector's card (#382) as the tests read it: its lines as `inspectorLines` gives them, from what is drawn. */

const text = (e: Element | null | undefined): string | null => e?.textContent ?? null;

/** `parts` as one line, without those not there. */
const joined = (parts: readonly (string | null)[], by = ' · '): string => parts.filter((p) => p !== null && p !== '').join(by);

const all = (root: Element, selector: string): Element[] => [...root.querySelectorAll(selector)];

/** A label and its value. */
const rowOf = (r: Element): string => joined([text(r.querySelector('dt')), text(r.querySelector('dd'))]);

/** A line of a label, its numbers and what stands beside the label: the lead's, or the walls'. */
const labOf = (e: Element): string => joined([text(e.querySelector('.label')), text(e.querySelector('.value')), text(e.querySelector('.beside'))]);

/** The sum: `Strike 21 + Magic 7.2 − Recovers 6.8 = 21.4/s · falls in 4:10`. */
const sumOf = (e: Element): string => {
  const terms = all(e, '.term').map((t) => joined([text(t.querySelector('.sign')), text(t.querySelector('.of')), text(t.querySelector('.number'))], ' '));
  return `${terms.join(' ')} = ${text(e.querySelector('.net b'))} · ${joined([text(e.querySelector('.then')), text(e.querySelector('.time'))?.trim() ?? null], ' ')}`;
};

/** A caste's line: `Workers · 4/4, 12 crowding`. */
const crewOf = (e: Element): string => {
  const over = text(e.querySelector('.crowd'));
  return `${text(e.querySelector('.caste-name'))} · ${text(e.querySelector('.count .number'))}${over ? `, ${over} crowding` : ''}`;
};

/** The card's lines (none while no cell is inspected, and the Heart's card stands there): its heading's, what happens to the cell and a demon's rule among them; its lead; its sum; the castes at it; its facts, with its walls before the second line. Null while it is not on screen. */
export function inspectorText(root: Element): string[] | null {
  const aside = root.querySelector('[aria-label="Inspector"]');
  if (!aside) return null;
  if (aside.hasAttribute('data-rest')) return [];
  const title = text(aside.querySelector('.inspector-head .title'));
  if (title === null) return [];
  const head = joined([title, text(aside.querySelector('.inspector-head .note')), ...all(aside, '.inspector-under [data-part]').map(text), ...all(aside, '.inspector-says .fact').map(rowOf), text(aside.querySelector('.inspector-ground')), text(aside.querySelector('.inspector-rule'))]);
  const facts = all(aside, '.inspector-facts .fact').map(rowOf);
  const second = facts.findIndex((f) => /^(Comb|Queen powers|Unrest) · /.test(f));
  const at = second < 0 ? facts.length : second;
  return [head, ...all(aside, '.inspector-lead').map(labOf), ...all(aside, '.inspector-sum').map(sumOf), ...all(aside, 'tbody tr').map(crewOf), ...facts.slice(0, at), ...all(aside, '.inspector-walls').map(labOf), ...facts.slice(at), ...all(aside, '.inspector-powers .fact').map(rowOf)];
}
