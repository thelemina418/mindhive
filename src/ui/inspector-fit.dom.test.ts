// @vitest-environment happy-dom
/**
 * The Inspector cut to whole lines (spec 16): the column, as it is sized,
 * gives the Inspector the whole readout lines that fit in the height the panel
 * leaves, so no line shows cut in half. Layout is stubbed: happy-dom lays out
 * nothing.
 */
import { describe, expect, it } from 'vitest';
import { fitInspector } from './inspectorFit';

const REM = 16;

/** A side column `height` px tall, its children of the heights given, the Inspector among them. */
function column(height: number, children: { class: string; height: number }[], gap = 8) {
  const side = document.createElement('div');
  side.className = 'side';
  side.style.rowGap = `${gap}px`;
  Object.defineProperty(side, 'clientHeight', { value: height });
  for (const c of children) {
    const child = document.createElement(c.class === 'inspector' ? 'aside' : 'section');
    child.className = c.class;
    if (c.class === 'inspector') child.style.padding = '8px 12px';
    Object.defineProperty(child, 'offsetHeight', { value: c.height });
    side.append(child);
  }
  document.body.append(side);
  return side;
}

const lines = (side: HTMLElement) => side.style.getPropertyValue('--inspector-lines');

describe('the Inspector cut to whole lines', () => {
  it('takes the whole lines that fit in the height the panel leaves', () => {
    // 850 tall, the panel 332 and one gap of 8: 510 for the Inspector, 494 inside its padding.
    // A line is 1.5rem (24px) and the lines' outer margins 0.15rem: 20 lines need 482.4px, 21 need 506.4px.
    const side = column(850, [{ class: 'inspector', height: 0 }, { class: 'panel', height: 332 }]);
    fitInspector(side, REM);
    expect(lines(side)).toBe('30.15rem');
  });

  it('counts the calm line above it, and leaves the minimum to the stylesheet', () => {
    const side = column(400, [{ class: 'calm', height: 22 }, { class: 'inspector', height: 0 }, { class: 'panel', height: 332 }]);
    fitInspector(side, REM);
    // Less than a line left: no lines, so the 6.5rem minimum holds.
    expect(lines(side)).toBe('0.15rem');
  });

  it('does nothing in a column with no Inspector', () => {
    const side = column(850, [{ class: 'panel', height: 332 }]);
    fitInspector(side, REM);
    expect(lines(side)).toBe('');
  });
});
