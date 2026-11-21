import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Test helper: every stylesheet of the UI, in file-name order, as one text. */
export const allCss = (): string =>
  readdirSync(import.meta.dirname)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => readFileSync(join(import.meta.dirname, f), 'utf8'))
    .join('\n');

/** Test helper: every rule of the UI's stylesheets, as a trimmed selector and its body. */
export const cssRules = (): { sel: string; body: string }[] =>
  [...allCss().replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => ({ sel: sel!.trim(), body: body! }));
