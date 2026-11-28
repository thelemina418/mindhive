import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Test helper: every stylesheet of the UI, in file-name order, as one text. */
export const allCss = (): string =>
  readdirSync(import.meta.dirname)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => readFileSync(join(import.meta.dirname, f), 'utf8'))
    .join('\n');

/**
 * Test helper: every rule of the UI's stylesheets, as a trimmed selector and its
 * body. A rule inside an at-rule block (`@media …`) carries that block's
 * condition as `media`, with its selector kept clean.
 */
export const cssRules = (): { sel: string; body: string; media?: string }[] => {
  const text = allCss().replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: { sel: string; body: string; media?: string }[] = [];
  let i = 0;
  const walk = (media?: string) => {
    while (i < text.length) {
      const open = text.indexOf('{', i);
      const close = text.indexOf('}', i);
      if (close !== -1 && (open === -1 || close < open)) {
        i = close + 1;
        return;
      }
      if (open === -1) return;
      const sel = text.slice(i, open).trim();
      i = open + 1;
      if (sel.startsWith('@')) {
        walk(sel);
        continue;
      }
      const end = text.indexOf('}', i);
      rules.push({ sel, body: text.slice(i, end), ...(media ? { media } : {}) });
      i = end + 1;
    }
  };
  walk();
  return rules;
};
