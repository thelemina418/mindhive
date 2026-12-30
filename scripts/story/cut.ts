/** Cuts the story's plates, the Oak and the player's snake into `src/ui/story/`, and the game's mark and the great seal beside them (`npm run story`): run it after a change to how one is drawn. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OAK } from './oak';
import { PLATES } from './plates';
import { mark, seal } from './seal';
import { YOU } from './you';

for (const [name, draw] of Object.entries({ ...PLATES, ...OAK, ...YOU })) writeFileSync(join(import.meta.dirname, '../../src/ui/story', `${name}.svg`), draw());
writeFileSync(join(import.meta.dirname, '../../assets/icon.svg'), mark());
// The great seal is on no screen yet: it waits for beginning again (#638) and the ending (#639).
writeFileSync(join(import.meta.dirname, '../../docs/design/great-seal.svg'), seal());
