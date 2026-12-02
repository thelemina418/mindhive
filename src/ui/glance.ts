/**
 * The handlers by which hovering over a control or focusing it previews it in
 * the Inspector while nothing is clicked (spec 15): `preview(true)` on the way
 * in, `preview(false)` on the way out. Reading never buys.
 */
export const glanceHandlers = (preview: (on: boolean) => void) =>
  ({
    onPointerEnter: () => preview(true),
    onPointerLeave: () => preview(false),
    onFocus: () => preview(true),
    onBlur: () => preview(false),
  }) as const;
