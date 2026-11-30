import type { JSX } from 'preact';
import type { Element } from '../engine/engine';
import { ELEMENT_SYMBOL } from './format';

/**
 * An element's symbol, 🜂🜄🜁🜃🜀, in that element's qi hue (spec 10, Element
 * hue): the one way an element's symbol is drawn, in readouts and on the map.
 * In an SVG `<text>`, pass `svg` for a `<tspan>`.
 */
export function ElementSymbol({ element, svg = false }: { element: Element; svg?: boolean }) {
  const Tag = svg ? 'tspan' : 'span';
  return <Tag class={`element ${element.toLowerCase()}`}>{ELEMENT_SYMBOL[element]}</Tag>;
}

const BY_SYMBOL = new Map(Object.entries(ELEMENT_SYMBOL).map(([element, symbol]) => [symbol, element as Element]));
const SYMBOLS = new RegExp(`(${Object.values(ELEMENT_SYMBOL).join('|')})`, 'u');

/**
 * `text` with each element symbol in it drawn by `ElementSymbol`. Text with no
 * element symbol comes back as the very same string.
 */
export function inHue(text: string, svg = false): string | (string | JSX.Element)[] {
  if (!SYMBOLS.test(text)) return text;
  return text
    .split(SYMBOLS)
    .filter(Boolean)
    .map((part) => {
      const element = BY_SYMBOL.get(part);
      return element ? <ElementSymbol element={element} svg={svg} /> : part;
    });
}
