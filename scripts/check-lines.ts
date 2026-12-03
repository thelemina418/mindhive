// PRODUCT.md: no file is over 400 lines. Run by `npm run check`.
// Usage: npm run check:lines
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX = 400;
const ROOTS = ['src', 'scripts'];
const EXTENSIONS = /\.(ts|tsx|css)$/;

// Files already over the limit when the check landed, at their size then.
// Each may shrink but not grow; split it and delete its line here.
const OVER: Record<string, number> = {
  'src/engine/routing.ts': 409,
  'src/engine/state.ts': 465,
  'src/save/migrations.ts': 469,
  'src/ui/HiveMap.tsx': 424,
  'src/ui/map-legibility.test.tsx': 447,
  'src/ui/session-bar.test.tsx': 569,
  'src/ui/tab.test.ts': 448,
};

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return files(path);
    return EXTENSIONS.test(e.name) ? [path] : [];
  });
}

const problems: string[] = [];
for (const path of ROOTS.flatMap(files).sort()) {
  const text = readFileSync(path, 'utf8');
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  const allowed = OVER[path];
  if (allowed === undefined) {
    if (lines > MAX) problems.push(`${path}: ${lines} lines, over ${MAX}. Split it.`);
  } else if (lines > allowed) {
    problems.push(`${path}: ${lines} lines, grew past its ${allowed}. Split it rather than grow it.`);
  } else if (lines <= MAX) {
    problems.push(`${path}: now ${lines} lines. Delete its entry from OVER in scripts/check-lines.ts.`);
  }
}

for (const p of problems) console.error(p);
if (problems.length) process.exit(1);
