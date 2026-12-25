/** Test helper: the tending panel's rows of marks and bars (`MarkRow.tsx`), read as their accessible names say them. */

/** What each row under `el` reads, in order: a caste's count on its building's row, a row's own name, or its choice's. */
export const rowReads = (el: Element | null | undefined): (string | null)[] =>
  [...(el?.querySelectorAll('.mark-row, .buildings .staff') ?? [])].map((row) => row.getAttribute('aria-label') ?? row.querySelector('[role="group"]')?.getAttribute('aria-label') ?? null);

/** A bar's shares as it is drawn, in whole percent: its fill, what is asked past it, its notch. */
export function barOf(row: Element | null | undefined): { fill: number | null; asked: number | null; notch: number | null } {
  const pc = (selector: string, side: 'width' | 'left'): number | null => {
    const el = row?.querySelector<HTMLElement>(`.bar ${selector}`);
    return el ? Math.round(parseFloat(el.style[side])) : null;
  };
  return { fill: pc('.fill', 'width'), asked: pc('.asked', 'width'), notch: pc('.notch', 'left') };
}

/** Steps a slider to `value`, as a drag or a key does. */
export async function slide(input: HTMLInputElement | null | undefined, value: number): Promise<void> {
  if (!input) throw new Error('no such slider');
  input.value = String(value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await Promise.resolve();
}
