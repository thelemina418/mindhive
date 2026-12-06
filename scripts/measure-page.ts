/**
 * What `npm run measure` reads off the page (#147): the named regions, in one
 * place, and the collector run inside the page.
 */
import type { Box, Raw } from './measure-report';

/** A region: the first element matching `selector`, and only while its text starts with `reads`, when given. */
export interface Region {
  readonly selector: string;
  readonly reads?: string;
}

/** Every region reported, by name. One not on the page is null. */
export const REGIONS: Readonly<Record<string, Region>> = {
  /** The session bar; below 72rem wide its box dissolves (`display: contents`), so this is the box around what it holds, its views under the ledger included. */
  sessionBar: { selector: '.session-bar' },
  ledger: { selector: '.ledger' },
  planetBar: { selector: '.planet-bar' },
  almanac: { selector: '.almanac' },
  /** The map's frame, which clips the hive drawn in it (`overflow: hidden`). */
  map: { selector: '.map' },
  mapToolbar: { selector: '.map-toolbar' },
  zoomCluster: { selector: '.map .zoom-cluster' },
  side: { selector: '.side' },
  /** The active panel: tending, focus, breather or bivouac (`panelKind` says which). */
  panel: { selector: '.side > .panel' },
  inspector: { selector: '.side .inspector' },
  /** The Inspector while it reads the Heart, as it does docked with nothing selected. */
  heart: { selector: '.side .inspector', reads: 'Heart' },
  /** The element levels above the Zodiac table (spec 19). */
  elementLevels: { selector: '.side .element-levels' },
  zodiac: { selector: '.side .zodiac' },
};

/** The Inspector's text: its line box (its width inside its padding), and how its paragraphs wrap in it. */
export interface InspectorText {
  readonly lineWidth: number;
  /** Over the lines that wrapped: the most pixels a character takes on one, on average, and the fewest characters one holds. Null when none wrapped. */
  readonly pxPerChar: number | null;
  readonly charsPerLine: number | null;
}

/** What the collector returns: the report's inputs, plus the panel's kind, the Inspector's text and the Zodiac's natural row width. */
export type Collected = Raw & { readonly panelKind: string | null; readonly inspectorText: InspectorText | null; readonly zodiacRow: number | null };

/**
 * Runs inside the page (Playwright's `page.evaluate`), so it may use nothing
 * from outside its own body: `regions` and `viewport` are passed in.
 */
export function collect({ regions, viewport }: { regions: Record<string, Region>; viewport: Raw['viewport'] }): Collected {
  const boxOf = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  };
  /** An element's box; one with `display: contents` has none, so it is the box around its children's. */
  const regionBox = (el: Element): Box => {
    if (getComputedStyle(el).display !== 'contents') return boxOf(el);
    const kids = [...el.children].map(regionBox).filter((b) => b.width > 0 || b.height > 0);
    if (!kids.length) return { x: 0, y: 0, width: 0, height: 0 };
    const [x, y] = [Math.min(...kids.map((b) => b.x)), Math.min(...kids.map((b) => b.y))];
    return { x, y, width: Math.max(...kids.map((b) => b.x + b.width)) - x, height: Math.max(...kids.map((b) => b.y + b.height)) - y };
  };
  const found: Record<string, Box | null> = {};
  for (const [name, { selector, reads }] of Object.entries(regions)) {
    const el = document.querySelector(selector);
    found[name] = el && (!reads || (el.textContent ?? '').trimStart().startsWith(reads)) ? regionBox(el) : null;
  }
  const cells = [...document.querySelectorAll('.hive-map g.cell[data-cell]')].map((g) => ({ cell: g.getAttribute('data-cell')!, box: boxOf(g.querySelector('.outline') ?? g) }));
  const scroller = document.scrollingElement ?? document.documentElement;
  const panel = document.querySelector(regions.panel!.selector);
  const inspector = document.querySelector(regions.inspector!.selector);
  let inspectorText: InspectorText | null = null;
  if (inspector) {
    const style = getComputedStyle(inspector);
    const lineWidth = inspector.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    // Every character of every paragraph, by the line it lands on (a line starts where a character falls back left of the one before).
    // A line that wrapped is full: one more character would not have fitted. Each paragraph's last line is not.
    const full: { left: number; right: number; chars: number }[] = [];
    for (const p of inspector.querySelectorAll('p')) {
      const lines: { left: number; right: number; chars: number }[] = [];
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (let at = 0; at < node.textContent!.length; at++) {
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + 1);
          const r = range.getBoundingClientRect();
          if (!r.width) continue;
          const line = lines[lines.length - 1];
          if (!line || r.left < line.right - r.width - 1) lines.push({ left: r.left, right: r.right, chars: 1 });
          else Object.assign(line, { right: Math.max(line.right, r.right), chars: line.chars + 1 });
        }
      }
      full.push(...lines.slice(0, -1));
    }
    inspectorText = full.length
      ? { lineWidth, pxPerChar: Math.round(Math.max(...full.map((l) => (l.right - l.left) / l.chars)) * 100) / 100, charsPerLine: Math.min(...full.map((l) => l.chars)) }
      : { lineWidth, pxPerChar: null, charsPerLine: null };
  }
  // The Zodiac's widest row at its natural width, its spacing in: the table set to max-content for a moment.
  const zodiac = document.querySelector<HTMLTableElement>(regions.zodiac!.selector);
  let zodiacRow: number | null = null;
  if (zodiac) {
    const width = zodiac.style.width;
    zodiac.style.width = 'max-content';
    zodiacRow = Math.round(zodiac.getBoundingClientRect().width * 100) / 100;
    zodiac.style.width = width;
  }
  return {
    viewport,
    scroll: { scrollWidth: scroller.scrollWidth, clientWidth: scroller.clientWidth, scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight },
    regions: found,
    cells,
    panelKind: panel?.getAttribute('aria-label') ?? null,
    inspectorText,
    zodiacRow,
  };
}
