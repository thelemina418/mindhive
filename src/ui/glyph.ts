/** VARIATION SELECTOR-15: asks for the character before it in text presentation. */
const TEXT_PRESENTATION = '︎';

/** The zodiac signs ♈–♓, each not already followed by U+FE0E. */
const SIGN = /([♈-♓])(?!︎)/g;

/**
 * `text` with every zodiac sign followed by U+FE0E, so the bundled symbol
 * font draws it as a gold line glyph and no system swaps in a colour-emoji
 * disc. The signs are the only glyphs the game uses whose default
 * presentation is emoji; planets and elements are left as they are. Safe to
 * apply twice. Every place that renders a sign goes through here.
 */
export const textPresentation = (text: string): string => text.replace(SIGN, `$1${TEXT_PRESENTATION}`);
