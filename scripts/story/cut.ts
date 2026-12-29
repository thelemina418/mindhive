/** Cuts the story's plates into `src/ui/story/` (`npm run story`): run it after a change to how one is drawn. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLATES } from './plates';

for (const [name, draw] of Object.entries(PLATES)) writeFileSync(join(import.meta.dirname, '../../src/ui/story', `${name}.svg`), draw());
